-- Scooch on Postgres. The same rules as shared/core.ts, which demo mode still uses.
--
-- Nobody reads or writes these tables directly: row level security is on with no
-- policies, and the app only calls the act_* functions at the bottom. Each one
-- checks who is asking, follows the rules, and returns exactly what that person
-- may see, in the same shape the demo returns.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- What people choose from. Kept in step with shared/core.ts and shared/places.ts.
create function public.choices(kind text) returns text[] language sql immutable as $$
  select case kind
    when 'dish' then array['pho','comtam','bundau','lau','nuong','oc','haisan','banhxeo','banhmi','xien','chay','caphe','trasua','che']
    when 'mascot' then array['cat','frog','fox','panda','bear','tiger','rabbit','koala','chick','pig','monkey','dog']
    when 'color' then array['red','blue','green','yellow','pink']
    when 'diet' then array['vegetarian','no-beef','no-seafood','no-spice','halal']
    when 'sticker' then array['joy','clock','yum','ear','fire','heart']
    when 'pay' then array['each','split','price','treat']
    when 'gender' then array['woman','man','other']
    when 'city' then array['Sài Gòn','Hà Nội','Đà Nẵng']
    when 'Sài Gòn' then array['Bến Thành','Tân Định','Thảo Điền','Bình Thạnh','Phú Nhuận','Chợ Lớn','Gò Vấp','Phú Mỹ Hưng','Thủ Đức']
    when 'Hà Nội' then array['Hoàn Kiếm','Ba Đình','Tây Hồ','Đống Đa','Cầu Giấy','Hai Bà Trưng','Thanh Xuân','Mỹ Đình']
    when 'Đà Nẵng' then array['Hải Châu','An Thượng','Mỹ An','Sơn Trà','Thanh Khê']
  end
$$;

-- ── Tables ──────────────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  mascot text not null check (mascot = any (public.choices('mascot'))),
  color text not null check (color = any (public.choices('color'))),
  birth_year int not null,
  -- Private. Only used to let women into women-only tables, and never changes.
  gender text not null check (gender = any (public.choices('gender'))),
  city text not null check (city = any (public.choices('city'))),
  foods text[] not null default '{}',
  diets text[] not null default '{}',
  talk int not null check (talk between 1 and 3),
  banned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- "tables" in the app: a meal someone hosts, with stools for others.
create table public.meals (
  id uuid primary key default gen_random_uuid(),
  -- Past meals stay in everyone's history after the host deletes their account.
  host uuid references public.profiles on delete set null,
  dish text not null check (dish = any (public.choices('dish'))),
  title text not null,
  city text not null check (city = any (public.choices('city'))),
  area text not null,
  place text not null,
  address text not null,
  at timestamptz not null,
  seats int not null check (seats between 2 and 8),
  pay text not null check (pay = any (public.choices('pay'))),
  amount int not null check (amount >= 0),
  women_only boolean not null default false,
  question text not null,
  created_at timestamptz not null default now()
);
create index on public.meals (city, at);
create index on public.meals (host, at);

-- Who sits at a meal, the host included.
create table public.seats (
  meal uuid not null references public.meals on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  at timestamptz not null default clock_timestamp(),
  primary key (meal, person)
);
create index on public.seats (person);

create table public.asks (
  meal uuid not null references public.meals on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  answer text not null,
  state text not null default 'waiting' check (state in ('waiting', 'declined')),
  at timestamptz not null default now(),
  primary key (meal, person)
);
create index on public.asks (person);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  n bigint generated always as identity,
  meal uuid not null references public.meals on delete cascade,
  sender uuid not null references public.profiles on delete cascade,
  text text not null,
  kind text not null default 'text' check (kind in ('text', 'card')),
  at timestamptz not null default now()
);
create index on public.messages (meal, n);
create index on public.messages (sender, at);

-- A sticker, or 'absent' for someone who didn't turn up.
create table public.thanks (
  meal uuid not null references public.meals on delete cascade,
  by uuid not null references public.profiles on delete cascade,
  whom uuid not null references public.profiles on delete cascade,
  sticker text not null,
  primary key (meal, by, whom)
);
create index on public.thanks (whom);

create table public.blocks (
  by uuid not null references public.profiles on delete cascade,
  whom uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now(),
  primary key (by, whom)
);
create index on public.blocks (whom);

-- Reports outlive both accounts, so a moderator can still act on them.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  by uuid,
  about uuid,
  about_name text not null,
  about_phone text,
  meal uuid references public.meals on delete set null,
  meal_title text,
  why text not null,
  at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid,
  banned boolean not null default false
);
create index on public.reports (at) where resolved_at is null;
create index on public.reports (about);

-- A banned phone number can't come back with a new account.
create table public.banned_phones (
  phone text primary key,
  at timestamptz not null default now()
);

create table public.admins (
  person uuid primary key references auth.users on delete cascade
);

create table public.push_tokens (
  token text primary key,
  person uuid not null references public.profiles on delete cascade,
  lang text not null default 'vi' check (lang in ('vi', 'en')),
  updated_at timestamptz not null default now()
);
create index on public.push_tokens (person);

-- Write actions per person per minute, to slow down floods.
create table public.usage (
  person uuid not null,
  minute timestamptz not null,
  count int not null default 0,
  primary key (person, minute)
);

do $$
declare t text;
begin
  foreach t in array array['profiles','meals','seats','asks','messages','thanks','blocks','reports','banned_phones','admins','push_tokens','usage'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ── Helpers ─────────────────────────────────────────────────────────────────

create function public.nope(problem text) returns void language plpgsql as $$
begin
  raise exception using message = problem, errcode = 'P0001';
end $$;

create function public.ms(t timestamptz) returns bigint language sql immutable as $$
  select (extract(epoch from t) * 1000)::bigint
$$;

create function public.clean(x jsonb, lo int, hi int) returns text language plpgsql immutable as $$
declare s text;
begin
  if jsonb_typeof(x) is distinct from 'string' then perform public.nope('bad-input'); end if;
  s := btrim(regexp_replace(x #>> '{}', '\s+', ' ', 'g'));
  if char_length(s) < lo or char_length(s) > hi then perform public.nope('bad-input'); end if;
  return s;
end $$;

create function public.one_of(x jsonb, opts text[]) returns text language plpgsql immutable as $$
begin
  if jsonb_typeof(x) is distinct from 'string' or not (x #>> '{}') = any (opts) then perform public.nope('bad-input'); end if;
  return x #>> '{}';
end $$;

create function public.some_of(x jsonb, opts text[]) returns text[] language plpgsql immutable as $$
begin
  if jsonb_typeof(x) is distinct from 'array' then perform public.nope('bad-input'); end if;
  return coalesce((select array_agg(o order by i) from unnest(opts) with ordinality as u(o, i) where x ? o), '{}');
end $$;

create function public.whole(x jsonb, lo numeric, hi numeric) returns bigint language plpgsql immutable as $$
declare v numeric;
begin
  if jsonb_typeof(x) is distinct from 'number' then perform public.nope('bad-input'); end if;
  v := (x #>> '{}')::numeric;
  if v <> trunc(v) or v < lo or v > hi then perform public.nope('bad-input'); end if;
  return v::bigint;
end $$;

create function public.uuid_or_null(x jsonb) returns uuid language plpgsql immutable as $$
begin
  return (x #>> '{}')::uuid;
exception when others then
  return null;
end $$;

-- The signed-in person, who must have a profile and not be banned.
create function public.signed_in() returns public.profiles language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles;
begin
  if auth.uid() is null then perform nope('sign-in'); end if;
  select * into p from profiles where id = auth.uid();
  if not found then perform nope('sign-in'); end if;
  if p.banned_at is not null then perform nope('banned'); end if;
  return p;
end $$;

create function public.throttle(who uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare c int;
begin
  insert into usage (person, minute, count) values (who, date_trunc('minute', now()), 1)
  on conflict (person, minute) do update set count = usage.count + 1 returning count into c;
  if c > 120 then perform nope('too-fast'); end if;
end $$;

create function public.apart(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from blocks where (by = a and whom = b) or (by = b and whom = a))
$$;

create function public.is_seated(m uuid, who uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from seats where meal = m and person = who)
$$;

-- Women-only tables hide from everyone else, and blocks hide tables both ways.
create function public.can_see(who uuid, m public.meals) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select is_seated(m.id, who) or (
    (not m.women_only or (select gender from profiles where id = who) = 'woman')
    and not exists (select 1 from seats s where s.meal = m.id and apart(who, s.person))
  )
$$;

create function public.find_meal(who uuid, ref jsonb, locked boolean default false) returns public.meals language plpgsql security definer set search_path = public, pg_temp as $$
declare m public.meals;
begin
  if locked then select * into m from meals where meals.id = uuid_or_null(ref) for update;
  else select * into m from meals where meals.id = uuid_or_null(ref); end if;
  if not found or not can_see(who, m) then perform nope('gone'); end if;
  return m;
end $$;

create function public.at_meal(who uuid, ref jsonb, locked boolean default false) returns public.meals language plpgsql security definer set search_path = public, pg_temp as $$
declare m public.meals;
begin
  m := find_meal(who, ref, locked);
  if not is_seated(m.id, who) then perform nope('not-yours'); end if;
  return m;
end $$;

-- A meal counts as over two hours after it starts, and nobody eats two at once.
create function public.busy(who uuid, t timestamptz, except_meal uuid default null) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from seats s join meals m on m.id = s.meal
    where s.person = who and m.id is distinct from except_meal and abs(extract(epoch from m.at - t)) < 7200
  )
$$;

-- What anyone may know about someone: meals eaten, no-shows and stickers, never gender or blocks.
create function public.person_json(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with done as (
    select s.meal,
      (select count(*) from seats x where x.meal = s.meal) as n,
      (select count(*) from thanks t where t.meal = s.meal and t.whom = p and t.sticker = 'absent') as missed
    from seats s join meals m on m.id = s.meal
    where s.person = p and now() >= m.at + interval '2 hours'
  ), counted as (select * from done where n >= 2)
  select
    case when pr.id is null then
      jsonb_build_object('id', coalesce(p::text, ''), 'name', '…', 'mascot', 'koala', 'color', 'blue', 'birthYear', 2000, 'foods', '[]'::jsonb, 'diets', '[]'::jsonb, 'talk', 2)
    else
      jsonb_build_object('id', pr.id, 'name', pr.name, 'mascot', pr.mascot, 'color', pr.color, 'birthYear', pr.birth_year, 'foods', to_jsonb(pr.foods), 'diets', to_jsonb(pr.diets), 'talk', pr.talk)
    end || jsonb_build_object(
      -- One grudge is not enough, unless only one other person was there.
      'meals', (select count(*) from counted where not (missed > 0 and missed * 2 >= n - 1)),
      'absent', (select count(*) from counted where missed > 0 and missed * 2 >= n - 1),
      'stickers', coalesce((
        select jsonb_object_agg(sticker, c) from (
          select t.sticker, count(*) as c from thanks t join counted on counted.meal = t.meal
          where t.whom = p and t.sticker <> 'absent' group by t.sticker
        ) x
      ), '{}'::jsonb)
    )
  from (select 1) as one left join profiles pr on pr.id = p
$$;

create function public.message_json(x public.messages) returns jsonb language sql stable as $$
  select jsonb_build_object('id', x.id, 'from', x.sender, 'text', x.text, 'at', public.ms(x.at), 'kind', x.kind)
$$;

-- A table as one person sees it. Only people at the table learn where it is and read the chat.
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  inside boolean := is_seated(m.id, who);
  over boolean := now() >= m.at + interval '2 hours';
  my_ask text;
begin
  select state into my_ask from asks where meal = m.id and person = who;
  return jsonb_build_object(
    'id', m.id, 'dish', m.dish, 'title', m.title, 'city', m.city, 'area', m.area, 'at', ms(m.at),
    'seats', m.seats, 'pay', m.pay, 'amount', m.amount, 'womenOnly', m.women_only, 'question', m.question,
    'host', person_json(m.host),
    'people', coalesce((select jsonb_agg(person_json(s.person) order by s.at) from seats s where s.meal = m.id), '[]'),
    'mine', case when m.host = who then 'host' when inside then 'seated' else coalesce(my_ask, 'none') end,
    'over', over,
    'where', case when inside then jsonb_build_object('place', m.place, 'address', m.address) end,
    'chat', case when inside then coalesce((
      select jsonb_agg(message_json(x) order by x.n) from (
        select * from messages where meal = m.id order by n desc limit chat_last
      ) x
    ), '[]') end,
    'asks', case when m.host = who and now() < m.at then coalesce((
      select jsonb_agg(jsonb_build_object('person', person_json(a.person), 'answer', a.answer, 'at', ms(a.at)) order by a.at)
      from asks a where a.meal = m.id and a.state = 'waiting'
    ), '[]') else '[]' end,
    'toThank', case when inside and over then coalesce((
      select jsonb_agg(s.person order by s.at) from seats s
      where s.meal = m.id and s.person <> who
        and not exists (select 1 from thanks t where t.meal = m.id and t.by = who and t.whom = s.person)
    ), '[]') else '[]' end
  );
end $$;

-- ── Live updates and push notifications ─────────────────────────────────────

-- Tell these people's open apps to load again. Each person only hears their own topic.
create function public.ping(who uuid[]) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid;
begin
  foreach u in array coalesce(who, '{}') loop
    perform realtime.send('{}'::jsonb, 'changed', 'user:' || u, true);
  end loop;
exception when others then
  -- A missed nudge is not worth failing the action over.
  null;
end $$;

-- Tables appeared, filled up or went away: every open browse list should load again.
create function public.ping_everyone() returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform realtime.send('{}'::jsonb, 'changed', 'tables', false);
exception when others then
  null;
end $$;

create function public.everyone_at(m uuid) returns uuid[] language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(array_agg(distinct p), '{}') from (
    select person as p from seats where meal = m
    union select person from asks where meal = m
    union select host from meals where id = m and host is not null
  ) x
$$;

-- Send a push notification to every phone of someone, in the language that phone uses.
create function public.push(who uuid, vi text, en text, body text, meal uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', token, 'sound', 'default',
    'title', case when lang = 'en' then en else vi end,
    'body', body,
    'data', jsonb_build_object('table', meal)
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

-- Remove someone from a table: their seat and any request.
create function public.take_off(m uuid, who uuid) returns void language sql security definer set search_path = public, pg_temp as $$
  delete from seats where meal = m and person = who;
  delete from asks where meal = m and person = who;
$$;

-- ── Actions the app calls ───────────────────────────────────────────────────

create function public.act_me(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  return jsonb_build_object(
    'id', p.id, 'name', p.name, 'mascot', p.mascot, 'color', p.color, 'birthYear', p.birth_year, 'gender', p.gender,
    'city', p.city, 'foods', to_jsonb(p.foods), 'diets', to_jsonb(p.diets), 'talk', p.talk,
    'blocked', coalesce((select jsonb_agg(whom) from blocks where by = p.id), '[]'),
    'admin', exists (select 1 from admins where person = p.id)
  ) || person_json(p.id) || jsonb_build_object(
    'blockedPeople', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.whom, 'name', x.name) order by b.at)
      from blocks b join profiles x on x.id = b.whom where b.by = p.id
    ), '[]')
  );
end $$;

create function public.act_save(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  old public.profiles;
  year int := extract(year from now() at time zone 'Asia/Ho_Chi_Minh');
  born int;
  g text;
  c text;
begin
  if me is null then perform nope('sign-in'); end if;
  if exists (select 1 from banned_phones b join auth.users u on u.phone = b.phone where u.id = me) then perform nope('banned'); end if;
  select * into old from profiles where id = me;
  if old.banned_at is not null then perform nope('banned'); end if;
  perform throttle(me);
  born := whole(a->'birthYear', 1930, year);
  -- Only the year is asked, so wait until the birthday has surely passed.
  if year - born < 19 then perform nope('too-young'); end if;
  g := one_of(a->'gender', choices('gender'));
  -- Women-only tables rely on this answer, so it can't be switched later.
  if old.id is not null and old.gender <> g then perform nope('bad-input'); end if;
  c := one_of(a->'city', choices('city'));
  if jsonb_typeof(a->'talk') is distinct from 'number' or not (a->>'talk') in ('1', '2', '3') then perform nope('bad-input'); end if;
  insert into profiles (id, name, mascot, color, birth_year, gender, city, foods, diets, talk)
  values (me, clean(a->'name', 1, 20), one_of(a->'mascot', choices('mascot')), one_of(a->'color', choices('color')),
    born, g, c, some_of(a->'foods', choices('dish')), some_of(a->'diets', choices('diet')), (a->>'talk')::int)
  on conflict (id) do update set
    name = excluded.name, mascot = excluded.mascot, color = excluded.color, birth_year = excluded.birth_year,
    city = excluded.city, foods = excluded.foods, diets = excluded.diets, talk = excluded.talk, updated_at = now();
  perform ping(array(select distinct s2.person from seats s1 join seats s2 on s2.meal = s1.meal where s1.person = me and s2.person <> me));
  return null;
end $$;

-- Tables you could still join in a city, soonest first, plus all of yours.
create function public.act_tables(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  c text := one_of(a->'city', choices('city'));
begin
  return jsonb_build_object(
    'open', coalesce((
      select jsonb_agg(meal_json(p.id, m) order by m.at) from meals m where m.id in (
        select o.id from meals o
        where o.city = c and o.at > now()
          and (select count(*) from seats s where s.meal = o.id) < o.seats
          and not is_seated(o.id, p.id) and can_see(p.id, o)
        order by o.at limit 60
      )
    ), '[]'),
    'mine', coalesce((
      select jsonb_agg(meal_json(p.id, m, 1) order by m.at) from meals m
      where is_seated(m.id, p.id)
        or (m.at > now() and exists (select 1 from asks x where x.meal = m.id and x.person = p.id and x.state = 'waiting') and can_see(p.id, m))
    ), '[]')
  );
end $$;

create function public.act_table(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  return meal_json(p.id, find_meal(p.id, a->'id'));
end $$;

create function public.act_host(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  c text;
  t timestamptz;
  pay text;
  women boolean := coalesce(a->'womenOnly' = 'true'::jsonb, false);
  new_id uuid;
begin
  perform throttle(p.id);
  c := one_of(a->'city', choices('city'));
  t := to_timestamp(whole(a->'at', 0, 9007199254740991) / 1000.0);
  if t < now() + interval '15 minutes' then perform nope('past'); end if;
  if t > now() + interval '30 days' then perform nope('bad-input'); end if;
  -- Two people hosting at once must not slip past the limits together.
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if busy(p.id, t) then perform nope('clash'); end if;
  if (select count(*) from meals where host = p.id and at > now()) >= 5 then perform nope('too-many'); end if;
  if women and p.gender <> 'woman' then perform nope('bad-input'); end if;
  pay := one_of(a->'pay', choices('pay'));
  insert into meals (host, city, at, pay, women_only, dish, title, area, place, address, seats, amount, question)
  values (p.id, c, t, pay, women,
    one_of(a->'dish', choices('dish')),
    clean(a->'title', 3, 60),
    one_of(a->'area', choices(c)),
    clean(a->'place', 2, 60),
    clean(a->'address', 5, 120),
    whole(a->'seats', 2, 8),
    case when pay = 'treat' then 0 else whole(a->'amount', 10000, 5000000) end,
    clean(a->'question', 3, 120))
  returning meals.id into new_id;
  insert into seats (meal, person) values (new_id, p.id);
  perform ping_everyone();
  return jsonb_build_object('id', new_id);
end $$;

create function public.act_ask(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  answer text;
begin
  perform throttle(p.id);
  m := find_meal(p.id, a->'id', true);
  answer := clean(a->'answer', 1, 200);
  if now() >= m.at then perform nope('past'); end if;
  if is_seated(m.id, p.id) or exists (select 1 from asks where meal = m.id and person = p.id) then perform nope('bad-input'); end if;
  if (select count(*) from seats where meal = m.id) >= m.seats then perform nope('full'); end if;
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if busy(p.id, m.at) then perform nope('clash'); end if;
  insert into asks (meal, person, answer) values (m.id, p.id, answer);
  perform ping(array[m.host]);
  perform push(m.host, p.name || ' xin một ghế ở bàn của bạn', p.name || ' asked for a seat at your table', m.title, m.id);
  return null;
end $$;

create function public.act_decide(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  guest uuid := uuid_or_null(a->'person');
begin
  perform throttle(p.id);
  m := at_meal(p.id, a->'id', true);
  if m.host <> p.id then perform nope('not-yours'); end if;
  if now() >= m.at then perform nope('past'); end if;
  if not exists (select 1 from asks where meal = m.id and person = guest and state = 'waiting') then perform nope('gone'); end if;
  if a->'yes' is distinct from 'true'::jsonb then
    update asks set state = 'declined' where meal = m.id and person = guest;
    perform ping(array[guest]);
    return null;
  end if;
  if (select count(*) from seats where meal = m.id) >= m.seats then perform nope('full'); end if;
  perform pg_advisory_xact_lock(hashtext(guest::text));
  if busy(guest, m.at) then perform nope('clash'); end if;
  if exists (select 1 from seats s where s.meal = m.id and apart(s.person, guest)) then perform nope('gone'); end if;
  delete from asks where meal = m.id and person = guest;
  insert into seats (meal, person) values (m.id, guest);
  perform ping(everyone_at(m.id));
  perform ping_everyone();
  perform push(guest, 'Bạn được vào bàn rồi!', 'You’re in!', m.title, m.id);
  return null;
end $$;

-- Take back a request, give up a seat, or, as the host, call the meal off.
create function public.act_leave(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  them uuid[];
  u uuid;
begin
  perform throttle(p.id);
  m := find_meal(p.id, a->'id', true);
  if now() >= m.at then perform nope('past'); end if;
  them := everyone_at(m.id);
  if m.host = p.id then
    delete from meals where id = m.id;
    foreach u in array array(select x from unnest(them) x where x <> p.id) loop
      perform push(u, 'Bàn đã bị huỷ', 'This table was called off', m.title, null);
    end loop;
  elsif is_seated(m.id, p.id) or exists (select 1 from asks where meal = m.id and person = p.id and state = 'waiting') then
    perform take_off(m.id, p.id);
  end if;
  perform ping(them);
  perform ping_everyone();
  return null;
end $$;

create function public.act_say(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  body text := clean(a->'text', 1, 500);
  k text := case when a->'kind' = '"card"'::jsonb then 'card' else 'text' end;
  u uuid;
begin
  if (select count(*) from messages where meal = m.id and sender = p.id and at > now() - interval '10 seconds') >= 6 then perform nope('too-fast'); end if;
  perform throttle(p.id);
  insert into messages (meal, sender, text, kind) values (m.id, p.id, body, k);
  delete from messages where meal = m.id and n <= (select n from messages where meal = m.id order by n desc offset 300 limit 1);
  perform ping(everyone_at(m.id));
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    perform push(u, p.name || ' · ' || m.title, p.name || ' · ' || m.title, body, m.id);
  end loop;
  return null;
end $$;

create function public.act_thank(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  them uuid := uuid_or_null(a->'person');
begin
  perform throttle(p.id);
  if now() < m.at + interval '2 hours' or them = p.id or not is_seated(m.id, them) then perform nope('bad-input'); end if;
  if exists (select 1 from thanks where meal = m.id and by = p.id and thanks.whom = them) then perform nope('bad-input'); end if;
  insert into thanks (meal, by, whom, sticker) values (m.id, p.id, them, one_of(a->'sticker', choices('sticker') || 'absent'));
  perform ping(array[them]);
  return null;
end $$;

-- Report someone you can see at a table. They are blocked both ways at once.
create function public.act_report(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  them uuid := uuid_or_null(a->'person');
  why text;
  x public.meals;
begin
  perform throttle(p.id);
  m := find_meal(p.id, a->'id');
  why := clean(a->'why', 1, 500);
  if them is null or them = p.id or not (is_seated(m.id, them) or (m.host = p.id and exists (select 1 from asks where meal = m.id and person = them))) then
    perform nope('bad-input');
  end if;
  insert into reports (by, about, about_name, about_phone, meal, meal_title, why)
  values (p.id, them, (select name from profiles where id = them), (select phone from auth.users where id = them), m.id, m.title, why);
  insert into blocks (by, whom) values (p.id, them) on conflict do nothing;
  -- Nobody should have to sit with someone they just reported.
  for x in select * from meals where at > now() loop
    if x.host = p.id then perform take_off(x.id, them);
    elsif is_seated(x.id, them) or x.host = them then perform take_off(x.id, p.id);
    end if;
  end loop;
  perform ping(array[p.id, them]);
  perform ping_everyone();
  return null;
end $$;

create function public.act_unblock(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  delete from blocks where by = p.id and whom = uuid_or_null(a->'person');
  return null;
end $$;

-- Delete the account, future plans and everything written in chats.
create function public.act_forget(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  them uuid[];
begin
  if me is null or not exists (select 1 from profiles where id = me) then perform nope('sign-in'); end if;
  them := array(select distinct unnest(everyone_at(s.meal)) from seats s join meals m on m.id = s.meal where s.person = me and m.at > now());
  delete from meals where host = me and at > now();
  delete from seats s using meals m where m.id = s.meal and s.person = me and m.at > now();
  -- Profile, messages, thanks given, blocks and phones all go with the login.
  delete from auth.users where id = me;
  perform ping(them);
  perform ping_everyone();
  return null;
end $$;

-- Remember this phone so pushes reach it.
create function public.act_push(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  insert into push_tokens (token, person, lang)
  values (clean(a->'token', 10, 200), p.id, case when a->>'lang' = 'en' then 'en' else 'vi' end)
  on conflict (token) do update set person = excluded.person, lang = excluded.lang, updated_at = now();
  return null;
end $$;

-- ── Moderation ──────────────────────────────────────────────────────────────

create function public.signed_in_admin() returns public.profiles language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  if not exists (select 1 from admins where person = p.id) then perform nope('not-yours'); end if;
  return p;
end $$;

-- Reports nobody has dealt with yet, oldest first.
create function public.act_reports(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in_admin();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'at', ms(r.at), 'why', r.why, 'table', r.meal_title,
      'by', (select name from profiles where id = r.by),
      'about', jsonb_build_object(
        'id', r.about, 'name', r.about_name,
        'gone', not exists (select 1 from profiles where id = r.about),
        'banned', exists (select 1 from profiles where id = r.about and banned_at is not null),
        'reports', (select count(*) from reports o where o.about = r.about)
      )
    ) order by r.at)
    from reports r where r.resolved_at is null
  ), '[]');
end $$;

-- Close a report, and if asked, ban the person: off every future table, and their phone can't return.
create function public.act_resolve(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in_admin();
  r public.reports;
  ban boolean := a->'ban' = 'true'::jsonb;
  them uuid[];
begin
  select * into r from reports where id = uuid_or_null(a->'id');
  if not found then perform nope('gone'); end if;
  if ban and r.about is not null then
    them := array(select distinct unnest(everyone_at(s.meal)) from seats s join meals m on m.id = s.meal where s.person = r.about and m.at > now());
    update profiles set banned_at = now() where id = r.about;
    delete from meals where host = r.about and at > now();
    delete from seats s using meals m where m.id = s.meal and s.person = r.about and m.at > now();
    delete from asks s using meals m where m.id = s.meal and s.person = r.about and m.at > now();
    delete from push_tokens where person = r.about;
    if r.about_phone is not null then insert into banned_phones (phone) values (r.about_phone) on conflict do nothing; end if;
    perform ping(them || r.about);
    perform ping_everyone();
  end if;
  update reports set resolved_at = now(), resolved_by = p.id, banned = ban or banned
  where id = r.id or (ban and about = r.about and resolved_at is null);
  return null;
end $$;

-- ── Housekeeping ────────────────────────────────────────────────────────────

-- Addresses, chats and requests are only kept for a week after the meal.
create function public.tidy() returns void language sql security definer set search_path = public, pg_temp as $$
  delete from messages x using meals m where m.id = x.meal and m.at < now() - interval '2 hours' - interval '7 days';
  delete from asks x using meals m where m.id = x.meal and m.at < now() - interval '2 hours' - interval '7 days';
  update meals set address = '' where address <> '' and at < now() - interval '2 hours' - interval '7 days';
  delete from usage where minute < now() - interval '10 minutes';
$$;
select cron.schedule('scooch-tidy', '17 * * * *', 'select public.tidy()');

-- ── Who may call what ───────────────────────────────────────────────────────

revoke execute on all functions in schema public from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['me','save','tables','table','host','ask','decide','leave','say','thank','report','unblock','forget','push','reports','resolve'] loop
    execute format('grant execute on function public.act_%s(jsonb) to authenticated', f);
  end loop;
end $$;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Each person may listen only to their own private channel.
create policy "Hear about yourself" on realtime.messages for select to authenticated
  using (realtime.topic() = 'user:' || (select auth.uid())::text);
