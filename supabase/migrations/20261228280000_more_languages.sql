-- Many more languages to say you speak. Mirrors languages in shared/core.ts. Each function is the newest version of itself.
create or replace function public.choices(kind text) RETURNS text[]
    LANGUAGE sql IMMUTABLE
    AS $$
  select case kind
    when 'dish' then array['pho','comtam','bundau','lau','nuong','oc','haisan','banhxeo','banhmi','xien','chay','caphe','trasua','matcha','che']
    when 'mascot' then array['cat','frog','fox','panda','bear','tiger','rabbit','koala','chick','pig','monkey','dog']
    when 'color' then array['red','blue','green','yellow','pink']
    when 'diet' then array['vegetarian','no-beef','no-seafood','no-spice','halal']
    when 'sticker' then array['joy','clock','yum','ear','fire','heart']
    when 'pay' then array['each','split','price','treat']
    when 'gender' then array['woman','man','other']
    when 'language' then array['vi','en','ko','ja','zh','fr','de','es','th','yue','id','ms','tl','km','lo','my','hmn','mn','hi','ta','bn','ur','ne','ru','uk','pl','cs','hu','ro','bg','el','it','pt','nl','sv','no','da','fi','tr','ar','he','fa','sw','vsl']
    when 'tablelang' then array['vi','en','both']
    when 'reaction' then array['yum','fire','lol','love','clap']
    when 'bank' then array['VCB','TCB','MB','ACB','VPB','BIDV','CTG','TPB','VBA','STB','VIB','HDB','SHB','MSB','OCB']
    when 'city' then array['Sài Gòn','Hà Nội','Đà Nẵng']
    when 'Sài Gòn' then array['Bến Thành','Xuân Hòa','An Đông','An Khánh','Chợ Lớn','Cầu Ông Lãnh','Hòa Hưng','Tân Định','Tân Hưng','Chợ Quán','Thạnh Mỹ Tây','Tân Sơn Hòa','Nhiêu Lộc','Cầu Kiệu','Phú Nhuận']
    when 'Hà Nội' then array['Hoàn Kiếm','Ba Đình','Tây Hồ','Đống Đa','Cầu Giấy','Hai Bà Trưng','Thanh Xuân','Mỹ Đình']
    when 'Đà Nẵng' then array['Hải Châu','An Thượng','Mỹ An','Sơn Trà','Thanh Khê']
  end
$$;

-- Apps from before this can only name the first nine and stop working on any other, so 'languages' keeps to those and 'speaks' has them all.
create or replace function public.person_json(p uuid) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select person_json_before_username(p) || jsonb_build_object('username', coalesce((select username from profiles where id = p), ''),
    'tasted', dishes_tasted(p), 'signature', (select signature from profiles where id = p),
    'scene', (select scene from profiles where id = p), 'avoid', coalesce((select avoid from profiles where id = p), '')) || badges_of(p)
    || coalesce((select jsonb_build_object('speaks', to_jsonb(languages),
      'languages', (select coalesce(jsonb_agg(l order by n), '[]') from unnest(languages) with ordinality as x(l, n) where l = any(array['vi','en','ko','ja','zh','fr','de','es','th'])))
      from profiles where id = p), '{}')
$$;
