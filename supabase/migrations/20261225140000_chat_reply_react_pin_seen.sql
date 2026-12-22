-- Chats that work like Messenger and Instagram: answer a message with it quoted, react to it,
-- pin up to three to the top, and see who has read it. For a table's chat and for food friends.
-- Mirrors shared/core.ts.

alter table public.messages
  add column reply_to uuid references public.messages on delete set null,
  add column pinned_at timestamptz;
alter table public.friend_messages
  add column reply_to uuid references public.friend_messages on delete set null,
  add column pinned_at timestamptz;

-- One reaction a person on a message; a new one replaces it.
create table public.message_reactions (
  message uuid not null references public.messages on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  reaction text not null check (reaction = any (public.choices('reaction'))),
  primary key (message, person)
);
create index on public.message_reactions (person);
create table public.friend_reactions (
  message uuid not null references public.friend_messages on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  reaction text not null check (reaction = any (public.choices('reaction'))),
  primary key (message, person)
);
create index on public.friend_reactions (person);

-- When someone last read a chat: "Seen by".
create table public.chat_reads (
  meal uuid not null references public.meals on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now(),
  primary key (meal, person)
);
create table public.friend_reads (
  person uuid not null references public.profiles on delete cascade,
  friend uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now(),
  primary key (person, friend)
);
create index on public.friend_reads (friend);

alter table public.message_reactions enable row level security;
alter table public.friend_reactions enable row level security;
alter table public.chat_reads enable row level security;
alter table public.friend_reads enable row level security;
revoke all on public.message_reactions, public.friend_reactions, public.chat_reads, public.friend_reads from anon, authenticated;

-- ── What a message shows ───────────────────────────────────────────────────

create function public.chat_quote(id uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('id', x.id, 'from', x.sender, 'text', x.text, 'kind', x.kind) from messages x where x.id = chat_quote.id
$$;
create function public.friend_quote(id uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('id', x.id, 'from', x.sender, 'text', x.text, 'kind', x.kind) from friend_messages x where x.id = friend_quote.id
$$;

-- A table's chat: each message gains its quote, reactions and pin; the table gains who has read it.
alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_chat_extras;
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  base jsonb := meal_json_before_chat_extras(who, m, chat_last);
begin
  if jsonb_typeof(base->'chat') is distinct from 'array' then return base; end if;
  return base || jsonb_build_object(
    'chat', coalesce((
      select jsonb_agg(e || jsonb_build_object(
        'reply', (select chat_quote(x.reply_to) from messages x where x.id = (e->>'id')::uuid),
        'reactions', coalesce((select jsonb_object_agg(r.person, r.reaction) from message_reactions r where r.message = (e->>'id')::uuid), '{}'),
        'pinned', (select ms(x.pinned_at) from messages x where x.id = (e->>'id')::uuid and x.pinned_at is not null)
      ) order by i)
      from jsonb_array_elements(base->'chat') with ordinality as t(e, i)
    ), '[]'),
    'seen', coalesce((select jsonb_object_agg(r.person, ms(r.at)) from chat_reads r where r.meal = m.id and r.person <> who), '{}')
  );
end $$;

alter function public.friend_message_json(public.friend_messages) rename to friend_message_json_before_extras;
create function public.friend_message_json(x public.friend_messages) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select friend_message_json_before_extras(x) || jsonb_build_object(
    'reply', case when x.reply_to is not null then friend_quote(x.reply_to) end,
    'reactions', coalesce((select jsonb_object_agg(r.person, r.reaction) from friend_reactions r where r.message = x.id), '{}'),
    'pinned', ms(x.pinned_at)
  )
$$;

alter function public.act_friend_chat(jsonb) rename to friend_chat_before_seen;
create function public.act_friend_chat(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
begin
  return friend_chat_before_seen(a) || jsonb_build_object('seen', (select ms(r.at) from friend_reads r where r.person = f and r.friend = p.id));
end $$;

-- ── Replying ───────────────────────────────────────────────────────────────

alter function public.act_say(jsonb) rename to say_before_reply;
create function public.act_say(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  r jsonb := say_before_reply(a);
  m uuid := uuid_or_null(a->'id');
  answered uuid;
begin
  -- An answer quotes a message from the same chat; anything else is just a message.
  select x.id into answered from messages x where x.id = uuid_or_null(a->'reply') and x.meal = m;
  if answered is not null then
    update messages set reply_to = answered
    where id = (select id from messages where meal = m and sender = p.id order by n desc limit 1) and id <> answered;
  end if;
  return r;
end $$;

alter function public.act_tell(jsonb) rename to tell_before_reply;
create function public.act_tell(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
  r jsonb := tell_before_reply(a);
  answered uuid;
begin
  select x.id into answered from friend_messages x
  where x.id = uuid_or_null(a->'reply') and least(x.sender, x.receiver) = least(p.id, f) and greatest(x.sender, x.receiver) = greatest(p.id, f);
  if answered is not null then
    update friend_messages set reply_to = answered
    where id = (select id from friend_messages where sender = p.id and receiver = f order by n desc limit 1) and id <> answered;
  end if;
  return r;
end $$;

-- ── Reacting ───────────────────────────────────────────────────────────────

create function public.reaction_emoji(r text) returns text language sql immutable set search_path = public, pg_temp as $$
  select case r when 'yum' then '😋' when 'fire' then '🔥' when 'lol' then '😂' when 'love' then '❤️' when 'clap' then '👏' else '' end
$$;

create function public.act_react_message(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  x public.messages;
  r text;
  fresh boolean;
begin
  select * into x from messages where id = uuid_or_null(a->'message') and meal = m.id;
  if not found then perform nope('gone'); end if;
  perform throttle(p.id);
  if a->'reaction' is null or a->'reaction' = 'null'::jsonb then
    delete from message_reactions where message = x.id and person = p.id;
  else
    r := one_of(a->'reaction', choices('reaction'));
    fresh := not exists (select 1 from message_reactions where message = x.id and person = p.id);
    insert into message_reactions (message, person, reaction) values (x.id, p.id, r)
    on conflict (message, person) do update set reaction = excluded.reaction;
    -- Only a first reaction is worth a nudge, and never to yourself.
    if fresh and x.sender <> p.id and is_seated(m.id, x.sender) then
      perform push(x.sender, p.name || ' đã bày tỏ ' || reaction_emoji(r) || ' với tin nhắn của bạn', p.name || ' reacted ' || reaction_emoji(r) || ' to your message', case when x.kind = 'text' then x.text else m.title end, m.id);
    end if;
  end if;
  perform ping(everyone_at(m.id));
  return null;
end $$;

create function public.act_react_friend(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
  x public.friend_messages;
  r text;
  fresh boolean;
begin
  select * into x from friend_messages
  where id = uuid_or_null(a->'message') and least(sender, receiver) = least(p.id, f) and greatest(sender, receiver) = greatest(p.id, f);
  if not found then perform nope('gone'); end if;
  perform throttle(p.id);
  if a->'reaction' is null or a->'reaction' = 'null'::jsonb then
    delete from friend_reactions where message = x.id and person = p.id;
  else
    r := one_of(a->'reaction', choices('reaction'));
    fresh := not exists (select 1 from friend_reactions where message = x.id and person = p.id);
    insert into friend_reactions (message, person, reaction) values (x.id, p.id, r)
    on conflict (message, person) do update set reaction = excluded.reaction;
    if fresh and x.sender <> p.id then
      perform push_friend(x.sender, p.id, p.name || ' đã bày tỏ ' || reaction_emoji(r) || ' với tin nhắn của bạn', p.name || ' reacted ' || reaction_emoji(r) || ' to your message', case when x.kind = 'text' then x.text else '' end);
    end if;
  end if;
  perform ping(array[p.id, f]);
  return null;
end $$;

-- ── Pinning ────────────────────────────────────────────────────────────────

create function public.act_pin_message(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  mid uuid;
begin
  select id into mid from messages where id = uuid_or_null(a->'message') and meal = m.id;
  if mid is null then perform nope('gone'); end if;
  perform throttle(p.id);
  if a->'pin' = 'true'::jsonb then
    update messages set pinned_at = now() where id = mid and pinned_at is null;
    -- Three at most: the oldest pin goes.
    update messages set pinned_at = null
    where meal = m.id and pinned_at is not null
      and id not in (select id from messages where meal = m.id and pinned_at is not null order by pinned_at desc, n desc limit 3);
  else
    update messages set pinned_at = null where id = mid;
  end if;
  perform ping(everyone_at(m.id));
  return null;
end $$;

create function public.act_pin_friend(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
  mid uuid;
begin
  select id into mid from friend_messages
  where id = uuid_or_null(a->'message') and least(sender, receiver) = least(p.id, f) and greatest(sender, receiver) = greatest(p.id, f);
  if mid is null then perform nope('gone'); end if;
  perform throttle(p.id);
  if a->'pin' = 'true'::jsonb then
    update friend_messages set pinned_at = now() where id = mid and pinned_at is null;
    update friend_messages set pinned_at = null
    where least(sender, receiver) = least(p.id, f) and greatest(sender, receiver) = greatest(p.id, f) and pinned_at is not null
      and id not in (
        select id from friend_messages
        where least(sender, receiver) = least(p.id, f) and greatest(sender, receiver) = greatest(p.id, f) and pinned_at is not null
        order by pinned_at desc, n desc limit 3
      );
  else
    update friend_messages set pinned_at = null where id = mid;
  end if;
  perform ping(array[p.id, f]);
  return null;
end $$;

-- ── Seen ───────────────────────────────────────────────────────────────────

-- Reading only tells the others when it's news: something was said since you last read.
create function public.act_read_chat(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  before timestamptz;
begin
  select at into before from chat_reads where meal = m.id and person = p.id;
  insert into chat_reads (meal, person, at) values (m.id, p.id, now())
  on conflict (meal, person) do update set at = excluded.at;
  if before is null or exists (select 1 from messages where meal = m.id and at > before) then
    perform ping(array(select x from unnest(everyone_at(m.id)) x where x <> p.id));
  end if;
  return null;
end $$;

create function public.act_read_friend(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
  before timestamptz;
begin
  select at into before from friend_reads where person = p.id and friend = f;
  insert into friend_reads (person, friend, at) values (p.id, f, now())
  on conflict (person, friend) do update set at = excluded.at;
  if before is null or exists (select 1 from friend_messages where sender = f and receiver = p.id and at > before) then
    perform ping(array[f]);
  end if;
  return null;
end $$;

-- ── Who may call what ──────────────────────────────────────────────────────

revoke all on function
  public.chat_quote(uuid), public.friend_quote(uuid), public.reaction_emoji(text),
  public.meal_json(uuid, public.meals, int), public.meal_json_before_chat_extras(uuid, public.meals, int),
  public.friend_message_json(public.friend_messages), public.friend_message_json_before_extras(public.friend_messages),
  public.friend_chat_before_seen(jsonb), public.say_before_reply(jsonb), public.tell_before_reply(jsonb)
from public, anon, authenticated;

do $$
declare f text;
begin
  foreach f in array array['act_friend_chat', 'act_say', 'act_tell', 'act_react_message', 'act_react_friend', 'act_pin_message', 'act_pin_friend', 'act_read_chat', 'act_read_friend'] loop
    execute format('revoke all on function public.%I(jsonb) from public, anon', f);
    execute format('grant execute on function public.%I(jsonb) to authenticated', f);
  end loop;
end $$;
