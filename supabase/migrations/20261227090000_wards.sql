-- Sài Gòn's areas become twelve wards: the ones with the most places to eat. Mirrors shared/places.ts.
-- Tables and past meals from before keep the area they were opened with.
create or replace function public.choices(kind text) returns text[] language sql immutable as $$
  select case kind
    when 'dish' then array['pho','comtam','bundau','lau','nuong','oc','haisan','banhxeo','banhmi','xien','chay','caphe','trasua','matcha','che']
    when 'mascot' then array['cat','frog','fox','panda','bear','tiger','rabbit','koala','chick','pig','monkey','dog']
    when 'color' then array['red','blue','green','yellow','pink']
    when 'diet' then array['vegetarian','no-beef','no-seafood','no-spice','halal']
    when 'sticker' then array['joy','clock','yum','ear','fire','heart']
    when 'pay' then array['each','split','price','treat']
    when 'gender' then array['woman','man','other']
    when 'language' then array['vi','en','ko','ja','zh','fr','de','es','th']
    when 'tablelang' then array['vi','en','both']
    when 'reaction' then array['yum','fire','lol','love','clap']
    when 'bank' then array['VCB','TCB','MB','ACB','VPB','BIDV','CTG','TPB','VBA','STB','VIB','HDB','SHB','MSB','OCB']
    when 'city' then array['Sài Gòn','Hà Nội','Đà Nẵng']
    when 'Sài Gòn' then array['Sài Gòn','Bến Thành','Xuân Hòa','An Đông','An Khánh','Chợ Lớn','Cầu Ông Lãnh','Hòa Hưng','Tân Định','Tân Hưng','Chợ Quán','Thạnh Mỹ Tây']
    when 'Hà Nội' then array['Hoàn Kiếm','Ba Đình','Tây Hồ','Đống Đa','Cầu Giấy','Hai Bà Trưng','Thanh Xuân','Mỹ Đình']
    when 'Đà Nẵng' then array['Hải Châu','An Thượng','Mỹ An','Sơn Trà','Thanh Khê']
  end
$$;

-- Table alerts move to the ward that covers most of the old area. Areas with no ward on the list are
-- dropped, and an alert left with none matches anywhere in the city.
update public.table_alerts x set areas = coalesce((
  select array_agg(distinct w.name) from (
    select case a
      when 'Thảo Điền' then 'An Khánh'
      when 'Bình Thạnh' then 'Thạnh Mỹ Tây'
      when 'Phú Mỹ Hưng' then 'Tân Hưng'
      else a end as name
    from unnest(x.areas) a
  ) w where w.name = any (public.choices('Sài Gòn'))
), '{}')
where x.city = 'Sài Gòn' and not x.areas <@ public.choices('Sài Gòn');
