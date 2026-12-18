-- The host can end a meal early. The same rules as shared/core.ts (`end`).
--
-- Everything about "after the meal" counts two hours from the start: stickers,
-- check-in closing, the album and story windows, the "how was it" reminder. So
-- ending early moves the start back to two hours ago, keeps the planned time in
-- planned_at, and shows people the planned time.

alter table public.meals add column planned_at timestamptz;

create function public.act_end(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  u uuid;
begin
  perform throttle(p.id);
  if m.host <> p.id then perform nope('not-yours'); end if;
  if now() < m.at or now() >= m.at + interval '2 hours' then perform nope('past'); end if;
  update meals set planned_at = coalesce(planned_at, at), at = now() - interval '2 hours' where id = m.id;
  for u in select person from seats where meal = m.id and person <> p.id loop
    perform push(u, 'Bữa ăn kết thúc rồi. Tặng sticker cho cả bàn nha', 'That’s a wrap! Hand out stickers to the table', m.title, m.id);
  end loop;
  perform ping(everyone_at(m.id));
  return null;
end $$;

-- Tables show the planned time, when the meal ends, and whether the host ended it.
alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_end;
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  return meal_json_before_end(who, m, chat_last) || jsonb_build_object(
    'at', ms(coalesce(m.planned_at, m.at)),
    'ends', ms(m.at + interval '2 hours'),
    'ended', m.planned_at is not null
  );
end $$;

-- Meals that happened, newest first, for the journey page.
create or replace function public.passport(who uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with mine as (select * from eaten(who)),
  met as (
    select s.person, count(*) as n from mine join seats s on s.meal = mine.id
    join profiles p on p.id = s.person
    where s.person <> who and not apart(who, s.person)
    group by s.person
  ),
  top as (select met.person, met.n, p.name from met join profiles p on p.id = met.person where met.n >= 2 order by met.n desc limit 1)
  select jsonb_build_object(
    'dishes', coalesce((select jsonb_agg(d order by i) from unnest(choices('dish')) with ordinality as x(d, i) where d in (select dish from mine)), '[]'),
    'areas', coalesce((select jsonb_agg(distinct area) from mine), '[]'),
    'people', (select count(*) from met),
    'top', (select jsonb_build_object('id', person, 'name', name, 'meals', n) from top),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', mine.id, 'dish', mine.dish, 'city', mine.city, 'area', mine.area, 'place', mine.place, 'at', ms(coalesce(mine.planned_at, mine.at)),
        'hosted', coalesce(mine.host = who, false), 'lang', mine.lang,
        'people', (select count(*) from seats s where s.meal = mine.id)
      ) order by mine.at desc) from mine
    ), '[]')
  )
$$;

revoke all on function public.meal_json_before_end(uuid, public.meals, int), public.meal_json(uuid, public.meals, int), public.passport(uuid) from public, anon, authenticated;
revoke all on function public.act_end(jsonb) from public, anon;
grant execute on function public.act_end(jsonb) to authenticated;
