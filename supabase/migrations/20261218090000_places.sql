-- Places from Google Maps, a map and distances, sharing where you are with your
-- table around the meal, and each meal remembered for the journey page.
-- Same rules as shared/core.ts.

-- ── Columns and tables ──────────────────────────────────────────────────────

-- Google's terms let us keep the place id for good; coordinates go a week after the meal.
alter table public.meals
  add column place_id text check (place_id ~ '^[A-Za-z0-9_-]+$' and char_length(place_id) <= 300),
  add column lat double precision,
  add column lng double precision;

-- Where someone at a table is right now. Only from an hour before until the meal ends.
create table public.spots (
  meal uuid not null references public.meals on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  lat double precision not null,
  lng double precision not null,
  at timestamptz not null default now(),
  primary key (meal, person)
);
alter table public.spots enable row level security;
revoke all on public.spots from anon, authenticated;

-- Google calls cost money, so each person gets a daily allowance.
create table public.google_usage (
  person uuid not null,
  day date not null,
  count int not null default 0,
  primary key (person, day)
);
alter table public.google_usage enable row level security;
revoke all on public.google_usage from anon, authenticated;

-- ── Helpers ─────────────────────────────────────────────────────────────────

-- Straight-line distance in metres. Kept in step with shared/places.ts.
create or replace function public.metres(lat1 float8, lng1 float8, lat2 float8, lng2 float8) returns float8 language sql immutable as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ))
$$;

create or replace function public.city_middle(c text, out lat float8, out lng float8) language sql immutable as $$
  select x.lat, x.lng from (values ('Sài Gòn', 10.7769, 106.7009), ('Hà Nội', 21.0278, 105.8342), ('Đà Nẵng', 16.0544, 108.2022)) as x(city, lat, lng)
  where x.city = c
$$;

create or replace function public.is_number(x jsonb) returns boolean language sql immutable as $$
  select coalesce(jsonb_typeof(x) = 'number', false)
$$;
create or replace function public.is_null(x jsonb) returns boolean language sql immutable as $$
  select x is null or jsonb_typeof(x) = 'null'
$$;

-- From an hour before the meal until it ends.
create or replace function public.sharing_open(m public.meals) returns boolean language sql stable as $$
  select now() between m.at - interval '1 hour' and m.at + interval '2 hours'
$$;

-- Remove someone from a table: their seat, their request, being someone's plus one, and where they are.
create or replace function public.take_off(m uuid, who uuid) returns void language sql security definer set search_path = public, pg_temp as $$
  delete from seats where meal = m and person = who;
  delete from asks where meal = m and person = who;
  update asks set plus = null where meal = m and plus = who;
  delete from spots where meal = m and person = who;
$$;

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
        'id', mine.id, 'dish', mine.dish, 'city', mine.city, 'area', mine.area, 'place', mine.place, 'at', ms(mine.at),
        'hosted', coalesce(mine.host = who, false), 'lang', mine.lang,
        'people', (select count(*) from seats s where s.meal = mine.id)
      ) order by mine.at desc) from mine
    ), '[]')
  )
$$;

-- ── Tables as people see them ───────────────────────────────────────────────

create or replace function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  inside boolean := is_seated(m.id, who);
  over boolean := now() >= m.at + interval '2 hours';
  around boolean := inside and sharing_open(m);
  my_ask public.asks;
  b public.bank_accounts;
begin
  select * into my_ask from asks where meal = m.id and (person = who or plus = who) limit 1;
  if inside and m.host <> who and m.pay in ('split', 'price') then select * into b from bank_accounts where person = m.host; end if;
  return jsonb_build_object(
    'id', m.id, 'dish', m.dish, 'title', m.title, 'city', m.city, 'area', m.area, 'at', ms(m.at),
    'seats', m.seats, 'pay', m.pay, 'amount', m.amount, 'womenOnly', m.women_only, 'question', m.question, 'lang', m.lang,
    'host', person_json(m.host),
    'people', coalesce((select jsonb_agg(person_json(s.person) order by s.at) from seats s where s.meal = m.id), '[]'),
    'mine', case when m.host = who then 'host' when inside then 'seated' else coalesce(my_ask.state, 'none') end,
    'over', over,
    'where', case when inside then jsonb_build_object('place', m.place, 'address', m.address, 'placeId', m.place_id, 'lat', m.lat, 'lng', m.lng) end,
    'rated', m.place_id is not null,
    'spots', case when around then coalesce((
      select jsonb_agg(jsonb_build_object('person', x.person, 'lat', x.lat, 'lng', x.lng, 'at', ms(x.at)) order by x.at)
      from spots x where x.meal = m.id and x.at > now() - interval '15 minutes' and is_seated(m.id, x.person)
    ), '[]') else '[]' end,
    'sharing', around and exists (select 1 from spots where meal = m.id and person = who),
    'chat', case when inside then coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'from', x.sender, 'text', x.text, 'at', ms(x.at), 'kind', x.kind, 'flag', x.flag) order by x.n) from (
        select * from messages where meal = m.id order by n desc limit chat_last
      ) x
    ), '[]') end,
    'confirmed', case when inside then coalesce((select jsonb_agg(person order by at) from seats where meal = m.id and confirmed_at is not null), '[]') else '[]' end,
    'asks', case when m.host = who and now() < m.at then coalesce((
      select jsonb_agg(jsonb_build_object('person', person_json(a.person), 'answer', a.answer, 'at', ms(a.at), 'state', a.state,
        'plus', case when a.plus is not null then person_json(a.plus) end) order by a.at)
      from asks a where a.meal = m.id and a.state <> 'declined'
    ), '[]') else '[]' end,
    'standby', (select count(*) from asks where meal = m.id and state = 'standby'),
    'toThank', case when inside and over then coalesce((
      select jsonb_agg(s.person order by s.at) from seats s
      where s.meal = m.id and s.person <> who
        and not exists (select 1 from thanks t where t.meal = m.id and t.by = who and t.whom = s.person)
    ), '[]') else '[]' end,
    'friends', coalesce((select jsonb_agg(s.person order by s.at) from seats s where s.meal = m.id and s.person in (select friends_of(who))), '[]'),
    'payTo', case when b.person is not null then jsonb_build_object('bank', b.bank, 'account', b.account, 'holder', b.holder) end,
    'paid', case when inside then coalesce((select jsonb_agg(person order by paid_at) from seats where meal = m.id and paid_at is not null), '[]') else '[]' end,
    'plus', case when my_ask.person = who then my_ask.plus end
  );
end $$;

-- ── Actions ─────────────────────────────────────────────────────────────────

create or replace function public.act_host(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  c text;
  t timestamptz;
  pay text;
  women boolean := coalesce(a->'womenOnly' = 'true'::jsonb, false);
  new_id uuid;
  title text;
  f uuid;
  pid text;
  plat float8;
  plng float8;
  mid record;
begin
  perform throttle(p.id);
  c := one_of(a->'city', choices('city'));
  if not exists (select 1 from open_cities where city = c) then perform nope('not-open'); end if;
  t := to_timestamp(whole(a->'at', 0, 9007199254740991) / 1000.0);
  if t < now() + interval '15 minutes' then perform nope('past'); end if;
  if t > now() + interval '30 days' then perform nope('bad-input'); end if;
  -- A place picked on Google Maps: its id and where it is, which must be in the table's city.
  if not (is_null(a->'placeId') and is_null(a->'lat') and is_null(a->'lng')) then
    if not is_null(a->'placeId') then
      pid := clean(a->'placeId', 1, 300);
      if pid !~ '^[A-Za-z0-9_-]+$' then perform nope('bad-input'); end if;
    end if;
    if not is_number(a->'lat') or not is_number(a->'lng') then perform nope('bad-input'); end if;
    plat := round((a->>'lat')::numeric, 6);
    plng := round((a->>'lng')::numeric, 6);
    select * into mid from city_middle(c);
    if not (plat between 8 and 23.5 and plng between 102 and 110) or metres(mid.lat, mid.lng, plat, plng) > 60000 then perform nope('bad-input'); end if;
  end if;
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if busy(p.id, t) then perform nope('clash'); end if;
  if (select count(*) from meals where host = p.id and at > now()) >= 5 then perform nope('too-many'); end if;
  if women and p.gender <> 'woman' then perform nope('bad-input'); end if;
  pay := one_of(a->'pay', choices('pay'));
  title := tidy_words(clean(a->'title', 3, 60));
  insert into meals (host, city, at, pay, women_only, dish, title, area, place, address, seats, amount, question, lang, place_id, lat, lng)
  values (p.id, c, t, pay, women,
    one_of(a->'dish', choices('dish')),
    title,
    one_of(a->'area', choices(c)),
    clean(a->'place', 2, 60),
    clean(a->'address', 5, 120),
    whole(a->'seats', 2, 8),
    case when pay = 'treat' then 0 else whole(a->'amount', 10000, 5000000) end,
    tidy_words(clean(a->'question', 3, 120)),
    case when a->'lang' is null then 'vi' else one_of(a->'lang', choices('tablelang')) end,
    pid, plat, plng)
  returning meals.id into new_id;
  insert into seats (meal, person, confirmed_at) values (new_id, p.id, now());
  -- Food friends hear first.
  for f in select friends_of(p.id) loop
    continue when women and (select gender from profiles where id = f) <> 'woman';
    perform push(f, p.name || ' vừa mở bàn mới', p.name || ' just opened a table', title, new_id);
  end loop;
  perform ping_everyone();
  return jsonb_build_object('id', new_id);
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
    'question', m.question, 'lang', m.lang,
    -- A week on, the coordinates may already be gone; then the place starts fresh.
    'placeId', case when m.lat is null then null else m.place_id end, 'lat', m.lat, 'lng', m.lng));
end $$;

-- Share where you are with the table, or stop. Only around the meal, and only seated people see it.
create or replace function public.act_spot(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  plat float8;
  plng float8;
begin
  perform throttle(p.id);
  if a->'off' = 'true'::jsonb then
    delete from spots where meal = m.id and person = p.id;
    perform ping(array(select person from seats where meal = m.id));
    return null;
  end if;
  if not sharing_open(m) then perform nope('past'); end if;
  if not is_number(a->'lat') or not is_number(a->'lng') then perform nope('bad-input'); end if;
  plat := round((a->>'lat')::numeric, 5);
  plng := round((a->>'lng')::numeric, 5);
  if abs(plat) > 90 or abs(plng) > 180 then perform nope('bad-input'); end if;
  insert into spots (meal, person, lat, lng, at) values (m.id, p.id, plat, plng, now())
  on conflict (meal, person) do update set lat = excluded.lat, lng = excluded.lng, at = excluded.at;
  perform ping(array(select person from seats where meal = m.id and person <> p.id));
  return null;
end $$;

-- ── Google, through the "places" function ───────────────────────────────────

-- May this person call Google now? Counts the call: 120 a minute like everything else, 200 a day.
create or replace function public.google_ok(who uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles;
  n int;
begin
  select * into p from profiles where id = who;
  if not found then perform nope('sign-in'); end if;
  if p.banned_at is not null then perform nope('banned'); end if;
  perform throttle(who);
  insert into google_usage (person, day, count) values (who, (now() at time zone 'Asia/Ho_Chi_Minh')::date, 1)
  on conflict (person, day) do update set count = google_usage.count + 1 returning count into n;
  if n > 200 then perform nope('too-fast'); end if;
end $$;

-- A table's Google place, for someone who may see the table. Whether they're at it decides what they get.
create or replace function public.place_of(who uuid, meal text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare m public.meals;
begin
  perform google_ok(who);
  m := find_meal(who, to_jsonb(meal));
  if m.place_id is null then return null; end if;
  return jsonb_build_object('placeId', m.place_id, 'inside', is_seated(m.id, who));
end $$;

-- ── Housekeeping ────────────────────────────────────────────────────────────

-- Coordinates go with the address, a week after the meal; shared spots go when it ends.
create or replace function public.tidy() returns void language sql security definer set search_path = public, pg_temp as $$
  delete from messages x using meals m where m.id = x.meal and m.at < now() - interval '2 hours' - interval '7 days';
  delete from asks x using meals m where m.id = x.meal and m.at < now() - interval '2 hours' - interval '7 days';
  update meals set address = '' where address <> '' and at < now() - interval '2 hours' - interval '7 days';
  update meals set lat = null, lng = null where lat is not null and at < now() - interval '2 hours' - interval '7 days';
  delete from spots x using meals m where m.id = x.meal and m.at < now() - interval '2 hours';
  delete from stories s using meals m where m.id = s.meal and m.at < now() - interval '9 days';
  delete from usage where minute < now() - interval '10 minutes';
  delete from google_usage where day < (now() at time zone 'Asia/Ho_Chi_Minh')::date - 2;
$$;

-- ── Who may call what ───────────────────────────────────────────────────────

revoke all on function public.act_spot(jsonb) from public, anon;
grant execute on function public.act_spot(jsonb) to authenticated;
revoke all on function public.google_ok(uuid), public.place_of(uuid, text) from public, anon, authenticated;
grant execute on function public.google_ok(uuid), public.place_of(uuid, text) to service_role;
revoke all on function public.metres(float8, float8, float8, float8), public.city_middle(text), public.is_number(jsonb), public.is_null(jsonb),
  public.sharing_open(public.meals) from public, anon, authenticated;
