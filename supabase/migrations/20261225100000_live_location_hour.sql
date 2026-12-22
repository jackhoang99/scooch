-- Live location lasts one hour from when you turn it on, then stops by itself.
-- It still only works from an hour before the meal until it ends.

alter table public.spots add column since timestamptz not null default now();

create or replace function public.act_spot(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  plat float8;
  plng float8;
begin
  perform throttle(p.id);
  if a->'off' = 'true'::jsonb then
    delete from spots where meal = m.id and person = p.id;
    perform ping(array(select person from seats where meal = m.id));
    return null;
  end if;
  if not sharing_open(m) then perform nope('past'); end if;
  -- An hour after it started, sharing ends: the next update turns it off instead.
  -- (No error here: raising one would undo the delete.)
  if exists (select 1 from spots where meal = m.id and person = p.id and since <= now() - interval '1 hour') then
    delete from spots where meal = m.id and person = p.id;
    perform ping(array(select person from seats where meal = m.id));
    return null;
  end if;
  if not is_number(a->'lat') or not is_number(a->'lng') then perform nope('bad-input'); end if;
  plat := round((a->>'lat')::numeric, 5);
  plng := round((a->>'lng')::numeric, 5);
  if abs(plat) > 90 or abs(plng) > 180 then perform nope('bad-input'); end if;
  insert into spots (meal, person, lat, lng, at, since) values (m.id, p.id, plat, plng, now(), now())
  on conflict (meal, person) do update set lat = excluded.lat, lng = excluded.lng, at = excluded.at;
  perform ping(array(select person from seats where meal = m.id and person <> p.id));
  return null;
end $$;

-- Ends sharing for anyone past their hour, even if their app is closed, and tells their table.
create function public.end_old_spots() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare gone uuid[];
begin
  with d as (delete from spots where since <= now() - interval '1 hour' returning meal)
  select array_agg(distinct meal) into gone from d;
  if gone is null then return; end if;
  perform ping(array(select distinct person from seats where meal = any(gone)));
end $$;
revoke all on function public.end_old_spots() from public, anon, authenticated;

select cron.schedule('scooch-end-old-spots', '* * * * *', 'select public.end_old_spots()');
