-- What someone doesn't eat, in their own words, instead of five choices to tick. Mirrors avoid in shared/core.ts.
alter table public.profiles add column avoid text not null default '';

-- What people had ticked before carries over as words. The old column stays, for apps from before this.
update public.profiles p set avoid = (
  select string_agg(case d when 'vegetarian' then 'Ăn chay' when 'no-beef' then 'Không ăn bò' when 'no-seafood' then 'Không hải sản'
    when 'no-spice' then 'Không ăn cay' else 'Halal' end, ', ' order by n)
  from unnest(p.diets) with ordinality as x(d, n)
) where cardinality(p.diets) > 0;

-- The newest version of itself, with avoid added. Older apps leave it out, which keeps what was there.
create or replace function public.act_save(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  old public.profiles;
  u text;
  av text;
  r jsonb;
begin
  if me is null then perform nope('sign-in'); end if;
  if a->'username' is not null and jsonb_typeof(a->'username') <> 'null' and a->>'username' <> '' then
    if jsonb_typeof(a->'username') <> 'string' then perform nope('bad-input'); end if;
    u := lower(btrim(a->>'username'));
    if u !~ '^[a-z0-9._]{2,20}$' then perform nope('bad-input'); end if;
  end if;
  select * into old from profiles where id = me;
  -- A closed account hears that it's closed, from the save itself.
  if old.id is not null and old.banned_at is null and (clean(a->'name', 1, 20) <> old.name or whole(a->'birthYear', 1930, 2100) <> old.birth_year or u <> old.username) then
    perform nope('bad-input');
  end if;
  if u is not null then
    perform pg_advisory_xact_lock(hashtext('username:' || u));
    if exists (select 1 from profiles where username = u and id <> me) then perform nope('taken'); end if;
  end if;
  if a->'avoid' is not null then av := case when a->>'avoid' = '' then '' else tidy_words(clean(a->'avoid', 0, 80)) end; end if;
  r := save_before_username(a);
  if u is not null then update profiles set username = u where id = me; end if;
  if av is not null then update profiles set avoid = av where id = me; end if;
  return r;
end $$;

-- The newest version of itself, with avoid added.
create or replace function public.person_json(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select person_json_before_username(p) || jsonb_build_object('username', coalesce((select username from profiles where id = p), ''),
    'tasted', dishes_tasted(p), 'signature', (select signature from profiles where id = p),
    'scene', (select scene from profiles where id = p), 'avoid', coalesce((select avoid from profiles where id = p), '')) || badges_of(p)
$$;
