-- Fair-play rules and new ways to find and talk about tables, mirroring shared/core.ts:
-- two meals a day, four hours apart; requests that run out; a pause for quitting
-- less than four hours before; hosts calling off with a reason; private feedback;
-- a table's vibe; "tell me when a table like this opens"; and replies under posts.

-- ── Two meals a day, at least four hours apart ─────────────────────────────

create function public.day_full(who uuid, t timestamptz, except_meal uuid default null) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select (
    select count(*) from seats s join meals m on m.id = s.meal
    where s.person = who and m.id is distinct from except_meal
      and (m.at at time zone 'Asia/Ho_Chi_Minh')::date = (t at time zone 'Asia/Ho_Chi_Minh')::date
  ) >= 2
$$;
-- Busy means another meal less than four hours away, or two meals already that day in Vietnam.
create or replace function public.busy(who uuid, t timestamptz, except_meal uuid default null) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from seats s join meals m on m.id = s.meal
    where s.person = who and m.id is distinct from except_meal and abs(extract(epoch from m.at - t)) < 14400
  ) or day_full(who, t, except_meal)
$$;

-- ── A table's vibe ─────────────────────────────────────────────────────────

alter table public.meals add column vibe text check (vibe in ('chill', 'deep', 'romantic', 'lively', 'quiet', 'foodie'));

alter function public.act_host(jsonb) rename to host_before_vibe;
create function public.act_host(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  v text;
  r jsonb;
begin
  if a->'vibe' is not null and jsonb_typeof(a->'vibe') <> 'null' then
    v := one_of(a->'vibe', array['chill', 'deep', 'romantic', 'lively', 'quiet', 'foodie']);
  end if;
  if jsonb_typeof(a->'at') = 'number' and day_full(p.id, to_timestamp((a->>'at')::numeric / 1000.0)) then perform nope('day-full'); end if;
  -- The alert trigger reads the vibe-less row, which is fine: alerts match dish and district only.
  r := host_before_vibe(a);
  if v is not null then update meals set vibe = v where id = (r->>'id')::uuid; end if;
  return r;
end $$;

create or replace function public.act_repeat(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  t timestamptz;
begin
  if m.host <> p.id then perform nope('not-yours'); end if;
  t := m.at + interval '7 days';
  while t < now() + interval '15 minutes' loop t := t + interval '7 days'; end loop;
  return act_host(jsonb_build_object(
    'dish', m.dish, 'title', m.title, 'city', m.city, 'area', m.area, 'place', m.place,
    'address', case when length(m.address) >= 5 then m.address else m.place || ', ' || m.area end,
    'at', ms(t), 'seats', m.seats, 'pay', m.pay, 'amount', greatest(m.amount, 10000), 'womenOnly', m.women_only,
    'question', m.question, 'lang', m.lang, 'vibe', m.vibe,
    -- A week on, the coordinates may already be gone; then the place starts fresh.
    'placeId', case when m.lat is null then null else m.place_id end, 'lat', m.lat, 'lng', m.lng));
end $$;

alter function public.act_edit(jsonb) rename to edit_before_day;
create function public.act_edit(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := at_meal(p.id, a->'id');
begin
  if m.host = p.id and jsonb_typeof(a->'at') = 'number' and (a->>'at')::numeric <> ms(m.at)
    and (select count(*) from seats where meal = m.id) <= 1
    and day_full(p.id, to_timestamp((a->>'at')::numeric / 1000.0), m.id) then perform nope('day-full'); end if;
  return edit_before_day(a);
end $$;

-- ── Requests run out after a day, or an hour before the meal ───────────────

alter table public.asks add column told_expired boolean not null default false;

create function public.ask_expires(asked timestamptz, meal_at timestamptz) returns timestamptz language sql immutable as $$
  select least(asked + interval '24 hours', meal_at - interval '1 hour')
$$;

alter function public.act_ask(jsonb) rename to ask_before_expiry;
create function public.act_ask(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := find_meal(p.id, a->'id');
  friend uuid := uuid_or_null(a->'plus');
begin
  -- Asks close an hour before: the host has no time left to answer.
  if now() >= m.at - interval '1 hour' then perform nope('past'); end if;
  -- A request that ran out can be sent again.
  delete from asks where meal = m.id and (person = p.id or plus = p.id) and state = 'waiting' and now() >= ask_expires(at, m.at);
  if day_full(p.id, m.at) or (friend is not null and day_full(friend, m.at)) then perform nope('day-full'); end if;
  return ask_before_expiry(a);
end $$;

alter function public.act_decide(jsonb) rename to decide_before_expiry;
create function public.act_decide(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
begin
  if m.host = p.id and exists (
    select 1 from asks where meal = m.id and person = uuid_or_null(a->'person') and state = 'waiting' and now() >= ask_expires(at, m.at)
  ) then perform nope('past'); end if;
  return decide_before_expiry(a);
end $$;

-- Tables say when your request runs out, show "expired" once it has, and hide run-out requests from the host.
alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_vibe;
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  base jsonb := meal_json_before_vibe(who, m, chat_last);
  mine public.asks;
  gone boolean;
begin
  select * into mine from asks where meal = m.id and (person = who or plus = who);
  gone := mine.meal is not null and mine.state = 'waiting' and now() >= ask_expires(mine.at, m.at);
  return base || jsonb_build_object(
    'vibe', m.vibe,
    'mine', case when gone and base->>'mine' = 'waiting' then 'expired' else base->>'mine' end,
    'expires', case when mine.meal is not null and mine.state = 'waiting' and not gone then ms(ask_expires(mine.at, m.at)) end,
    'asks', coalesce((
      select jsonb_agg(x || jsonb_build_object('expires', ms(ask_expires(to_timestamp((x->>'at')::numeric / 1000.0), m.at))))
      from jsonb_array_elements(base->'asks') x
      where not (x->>'state' = 'waiting' and now() >= ask_expires(to_timestamp((x->>'at')::numeric / 1000.0), m.at))
    ), '[]')
  );
end $$;

-- The asker hears once when their request ran out.
alter function public.remind() rename to remind_before_expiry;
create function public.remind() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x record;
begin
  perform remind_before_expiry();
  for x in
    update asks a set told_expired = true from meals m
    where m.id = a.meal and a.state = 'waiting' and not a.told_expired and now() >= ask_expires(a.at, m.at) and m.at > now()
    returning a.person, a.plus, m.title, m.id
  loop
    perform push(x.person, 'Yêu cầu xin ghế đã hết hạn', 'Your request ran out. The host didn’t answer in time', x.title, x.id);
  end loop;
end $$;

-- ── Quitting less than four hours before, and hosts calling off with a reason ──

alter table public.profiles add column late_until timestamptz;
create table public.late_cancels (
  person uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now()
);
create index on public.late_cancels (person, at);
alter table public.late_cancels enable row level security;

create function public.late_cancel(who uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  n int;
  until timestamptz;
begin
  insert into late_cancels (person) values (who);
  select count(*) into n from late_cancels where person = who and at > now() - interval '30 days';
  until := now() + case when n >= 3 then interval '7 days' else interval '1 day' end;
  update profiles set cancels = cancels + 1, late_until = until, paused_until = greatest(coalesce(paused_until, until), until) where id = who;
end $$;

create table public.cancel_notices (
  id uuid primary key default gen_random_uuid(),
  person uuid not null references public.profiles on delete cascade,
  title text not null,
  meal_at timestamptz not null,
  host_name text not null,
  reason text not null check (reason in ('sick', 'emergency', 'place-closed', 'too-few', 'plans-changed', 'other')),
  note text not null default '',
  at timestamptz not null default now()
);
create index on public.cancel_notices (person, at);
alter table public.cancel_notices enable row level security;

-- The inner leave, which the push-to-host wrapper calls.
create or replace function public.leave_before_notify(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  them uuid[];
  told uuid[];
  u uuid;
  why text;
  note text := '';
  guests boolean;
begin
  perform throttle(p.id);
  m := find_meal(p.id, a->'id', true);
  if now() >= m.at then perform nope('past'); end if;
  them := everyone_at(m.id) || array(select person from asks where meal = m.id and plus = p.id);
  if m.host = p.id then
    why := case when a->'reason' is null then 'other' else one_of(a->'reason', array['sick', 'emergency', 'place-closed', 'too-few', 'plans-changed', 'other']) end;
    if a->'note' is not null and a->>'note' <> '' then note := tidy_words(clean(a->'note', 0, 200)); end if;
    guests := cardinality(everyone_at(m.id)) > 1;
    -- Calling off a table people are counting on: on the day it shows, and within four hours it pauses you too.
    if guests and m.at - now() < interval '4 hours' then perform late_cancel(p.id);
    elsif guests and m.at - now() < interval '24 hours' then update profiles set cancels = cancels + 1 where id = p.id;
    end if;
    told := array(
      select distinct x from unnest(
        everyone_at(m.id)
        || array(select person from asks where meal = m.id and state <> 'declined')
        || array(select plus from asks where meal = m.id and state <> 'declined' and plus is not null)
      ) x where x <> p.id
    );
    insert into cancel_notices (person, title, meal_at, host_name, reason, note)
    select x, m.title, m.at, p.name, why, note from unnest(told) x;
    delete from meals where id = m.id;
    foreach u in array told loop
      perform push(u, 'Bàn đã bị huỷ: ' || reason_words(why, 'vi'), 'This table was called off: ' || reason_words(why, 'en'),
        case when note = '' then m.title else m.title || ' · “' || note || '”' end, null);
    end loop;
  elsif is_seated(m.id, p.id) then
    if m.at - now() < interval '4 hours' then perform late_cancel(p.id); end if;
    perform take_off(m.id, p.id);
    perform refill(m.id);
  elsif exists (select 1 from asks where meal = m.id and (person = p.id or plus = p.id) and state <> 'declined') then
    perform take_off(m.id, p.id);
  end if;
  perform ping(them);
  perform ping_everyone();
  return null;
end $$;

create function public.reason_words(why text, lang text) returns text language sql immutable as $$
  select case lang when 'en' then
    case why when 'sick' then 'the host is unwell' when 'emergency' then 'something urgent came up' when 'place-closed' then 'the place is closed'
      when 'too-few' then 'not enough people' when 'plans-changed' then 'plans changed' else 'the host can’t make it' end
  else
    case why when 'sick' then 'chủ bàn bị ốm' when 'emergency' then 'chủ bàn có việc gấp' when 'place-closed' then 'quán đóng cửa'
      when 'too-few' then 'chưa đủ người' when 'plans-changed' then 'kế hoạch thay đổi' else 'chủ bàn không tới được' end
  end
$$;

create function public.act_seen(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  delete from cancel_notices where person = p.id;
  return null;
end $$;

-- ── Private feedback after the meal ────────────────────────────────────────

create table public.feedback (
  meal uuid not null references public.meals on delete cascade,
  by uuid not null references public.profiles on delete cascade,
  about uuid not null references public.profiles on delete cascade,
  notes text[] not null default '{}',
  text text not null default '',
  at timestamptz not null default now(),
  primary key (meal, by, about)
);
create index on public.feedback (about);
alter table public.feedback enable row level security;

create function public.act_feedback(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  them uuid := uuid_or_null(a->'person');
  notes text[];
  line text := '';
begin
  perform throttle(p.id);
  if now() < m.at + interval '2 hours' or them is null or them = p.id or not is_seated(m.id, them) then perform nope('bad-input'); end if;
  if exists (select 1 from feedback where meal = m.id and by = p.id and about = them) then perform nope('bad-input'); end if;
  notes := some_of(a->'notes', case when m.host = them
    then array['welcoming', 'great-place', 'kept-it-going', 'well-organised', 'started-late', 'hard-to-find', 'too-loud']
    else array['friendly', 'good-listener', 'fun', 'on-time', 'came-late', 'on-phone', 'talked-over'] end);
  if a->'text' is not null and a->>'text' <> '' then line := tidy_words(clean(a->'text', 0, 300)); end if;
  if cardinality(notes) = 0 and line = '' then perform nope('bad-input'); end if;
  insert into feedback (meal, by, about, notes, text) values (m.id, p.id, them, notes, line);
  return null;
end $$;

-- ── "Tell me when a table like this opens" ─────────────────────────────────

create table public.table_alerts (
  person uuid primary key references public.profiles on delete cascade,
  city text not null,
  dishes text[] not null default '{}',
  areas text[] not null default '{}',
  since timestamptz not null default now()
);
alter table public.table_alerts enable row level security;

create function public.act_alert(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  c text;
begin
  perform throttle(p.id);
  if a->'city' is null then
    delete from table_alerts where person = p.id;
    return null;
  end if;
  c := one_of(a->'city', choices('city'));
  insert into table_alerts (person, city, dishes, areas, since)
  values (p.id, c, some_of(coalesce(a->'dishes', '[]'), choices('dish')), some_of(coalesce(a->'areas', '[]'), choices(c)), now())
  on conflict (person) do update set city = excluded.city, dishes = excluded.dishes, areas = excluded.areas, since = excluded.since;
  return null;
end $$;

create function public.alert_matches(x public.table_alerts, m public.meals) returns boolean language sql stable as $$
  select m.city = x.city and (cardinality(x.dishes) = 0 or m.dish = any (x.dishes)) and (cardinality(x.areas) = 0 or m.area = any (x.areas))
$$;

-- A new table tells everyone whose alert it matches, except the host and anyone kept apart from them.
create function public.tell_alerts() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid;
begin
  for u in
    select x.person from table_alerts x join profiles p on p.id = x.person
    where x.person <> new.host and p.banned_at is null and alert_matches(x, new) and not apart(new.host, x.person)
      and (not new.women_only or p.gender = 'woman')
  loop
    perform push(u, 'Có bàn mới hợp với bạn!', 'A table you’d like just opened', new.title, new.id);
  end loop;
  return new;
end $$;
create trigger tell_alerts after insert on public.meals for each row execute function public.tell_alerts();

-- ── Replies under posts, Threads style ─────────────────────────────────────

create table public.story_replies (
  id uuid primary key default gen_random_uuid(),
  story uuid not null references public.stories on delete cascade,
  by uuid not null references public.profiles on delete cascade,
  text text not null,
  at timestamptz not null default now()
);
create index on public.story_replies (story, at);
alter table public.story_replies enable row level security;

create function public.reply_count(who uuid, s uuid) returns bigint language sql stable security definer set search_path = public, pg_temp as $$
  select count(*) from story_replies r join profiles p on p.id = r.by
  where r.story = s and p.banned_at is null and not apart(who, r.by)
$$;

alter function public.story_json(uuid, public.stories) rename to story_json_before_replies;
create function public.story_json(who uuid, s public.stories) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select story_json_before_replies(who, s) || jsonb_build_object('replies', reply_count(who, s.id))
$$;

-- Who can be @mentioned under a post: its author, the people at that meal, and whoever replied.
create function public.thread_people(who uuid, s public.stories) returns uuid[] language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(array_agg(distinct x), '{}') from unnest(
    array[s.author] || array(select person from seats where meal = s.meal) || array(select by from story_replies where story = s.id)
  ) x join profiles p on p.id = x
  where x <> who and p.banned_at is null and not apart(who, x)
$$;

create function public.act_thread(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
begin
  if apart(p.id, s.author) then perform nope('gone'); end if;
  return jsonb_build_object(
    'story', story_json(p.id, s),
    'replies', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'text', r.text, 'at', ms(r.at), 'author', person_json(r.by), 'mine', r.by = p.id) order by r.at)
      from story_replies r join profiles x on x.id = r.by
      where r.story = s.id and x.banned_at is null and not apart(p.id, r.by)
    ), '[]'),
    'people', coalesce((select jsonb_agg(person_json(x)) from unnest(thread_people(p.id, s)) x), '[]')
  );
end $$;

-- A reply. The app sends who it @mentions; only people who can see the post hear about it.
create function public.act_reply(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  s public.stories := find_story(p.id, a->'story');
  body text;
  new_id uuid;
  u uuid;
  told uuid[] := '{}';
begin
  perform throttle(p.id);
  if apart(p.id, s.author) then perform nope('gone'); end if;
  body := tidy_words(clean(a->'text', 1, 300));
  if (select count(*) from story_replies where story = s.id and by = p.id and at > now() - interval '10 seconds') >= 3 then perform nope('too-fast'); end if;
  if (select count(*) from story_replies where story = s.id) >= 200 then perform nope('too-many'); end if;
  insert into story_replies (story, by, text) values (s.id, p.id, body) returning id into new_id;
  if jsonb_typeof(a->'mentions') = 'array' then
    for u in select uuid_or_null(x) from jsonb_array_elements(a->'mentions') x loop
      continue when u is null or u = any (told) or not (u = any (thread_people(p.id, s))) or not story_visible(s, u);
      told := told || u;
      perform push(u, p.name || ' nhắc đến bạn', p.name || ' mentioned you', body, null);
    end loop;
  end if;
  if s.author <> p.id and not (s.author = any (told)) then
    perform push(s.author, p.name || ' trả lời ảnh của bạn', p.name || ' replied to your post', body, null);
  end if;
  return jsonb_build_object('id', new_id);
end $$;

create function public.act_unreply(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
  rid uuid;
  writer uuid;
begin
  select x.id, x.by into rid, writer from story_replies x where x.id = uuid_or_null(a->'reply') and x.story = s.id;
  if rid is null then perform nope('gone'); end if;
  if writer <> p.id and s.author <> p.id then perform nope('not-yours'); end if;
  delete from story_replies where id = rid;
  return null;
end $$;

-- ── Usernames: names repeat, so everyone also gets a unique @username ─────

alter table public.profiles add column username text;

-- A name as a username: "Bảo Anh" becomes "baoanh". Lowercase letters and numbers, 2 to 15 of them.
create function public.username_base(name text) returns text language sql immutable as $$
  -- rpad would also cut a longer name down, so it only pads a one-letter one.
  select case when char_length(b) < 2 then rpad(b, 2, '0') else b end from (
    select coalesce(nullif(left(regexp_replace(translate(lower(name),
      'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ',
      'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'), '[^a-z0-9]', '', 'g'), 15), ''), 'friend') as b
  ) x
$$;
-- The base if nobody has it, otherwise the base with the smallest number that is free.
create function public.free_username(base text, who uuid default null) returns text language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  n int := 1;
  u text := base;
begin
  while exists (select 1 from profiles where username = u and id is distinct from who) loop
    n := n + 1;
    u := base || n;
  end loop;
  return u;
end $$;

do $$
declare r record;
begin
  for r in select id, name from public.profiles where username is null order by created_at loop
    update public.profiles set username = public.free_username(public.username_base(r.name), r.id) where id = r.id;
  end loop;
end $$;
alter table public.profiles alter column username set not null;
alter table public.profiles add constraint profiles_username_key unique (username);
alter table public.profiles add constraint profiles_username_check check (username ~ '^[a-z0-9._]{2,20}$');

-- A new profile gets a username from its name, until its owner picks one.
create function public.fill_username() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.username is null then new.username := free_username(username_base(new.name), new.id); end if;
  return new;
end $$;
create trigger fill_username before insert on public.profiles for each row execute function public.fill_username();

-- Saving a profile can set the username. Left out (older apps), it keeps the one you have.
alter function public.act_save(jsonb) rename to save_before_username;
create function public.act_save(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  u text;
  r jsonb;
begin
  if me is null then perform nope('sign-in'); end if;
  if a->'username' is not null and jsonb_typeof(a->'username') <> 'null' and a->>'username' <> '' then
    if jsonb_typeof(a->'username') <> 'string' then perform nope('bad-input'); end if;
    u := lower(btrim(a->>'username'));
    if u !~ '^[a-z0-9._]{2,20}$' then perform nope('bad-input'); end if;
    perform pg_advisory_xact_lock(hashtext('username:' || u));
    if exists (select 1 from profiles where username = u and id <> me) then perform nope('taken'); end if;
  end if;
  r := save_before_username(a);
  if u is not null then update profiles set username = u where id = me; end if;
  return r;
end $$;

-- Whether a username is free, for the profile form to say as you type.
create function public.act_name_free(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  u text := lower(coalesce(a->>'username', ''));
begin
  perform throttle(p.id);
  return jsonb_build_object('free', u ~ '^[a-z0-9._]{2,20}$' and not exists (select 1 from profiles where username = u and id <> p.id));
end $$;

alter function public.person_json(uuid) rename to person_json_before_username;
create function public.person_json(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select person_json_before_username(p) || jsonb_build_object('username', coalesce((select username from profiles where id = p), ''))
$$;

-- ── Search: posts by #hashtag, people by @username, like Threads ─────────
-- Lowercase without Vietnamese accents, so "banh mi" finds "Bánh mì".
create function public.fold_vi(x text) returns text language sql immutable as $$
  select translate(lower(coalesce(x, '')),
    'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ',
    'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd')
$$;
-- The hashtags in a caption, lowercased, without the #. A tag runs until a space or ASCII punctuation.
create function public.hashtags(x text) returns text[] language sql immutable as $$
  select coalesce(array_agg(distinct lower(r[1])), '{}') from regexp_matches(coalesce(x, ''), '#([^\s!-/:-@\[-^`{-~]+)', 'g') as m(r)
$$;

-- "#tag" finds posts with that hashtag, "@name" people by username and their posts,
-- anything else captions, table titles, names and usernames. With nothing typed: the top hashtags.
create function public.act_search(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  c text := one_of(a->'city', choices('city'));
  q text := lower(left(btrim(coalesce(a->>'q', '')), 60));
  kind text := case when left(q, 1) in ('#', '@') then left(q, 1) else '' end;
  w text := fold_vi(regexp_replace(q, '^[#@]', ''));
  tags jsonb;
  posts jsonb;
  people jsonb;
begin
  perform throttle(p.id);
  select coalesce(jsonb_agg(jsonb_build_object('tag', tag, 'posts', n) order by n desc, tag), '[]') into tags from (
    select h as tag, count(*) as n
    from stories s join meals m on m.id = s.meal cross join lateral unnest(hashtags(s.caption)) h
    where m.city = c and story_visible(s, p.id) and strpos(fold_vi(h), w) = 1
    group by h order by count(*) desc, h limit 10
  ) x;
  if w = '' then return jsonb_build_object('posts', '[]'::jsonb, 'people', '[]'::jsonb, 'tags', tags); end if;
  select coalesce(jsonb_agg(person_json(u.id) order by u.username), '[]') into people from (
    select pr.id, pr.username from profiles pr
    where kind <> '#' and pr.banned_at is null and (pr.id = p.id or not apart(p.id, pr.id))
      and case when kind = '@' then strpos(pr.username, w) = 1 else strpos(pr.username, w) > 0 or strpos(fold_vi(pr.name), w) > 0 end
    order by pr.username limit 30
  ) u;
  select coalesce(jsonb_agg(story_json(p.id, s) order by s.at desc), '[]') into posts from (
    select s.* from stories s join meals m on m.id = s.meal join profiles pr on pr.id = s.author
    where m.city = c and story_visible(s, p.id) and case
      when kind = '#' then exists (select 1 from unnest(hashtags(s.caption)) h where fold_vi(h) = w)
      when kind = '@' then strpos(pr.username, w) = 1
      else strpos(fold_vi(s.caption), w) > 0 or strpos(fold_vi(m.title), w) > 0 or strpos(pr.username, w) > 0 or strpos(fold_vi(pr.name), w) > 0
    end
    order by s.at desc limit 60
  ) s;
  return jsonb_build_object('posts', posts, 'people', people, 'tags', tags);
end $$;

-- ── Email: a code sent by Resend proves the address, then a welcome ───────
-- The email edge function makes the code and sends the mail; these keep the rules.
-- Only a hash of the code is kept, and only for ten minutes.

alter table public.profiles add column email text, add column email_verified_at timestamptz, add column welcomed_at timestamptz;
create unique index profiles_email_key on public.profiles (email) where email is not null;

create table public.email_codes (
  person uuid primary key references public.profiles on delete cascade,
  email text not null,
  hash text not null,
  expires timestamptz not null,
  tries int not null default 0,
  sent_at timestamptz not null default now(),
  -- Sends in the current hour, to stop anyone using Scooch to flood an inbox.
  hour_start timestamptz not null default now(),
  sends int not null default 1
);
alter table public.email_codes enable row level security;

-- Before a code goes out: a real profile, a sensible address nobody else has proved, and not too often.
create function public.email_code_start(who uuid, addr text, code_hash text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles;
  e text := lower(btrim(coalesce(addr, '')));
  x public.email_codes;
begin
  select * into p from profiles where id = who;
  if p.id is null then perform nope('sign-in'); end if;
  if p.banned_at is not null then perform nope('banned'); end if;
  if char_length(e) > 254 or e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then perform nope('bad-input'); end if;
  if exists (select 1 from profiles where email = e and id <> who) then perform nope('taken'); end if;
  select * into x from email_codes where person = who for update;
  if x.person is not null then
    if x.sent_at > now() - interval '60 seconds' then perform nope('too-fast'); end if;
    if x.hour_start > now() - interval '1 hour' and x.sends >= 5 then perform nope('too-fast'); end if;
  end if;
  insert into email_codes (person, email, hash, expires) values (who, e, code_hash, now() + interval '10 minutes')
  on conflict (person) do update set email = excluded.email, hash = excluded.hash, expires = excluded.expires, tries = 0, sent_at = now(),
    hour_start = case when email_codes.hour_start > now() - interval '1 hour' then email_codes.hour_start else now() end,
    sends = case when email_codes.hour_start > now() - interval '1 hour' then email_codes.sends + 1 else 1 end;
  return jsonb_build_object('email', e, 'name', p.name);
end $$;

-- Checking a code. A wrong one counts, and five wrong ones need a new code. Never raises on a wrong code,
-- so the count sticks.
create function public.email_code_check(who uuid, code_hash text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  x public.email_codes;
  p public.profiles;
begin
  select * into x from email_codes where person = who for update;
  if x.person is null or now() > x.expires then return jsonb_build_object('problem', 'code-expired'); end if;
  if x.tries >= 5 then return jsonb_build_object('problem', 'code-expired'); end if;
  if x.hash <> code_hash then
    update email_codes set tries = tries + 1 where person = who;
    return jsonb_build_object('problem', 'wrong-code', 'left', 4 - x.tries);
  end if;
  if exists (select 1 from profiles where email = x.email and id <> who) then return jsonb_build_object('problem', 'taken'); end if;
  delete from email_codes where person = who;
  select * into p from profiles where id = who;
  update profiles set email = x.email, email_verified_at = now(), welcomed_at = coalesce(welcomed_at, now()) where id = who;
  return jsonb_build_object('email', x.email, 'name', p.name, 'username', p.username, 'city', p.city, 'welcome', p.welcomed_at is null);
end $$;

-- ── What "me" now says ─────────────────────────────────────────────────────

alter function public.act_me(jsonb) rename to me_before_rules;
create function public.act_me(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  x public.table_alerts;
begin
  select * into x from table_alerts where person = p.id;
  return me_before_rules(a) || jsonb_build_object(
    'username', p.username,
    'email', case when p.email_verified_at is not null then p.email end,
    'pauseWhy', case when p.paused_until > now() then case when p.late_until >= p.paused_until then 'late' else 'absent' end end,
    'lateRecent', (select count(*) from late_cancels where person = p.id and at > now() - interval '30 days'),
    'notices', coalesce((
      select jsonb_agg(jsonb_build_object('id', n.id, 'title', n.title, 'at', ms(n.meal_at), 'host', n.host_name, 'reason', n.reason, 'note', n.note, 'when', ms(n.at)) order by n.at)
      from (select * from cancel_notices where person = p.id order by at desc limit 10) n
    ), '[]'),
    'alert', case when x.person is null then null else jsonb_build_object('city', x.city, 'dishes', to_jsonb(x.dishes), 'areas', to_jsonb(x.areas), 'since', ms(x.since)) end,
    'alertTables', case when x.person is null then '[]'::jsonb else coalesce((
      select jsonb_agg(m.id order by m.at) from meals m
      where m.created_at >= x.since and m.at > now() and alert_matches(x, m) and not is_seated(m.id, p.id) and can_see(p.id, m)
        and (select count(*) from seats s where s.meal = m.id) < m.seats
    ), '[]') end,
    'feedback', jsonb_build_object(
      'notes', coalesce((
        select jsonb_object_agg(n, c) from (
          select n, count(*) c from feedback f, unnest(f.notes) n where f.about = p.id and not apart(p.id, f.by) group by n
        ) y
      ), '{}'),
      'lines', coalesce((
        select jsonb_agg(text) from (
          select f.text from feedback f join meals m on m.id = f.meal
          where f.about = p.id and f.text <> '' and not apart(p.id, f.by) order by m.at desc limit 5
        ) y
      ), '[]')
    )
  );
end $$;

revoke all on function public.day_full(uuid, timestamptz, uuid), public.host_before_vibe(jsonb), public.edit_before_day(jsonb),
  public.ask_expires(timestamptz, timestamptz), public.ask_before_expiry(jsonb), public.decide_before_expiry(jsonb),
  public.meal_json_before_vibe(uuid, public.meals, int), public.meal_json(uuid, public.meals, int),
  public.remind_before_expiry(), public.remind(), public.late_cancel(uuid), public.leave_before_notify(jsonb), public.reason_words(text, text),
  public.alert_matches(public.table_alerts, public.meals), public.tell_alerts(), public.reply_count(uuid, uuid),
  public.story_json_before_replies(uuid, public.stories), public.story_json(uuid, public.stories), public.thread_people(uuid, public.stories),
  public.me_before_rules(jsonb), public.busy(uuid, timestamptz, uuid),
  public.username_base(text), public.fold_vi(text), public.hashtags(text), public.free_username(text, uuid), public.save_before_username(jsonb), public.fill_username(),
  public.person_json_before_username(uuid), public.person_json(uuid),
  public.email_code_start(uuid, text, text), public.email_code_check(uuid, text)
  from public, anon, authenticated;
revoke all on function public.act_host(jsonb), public.act_repeat(jsonb), public.act_edit(jsonb), public.act_ask(jsonb), public.act_decide(jsonb),
  public.act_seen(jsonb), public.act_feedback(jsonb), public.act_alert(jsonb), public.act_thread(jsonb), public.act_reply(jsonb),
  public.act_unreply(jsonb), public.act_me(jsonb), public.act_save(jsonb), public.act_name_free(jsonb), public.act_search(jsonb)
  from public, anon;
grant execute on function public.act_host(jsonb), public.act_repeat(jsonb), public.act_edit(jsonb), public.act_ask(jsonb), public.act_decide(jsonb),
  public.act_seen(jsonb), public.act_feedback(jsonb), public.act_alert(jsonb), public.act_thread(jsonb), public.act_reply(jsonb),
  public.act_unreply(jsonb), public.act_me(jsonb), public.act_save(jsonb), public.act_name_free(jsonb), public.act_search(jsonb)
  to authenticated;
grant execute on function public.email_code_start(uuid, text, text), public.email_code_check(uuid, text) to service_role;
