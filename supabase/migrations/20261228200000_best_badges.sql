-- Every badge someone has earned goes on their profile. Until they choose which to show off, it's the best ones:
-- null means never chosen, '{}' that they took them all off. Mirrors badgesOf in shared/core.ts.
alter table public.profiles alter column pinned drop not null, alter column pinned set default null;
-- Nobody could tell the two apart before now.
update public.profiles set pinned = null where pinned = '{}';

-- 'earned': highest level first, then the ones fewer people have. 'pins': their picks, the worn one first; one
-- that's no longer earned (a no-show, say) drops off. Levels are worked out once for both.
create function public.badges_of(who uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with l as materialized (select badge_levels(who) as levels),
  got as (
    select o.id, o.i, (l.levels->>o.id)::int as level
    from l, unnest(array['snails','dawn','sweet','again','stickers','big','swap','night','early','reliable','weekly','host','friends','people','cities','areas','dishes']) with ordinality o(id, i)
    where (l.levels->>o.id)::int > 0
  ),
  best as (select *, row_number() over (order by level desc, i) as n from got),
  picks as (
    select b.id, b.level, x.i as n from profiles p, unnest(p.pinned) with ordinality x(id, i) join best b on b.id = x.id where p.id = who
    union all
    select b.id, b.level, b.n from best b join profiles p on p.id = who where p.pinned is null and b.n <= 3
  )
  select jsonb_build_object(
    'pins', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'level', level) order by n) from picks), '[]'),
    'earned', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'level', level) order by n) from best), '[]'))
$$;
revoke all on function public.badges_of(uuid) from public, anon, authenticated;

-- The newest version of itself, with every earned badge added.
create or replace function public.person_json(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select person_json_before_username(p) || jsonb_build_object('username', coalesce((select username from profiles where id = p), ''),
    'tasted', dishes_tasted(p), 'signature', (select signature from profiles where id = p)) || badges_of(p)
$$;
drop function public.pins_of(uuid);
