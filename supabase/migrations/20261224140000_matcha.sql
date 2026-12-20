-- Matcha joins the dishes a host can pick. Same list as shared/core.ts.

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
    when 'Sài Gòn' then array['Bến Thành','Tân Định','Thảo Điền','Bình Thạnh','Phú Nhuận','Chợ Lớn','Gò Vấp','Phú Mỹ Hưng','Thủ Đức']
    when 'Hà Nội' then array['Hoàn Kiếm','Ba Đình','Tây Hồ','Đống Đa','Cầu Giấy','Hai Bà Trưng','Thanh Xuân','Mỹ Đình']
    when 'Đà Nẵng' then array['Hải Châu','An Thượng','Mỹ An','Sơn Trà','Thanh Khê']
  end
$$;
