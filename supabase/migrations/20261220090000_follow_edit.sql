-- Following hosts, and hosts editing a table. The same rules as shared/core.ts.

-- ── Following a host ────────────────────────────────────────────────────────

-- One way and private: the host learns how many follow them, never who.
create table public.follows (
  by uuid not null references public.profiles on delete cascade,
  whom uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now(),
  primary key (by, whom),
  check (by <> whom)
);
create index on public.follows (whom);
alter table public.follows enable row level security;
revoke all on public.follows from anon, authenticated;

-- A block, from a report or a moderator, ends following both ways.
create function public.unfollow_on_block() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from follows f where (f."by" = new."by" and f.whom = new.whom) or (f."by" = new.whom and f.whom = new."by");
  return new;
end $$;
create trigger unfollow_on_block after insert on public.blocks for each row execute function public.unfollow_on_block();

-- A new table, hosted or repeated, tells the host's followers. Food friends already heard from act_host.
create function public.tell_followers() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  f uuid;
  host_name text := (select name from profiles where id = new.host);
begin
  for f in
    select x.by from follows x join profiles p on p.id = x.by
    where x.whom = new.host and p.banned_at is null and not apart(new.host, x.by)
      and x.by not in (select friends_of(new.host))
      and (not new.women_only or p.gender = 'woman')
  loop
    perform push(f, host_name || ' vừa mở bàn mới', host_name || ', who you follow, just opened a table', new.title, new.id);
  end loop;
  return new;
end $$;
create trigger tell_followers after insert on public.meals for each row execute function public.tell_followers();

create function public.act_follow(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  them uuid := uuid_or_null(a->'person');
begin
  perform throttle(p.id);
  if a->'yes' = 'true'::jsonb then
    if them is null or them = p.id
      or not exists (select 1 from profiles where id = them and banned_at is null)
      or apart(p.id, them)
      or not exists (select 1 from meals where host = them)
    then perform nope('bad-input'); end if;
    insert into follows (by, whom) values (p.id, them) on conflict do nothing;
  else
    delete from follows where by = p.id and whom = them;
  end if;
  return null;
end $$;

-- Tables say whether you follow their host. The earlier meal_json stays as it was, underneath.
alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_follows;
-- Nobody is asked to thank someone they've blocked, such as someone they reported after the meal.
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare base jsonb := meal_json_before_follows(who, m, chat_last);
begin
  return base || jsonb_build_object(
    'followed', m.host is distinct from who and exists (select 1 from follows where by = who and whom = m.host),
    'toThank', coalesce((select jsonb_agg(v) from jsonb_array_elements(base->'toThank') v where not apart(who, (v #>> '{}')::uuid)), '[]')
  );
end $$;

-- You: who you follow, and how many follow you.
alter function public.act_me(jsonb) rename to me_before_follows;
create function public.act_me(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  return me_before_follows(a) || jsonb_build_object(
    'following', coalesce((
      select jsonb_agg(person_json(f.whom) order by f.at) from follows f join profiles x on x.id = f.whom
      where f.by = p.id and x.banned_at is null and not apart(p.id, f.whom)
    ), '[]'),
    'followers', (
      select count(*) from follows f join profiles x on x.id = f.by
      where f.whom = p.id and x.banned_at is null and not apart(p.id, f.by)
    )
  );
end $$;

-- ── Editing a table ─────────────────────────────────────────────────────────

-- The words, stools and language any time before the meal; the time only while nobody else has a seat.
create function public.act_edit(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := at_meal(p.id, a->'id', true);
  n int;
  s int;
  t timestamptz;
begin
  perform throttle(p.id);
  if m.host <> p.id then perform nope('not-yours'); end if;
  if now() >= m.at then perform nope('past'); end if;
  s := whole(a->'seats', 2, 8);
  select count(*) into n from seats where meal = m.id;
  if s < n then perform nope('bad-input'); end if;
  t := m.at;
  if a->'at' is not null and jsonb_typeof(a->'at') <> 'null' and whole(a->'at', 0, 9007199254740991) <> ms(m.at) then
    if n > 1 then perform nope('bad-input'); end if;
    t := to_timestamp(whole(a->'at', 0, 9007199254740991) / 1000.0);
    if t < now() + interval '15 minutes' then perform nope('past'); end if;
    if t > now() + interval '30 days' then perform nope('bad-input'); end if;
    if busy(p.id, t, m.id) then perform nope('clash'); end if;
  end if;
  update meals set
    title = tidy_words(clean(a->'title', 3, 60)),
    question = tidy_words(clean(a->'question', 3, 120)),
    seats = s,
    lang = one_of(a->'lang', choices('tablelang')),
    at = t
  where id = m.id;
  perform refill(m.id);
  perform ping(everyone_at(m.id));
  perform ping_everyone();
  return null;
end $$;

-- ── Who may call what ───────────────────────────────────────────────────────

revoke all on function public.meal_json_before_follows(uuid, public.meals, int), public.me_before_follows(jsonb),
  public.meal_json(uuid, public.meals, int), public.unfollow_on_block(), public.tell_followers() from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['me', 'follow', 'edit'] loop
    execute format('revoke all on function public.act_%s(jsonb) from public, anon', f);
    execute format('grant execute on function public.act_%s(jsonb) to authenticated', f);
  end loop;
end $$;
