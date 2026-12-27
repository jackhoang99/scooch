-- The ward called Sài Gòn leaves the list: it was easy to mistake for the whole city. Mirrors shared/places.ts.
-- Tables and past meals already there keep it.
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
    when 'Sài Gòn' then array['Bến Thành','Xuân Hòa','An Đông','An Khánh','Chợ Lớn','Cầu Ông Lãnh','Hòa Hưng','Tân Định','Tân Hưng','Chợ Quán','Thạnh Mỹ Tây']
    when 'Hà Nội' then array['Hoàn Kiếm','Ba Đình','Tây Hồ','Đống Đa','Cầu Giấy','Hai Bà Trưng','Thanh Xuân','Mỹ Đình']
    when 'Đà Nẵng' then array['Hải Châu','An Thượng','Mỹ An','Sơn Trà','Thanh Khê']
  end
$$;

-- Table alerts for it move next door, to Bến Thành.
update public.table_alerts x set areas = (
  select array_agg(distinct case a when 'Sài Gòn' then 'Bến Thành' else a end) from unnest(x.areas) a
)
where x.city = 'Sài Gòn' and 'Sài Gòn' = any (x.areas);
