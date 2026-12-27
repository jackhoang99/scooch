-- Name, username and birth year stay as they were when you joined: people you've eaten with know you by them.
-- The newest version of itself, with that check added.
create or replace function public.act_save(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  old public.profiles;
  u text;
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
  r := save_before_username(a);
  if u is not null then update profiles set username = u where id = me; end if;
  return r;
end $$;
