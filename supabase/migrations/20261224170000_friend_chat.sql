-- Only hosts bring a food friend, by inviting them, and the friend has to say yes.
-- Food friends get a chat of their own, which is where invites arrive. Mirrors shared/core.ts.

create table public.invites (
  meal uuid not null references public.meals on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  state text not null default 'waiting' check (state in ('waiting', 'accepted', 'declined')),
  at timestamptz not null default now(),
  primary key (meal, person)
);
create index on public.invites (person);

create table public.friend_messages (
  id uuid primary key default gen_random_uuid(),
  n bigint generated always as identity,
  sender uuid not null references public.profiles on delete cascade,
  receiver uuid not null references public.profiles on delete cascade,
  text text not null,
  -- An invite names its table; the message outlives a table that's called off.
  invite boolean not null default false,
  meal uuid references public.meals on delete set null,
  at timestamptz not null default now(),
  check (sender <> receiver)
);
create index on public.friend_messages (least(sender, receiver), greatest(sender, receiver), n);
create index on public.friend_messages (sender, at);

alter table public.invites enable row level security;
alter table public.friend_messages enable row level security;
revoke all on public.invites, public.friend_messages from anon, authenticated;

-- ── Helpers ─────────────────────────────────────────────────────────────────

create function public.push_friend(who uuid, sender uuid, vi text, en text, body text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', token, 'sound', 'default', 'title', case when lang = 'en' then en else vi end, 'body', body,
    'data', jsonb_build_object('friend', sender)
  )) into msgs from push_tokens where person = who;
  if msgs is null then return; end if;
  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := msgs,
    headers := '{"content-type": "application/json", "accept": "application/json"}'::jsonb
  );
exception when others then
  null;
end $$;

-- Someone you may chat with. "gone" for anyone else, so nobody learns who picked them.
create function public.friend_or_gone(who uuid, ref jsonb) returns uuid language plpgsql stable security definer set search_path = public, pg_temp as $$
declare f uuid := uuid_or_null(ref);
begin
  if f is null or not are_friends(who, f) or exists (select 1 from profiles where id = f and banned_at is not null) then perform nope('gone'); end if;
  return f;
end $$;

create function public.friend_message_json(x public.friend_messages) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('id', x.id, 'from', x.sender, 'text', x.text, 'at', ms(x.at), 'invite', case when x.invite then (
    select jsonb_build_object(
      'table', m.id, 'dish', m.dish, 'at', case when m.id is not null then ms(m.at) end, 'area', m.area,
      'state', case
        when m.id is null or i.person is null then 'over'
        when is_seated(m.id, x.receiver) then 'accepted'
        when i.state = 'waiting' and now() >= m.at then 'over'
        else i.state end
    ) from (select 1) one left join meals m on m.id = x.meal left join invites i on i.meal = m.id and i.person = x.receiver
  ) end)
$$;

-- The newest 300 of a pair are kept.
create function public.send_friend(me uuid, them uuid, words text, table_id uuid default null) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into friend_messages (sender, receiver, text, invite, meal) values (me, them, words, table_id is not null, table_id);
  delete from friend_messages
  where least(sender, receiver) = least(me, them) and greatest(sender, receiver) = greatest(me, them)
    and n <= (
      select n from friend_messages
      where least(sender, receiver) = least(me, them) and greatest(sender, receiver) = greatest(me, them)
      order by n desc offset 300 limit 1
    );
  perform ping(array[me, them]);
end $$;

-- Block someone and leave every coming table the two would share, as a report does.
create function public.part_ways(me uuid, them uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x public.meals;
begin
  insert into blocks (by, whom) values (me, them) on conflict do nothing;
  for x in select * from meals where at > now() loop
    if x.host = me then perform take_off(x.id, them);
    elsif is_seated(x.id, them) or x.host = them then perform take_off(x.id, me);
    else continue;
    end if;
    perform refill(x.id);
  end loop;
  perform ping(array[me, them]);
  perform ping_everyone();
end $$;

-- Leaving a table ends the invite to it too, so the host can ask again.
create or replace function public.take_off(m uuid, who uuid) returns void language sql security definer set search_path = public, pg_temp as $$
  delete from seats where meal = m and person = who;
  delete from asks where meal = m and person = who;
  update asks set plus = null where meal = m and plus = who;
  delete from invites where meal = m and person = who;
$$;

-- ── Guests come alone ───────────────────────────────────────────────────────

create or replace function public.act_ask(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := find_meal(p.id, a->'id');
begin
  if a->'plus' is not null and jsonb_typeof(a->'plus') <> 'null' then perform nope('bad-input'); end if;
  if not allowed(p.id, m) then perform nope('women-only'); end if;
  return ask_before_allowed(a);
end $$;

-- ── Inviting and answering ──────────────────────────────────────────────────

create function public.act_invite(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals;
  f uuid;
begin
  perform throttle(p.id);
  m := at_meal(p.id, a->'id', true);
  if m.host <> p.id then perform nope('not-yours'); end if;
  if now() >= m.at then perform nope('past'); end if;
  f := friend_or_gone(p.id, a->'person');
  if not allowed(f, m) then perform nope('women-only'); end if;
  -- Asked once per table: a no stays a no.
  if is_seated(m.id, f) or exists (select 1 from invites where meal = m.id and person = f) then perform nope('bad-input'); end if;
  if exists (select 1 from seats s where s.meal = m.id and apart(s.person, f)) then perform nope('bad-input'); end if;
  if (select count(*) from seats where meal = m.id) + (select count(*) from invites where meal = m.id and state = 'waiting') >= m.seats then perform nope('full'); end if;
  insert into invites (meal, person) values (m.id, f);
  perform send_friend(p.id, f, m.title, m.id);
  perform push_friend(f, p.id, p.name || ' rủ bạn đi ăn. Bạn đi không?', p.name || ' invited you to a table. Coming?', m.title);
  return null;
end $$;

create function public.act_answer(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  yes boolean := a->'yes' = 'true'::jsonb;
begin
  perform throttle(p.id);
  m := find_meal(p.id, a->'id', true);
  if is_seated(m.id, p.id) or not exists (select 1 from invites where meal = m.id and person = p.id and state = 'waiting') then perform nope('gone'); end if;
  if now() >= m.at then perform nope('past'); end if;
  if not coalesce(yes, false) then
    update invites set state = 'declined' where meal = m.id and person = p.id;
    perform ping(array[p.id, m.host]);
    perform push_friend(m.host, p.id, p.name || ' không đi được', p.name || ' can’t make it', m.title);
    return null;
  end if;
  p := active();
  if not allowed(p.id, m) then perform nope('women-only'); end if;
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if day_full(p.id, m.at) then perform nope('day-full'); end if;
  if busy(p.id, m.at) then perform nope('clash'); end if;
  if (select count(*) from seats where meal = m.id) >= m.seats then perform nope('full'); end if;
  update invites set state = 'accepted' where meal = m.id and person = p.id;
  delete from asks where meal = m.id and person = p.id;
  insert into seats (meal, person) values (m.id, p.id);
  perform ping(everyone_at(m.id));
  perform ping_everyone();
  perform push(m.host, p.name || ' nhận lời rồi!', p.name || ' is coming!', m.title, m.id);
  return null;
end $$;

-- ── The chat ────────────────────────────────────────────────────────────────

create function public.act_friend_chats(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('person', person_json(f), 'last', (
      select friend_message_json(x) from friend_messages x
      where least(x.sender, x.receiver) = least(p.id, f) and greatest(x.sender, x.receiver) = greatest(p.id, f)
      order by x.n desc limit 1
    ))) from friends_of(p.id) f join profiles q on q.id = f where q.banned_at is null
  ), '[]');
end $$;

create function public.act_friend_chat(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
begin
  return jsonb_build_object('person', person_json(f), 'messages', coalesce((
    select jsonb_agg(friend_message_json(x) order by x.n) from friend_messages x
    where least(x.sender, x.receiver) = least(p.id, f) and greatest(x.sender, x.receiver) = greatest(p.id, f)
  ), '[]'));
end $$;

-- They've met, so contact details are fine here. Rude words still get stars.
create function public.act_tell(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
  words text := tidy_words(clean(a->'text', 1, 500));
begin
  if (select count(*) from friend_messages where sender = p.id and at > now() - interval '10 seconds') >= 6 then perform nope('too-fast'); end if;
  perform throttle(p.id);
  perform send_friend(p.id, f, words);
  perform push_friend(f, p.id, p.name, p.name, words);
  return null;
end $$;

create function public.act_report_friend(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
  why text := clean(a->'why', 1, 500);
begin
  perform throttle(p.id);
  insert into reports (by, about, about_name, about_phone, why)
  values (p.id, f, (select name from profiles where id = f), (select phone from auth.users where id = f), why);
  perform part_ways(p.id, f);
  return null;
end $$;

-- ── What tables say ─────────────────────────────────────────────────────────

-- The host sees who they asked and what they said; a friend sees only their own invite.
alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_invites;
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  return meal_json_before_invites(who, m, chat_last) || jsonb_build_object(
    'invites', case when m.host = who then coalesce((
      select jsonb_agg(jsonb_build_object('person', person_json(i.person), 'state', case when is_seated(m.id, i.person) then 'accepted' else i.state end) order by i.at)
      from invites i where i.meal = m.id
    ), '[]') else '[]'::jsonb end,
    'invited', now() < m.at and not is_seated(m.id, who) and exists (select 1 from invites i where i.meal = m.id and i.person = who and i.state = 'waiting')
  );
end $$;

-- Messages between friends go after thirty days.
select cron.schedule('scooch-tidy-friends', '27 * * * *', $$delete from public.friend_messages where at < now() - interval '30 days'$$);

-- ── Who may call what ───────────────────────────────────────────────────────

revoke all on function public.push_friend(uuid, uuid, text, text, text), public.friend_or_gone(uuid, jsonb), public.friend_message_json(public.friend_messages),
  public.send_friend(uuid, uuid, text, uuid), public.part_ways(uuid, uuid), public.meal_json_before_invites(uuid, public.meals, int),
  public.meal_json(uuid, public.meals, int) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['invite', 'answer', 'friend_chats', 'friend_chat', 'tell', 'report_friend'] loop
    execute format('revoke all on function public.act_%s(jsonb) from public, anon', f);
    execute format('grant execute on function public.act_%s(jsonb) to authenticated', f);
  end loop;
end $$;
