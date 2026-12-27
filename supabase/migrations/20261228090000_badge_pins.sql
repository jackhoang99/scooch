-- Badges on your profile: pick up to three you've earned, for hosts and tablemates to see.

-- The level someone has reached on each badge, 0 for not yet. Mirrors shared/badges.ts, hours in Vietnam time.
create function public.badge_levels(who uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with ate as materialized (
    select m.*, extract(epoch from (coalesce(m.planned_at, m.at) at time zone 'Asia/Ho_Chi_Minh')::time) / 3600 as hour,
      (select count(*) from seats s where s.meal = m.id) as people
    from eaten(who) m
  ),
  me as (select city, person_json_before_username(who) as j from profiles where id = who),
  have(id, n, goals) as (
    select 'dishes', (select count(distinct dish) from ate), array[3, 7, cardinality(choices('dish'))]
    union all select 'areas', (select count(distinct area) from ate where area = any (choices((select city from me)))), array[3, 6, cardinality(choices((select city from me)))]
    union all select 'cities', (select count(distinct city) from ate), array[2, 3]
    union all select 'people', (select count(distinct s.person) from ate join seats s on s.meal = ate.id where s.person <> who and not apart(who, s.person)), array[5, 20, 50]
    union all select 'friends', (select count(*) from friends_of(who)), array[1, 3, 10]
    union all select 'host', (select count(*) from ate where host = who), array[1, 5, 15]
    union all select 'weekly', (select coalesce(max(n), 0) from (select count(*) as n from ate where host = who group by dish, area, place) x), array[3]
    union all select 'reliable', (select case when (j->>'absent')::int > 0 or (j->>'lateCancels')::int > 0 then 0 else (select count(*) from ate) end from me), array[5, 15]
    union all select 'early', (select count(*) from ate where hour < 9), array[1, 5]
    union all select 'night', (select count(*) from ate where hour >= 20), array[1, 5]
    union all select 'swap', (select count(*) from ate where lang = 'both'), array[1, 5]
    union all select 'big', (select count(*) from ate where people >= 6), array[1, 5]
    union all select 'stickers', (select count(*) from me, jsonb_object_keys(j->'stickers')), array[3, 6]
    union all select 'again', (select coalesce((j->'stickers'->>'heart')::bigint, 0) from me), array[5, 20]
    union all select 'sweet', (select count(distinct dish) from ate where dish in ('che', 'trasua', 'matcha', 'caphe')), array[3]
    union all select 'dawn', (select count(*) from ate where dish = 'pho' and hour < 8), array[1]
    union all select 'snails', (select count(distinct area) from ate where dish = 'oc'), array[3]
  )
  select jsonb_object_agg(id, (select count(*) from unnest(goals) g where n >= g)) from have
$$;

alter table public.profiles add column pinned text[] not null default '{}' check (cardinality(pinned) <= 3);

-- Pinned badges as they stand now: one that's no longer earned (a no-show, say) drops off.
create function public.pins_of(who uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select case when coalesce(cardinality(p.pinned), 0) = 0 then '[]'::jsonb else (
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'level', (l.levels->>x.id)::int) order by x.i) filter (where (l.levels->>x.id)::int > 0), '[]')
    from unnest(p.pinned) with ordinality x(id, i), (select badge_levels(who) as levels offset 0) l
  ) end
  from (select 1) one left join profiles p on p.id = who
$$;
revoke all on function public.badge_levels(uuid), public.pins_of(uuid) from public, anon, authenticated;

create function public.act_pins(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  got jsonb := badge_levels(p.id);
  ids text[];
begin
  perform throttle(p.id);
  if jsonb_typeof(a->'ids') is distinct from 'array' or jsonb_array_length(a->'ids') > 3 then perform nope('bad-input'); end if;
  ids := array(select x from jsonb_array_elements_text(a->'ids') with ordinality e(x, i) order by i);
  if exists (select 1 from unnest(ids) x where coalesce((got->>x)::int, 0) = 0) or (select count(distinct x) from unnest(ids) x) <> cardinality(ids) then perform nope('bad-input'); end if;
  update profiles set pinned = ids where id = p.id;
  return null;
end $$;
revoke all on function public.act_pins(jsonb) from public, anon;
grant execute on function public.act_pins(jsonb) to authenticated;

-- The newest version of itself, with the pins added.
create or replace function public.person_json(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select person_json_before_username(p) || jsonb_build_object('username', coalesce((select username from profiles where id = p), ''),
    'tasted', dishes_tasted(p), 'signature', (select signature from profiles where id = p), 'pins', pins_of(p))
$$;
