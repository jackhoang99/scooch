-- The ward drawn behind someone's profile. Everyone has one from the start: a ward of their own city, a different one
-- from person to person. Mirrors firstScene in shared/places.ts and scene in shared/core.ts.
alter table public.profiles add column scene text;

-- Every ward in shared/places.ts. Written out, because this is only a picture and doesn't wait on where tables can be.
create function public.scenes(city text) returns text[] language sql immutable set search_path = public, pg_temp as $$
  select case city
    when 'Hà Nội' then array['Hoàn Kiếm','Ba Đình','Tây Hồ','Đống Đa','Cầu Giấy','Hai Bà Trưng','Thanh Xuân','Mỹ Đình']
    when 'Đà Nẵng' then array['Hải Châu','An Thượng','Mỹ An','Sơn Trà','Thanh Khê']
    else array['Bến Thành','Xuân Hòa','An Đông','An Khánh','Chợ Lớn','Cầu Ông Lãnh','Hòa Hưng','Tân Định','Tân Hưng','Chợ Quán','Thạnh Mỹ Tây','Tân Sơn Hòa','Nhiêu Lộc','Cầu Kiệu','Phú Nhuận']
  end
$$;
create function public.first_scene(city text, who uuid) returns text language sql immutable set search_path = public, pg_temp as $$
  select (scenes(city))[1 + mod(abs(hashtext(who::text)::bigint), cardinality(scenes(city)))]
$$;
revoke all on function public.scenes(text), public.first_scene(text, uuid) from public, anon, authenticated;

update public.profiles set scene = first_scene(city, id);

-- New people get theirs with their profile, whatever version of the app they joined from.
create function public.give_scene() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.scene := coalesce(new.scene, first_scene(new.city, new.id));
  return new;
end $$;
revoke all on function public.give_scene() from public, anon, authenticated;
create trigger give_scene before insert on public.profiles for each row execute function public.give_scene();

create function public.act_scene(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s text;
begin
  perform throttle(p.id);
  s := one_of(a->'area', scenes('Sài Gòn') || scenes('Hà Nội') || scenes('Đà Nẵng'));
  update profiles set scene = s where id = p.id;
  return null;
end $$;
revoke all on function public.act_scene(jsonb) from public, anon;
grant execute on function public.act_scene(jsonb) to authenticated;

-- The newest version of itself, with the scene added.
create or replace function public.person_json(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select person_json_before_username(p) || jsonb_build_object('username', coalesce((select username from profiles where id = p), ''),
    'tasted', dishes_tasted(p), 'signature', (select signature from profiles where id = p),
    'scene', (select scene from profiles where id = p)) || badges_of(p)
$$;
