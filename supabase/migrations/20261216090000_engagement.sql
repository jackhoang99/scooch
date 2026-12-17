-- Richer profiles, languages, reminders and "chốt kèo", fair no-shows with
-- warnings, pauses and bans, the waitlist, the chat filter, one city at a time,
-- and meal stories. Same rules as shared/core.ts.

-- ── New choices ─────────────────────────────────────────────────────────────

create or replace function public.choices(kind text) returns text[] language sql immutable as $$
  select case kind
    when 'dish' then array['pho','comtam','bundau','lau','nuong','oc','haisan','banhxeo','banhmi','xien','chay','caphe','trasua','che']
    when 'mascot' then array['cat','frog','fox','panda','bear','tiger','rabbit','koala','chick','pig','monkey','dog']
    when 'color' then array['red','blue','green','yellow','pink']
    when 'diet' then array['vegetarian','no-beef','no-seafood','no-spice','halal']
    when 'sticker' then array['joy','clock','yum','ear','fire','heart']
    when 'pay' then array['each','split','price','treat']
    when 'gender' then array['woman','man','other']
    when 'language' then array['vi','en','ko','ja','zh','fr','de','es','th']
    when 'tablelang' then array['vi','en','both']
    when 'reaction' then array['yum','fire','lol','love','clap']
    when 'city' then array['Sài Gòn','Hà Nội','Đà Nẵng']
    when 'Sài Gòn' then array['Bến Thành','Tân Định','Thảo Điền','Bình Thạnh','Phú Nhuận','Chợ Lớn','Gò Vấp','Phú Mỹ Hưng','Thủ Đức']
    when 'Hà Nội' then array['Hoàn Kiếm','Ba Đình','Tây Hồ','Đống Đa','Cầu Giấy','Hai Bà Trưng','Thanh Xuân','Mỹ Đình']
    when 'Đà Nẵng' then array['Hải Châu','An Thượng','Mỹ An','Sơn Trà','Thanh Khê']
  end
$$;

-- ── Columns and tables ──────────────────────────────────────────────────────

alter table public.profiles
  add column languages text[] not null default '{vi}',
  add column prompts jsonb not null default '[]',
  add column work text not null default '',
  add column agreed_at timestamptz,
  add column warned_at timestamptz,
  add column paused_until timestamptz,
  add column cancels int not null default 0;

alter table public.meals
  add column lang text not null default 'vi' check (lang = any (public.choices('tablelang'))),
  add column reminded_day boolean not null default false,
  add column reminded_soon boolean not null default false;
create index on public.meals (at) where not reminded_soon;

alter table public.seats add column confirmed_at timestamptz;

alter table public.asks drop constraint asks_state_check;
alter table public.asks add constraint asks_state_check check (state in ('waiting', 'declined', 'standby'));

alter table public.messages drop constraint messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text', 'card', 'late'));
alter table public.messages add column flag text check (flag in ('contact'));

alter table public.reports add column story uuid;

-- Cities taking tables. Open the next one with one insert, no app update.
create table public.open_cities (city text primary key check (city = any (public.choices('city'))));
insert into public.open_cities values ('Sài Gòn');

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  meal uuid not null references public.meals on delete cascade,
  author uuid not null references public.profiles on delete cascade,
  photo text not null,
  caption text not null default '',
  at timestamptz not null default now(),
  unique (meal, author)
);
create index on public.stories (at desc);

create table public.story_reactions (
  story uuid not null references public.stories on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  reaction text not null check (reaction = any (public.choices('reaction'))),
  primary key (story, person)
);
-- Anyone who was at the meal can take a story down.
create table public.story_hides (
  story uuid not null references public.stories on delete cascade,
  person uuid not null,
  primary key (story, person)
);
create table public.story_reports (
  story uuid not null references public.stories on delete cascade,
  person uuid not null,
  primary key (story, person)
);

do $$
declare t text;
begin
  foreach t in array array['open_cities','stories','story_reactions','story_hides','story_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ── The chat filter. The same lists are in shared/core.ts. ──────────────────

-- Stars over rude words.
create or replace function public.tidy_words(s text) returns text language plpgsql immutable as $$
declare w text;
begin
  foreach w in array array['motherfucker','fucking','fuck','cunt','bitch','đmm','dmm','đm','vcl','vkl','đụ','địt','lồn','cặc','buồi','đĩ'] loop
    s := regexp_replace(s, '(^|[^[:alpha:]])(' || w || ')(?=$|[^[:alpha:]])', '\1' || repeat('*', char_length(w)), 'gi');
  end loop;
  return s;
end $$;

-- Phone numbers, bank accounts, links and "add me on Zalo": how scams leave the app.
create or replace function public.looks_like_contact(s text) returns boolean language sql immutable as $$
  select s ~* '(\+?84|0)[\s.-]?\d([\s.-]?\d){7,9}|\d{9,16}|https?://|www\.|\.(com|vn|net|me)\M|\m(zalo|telegram|tele|whatsapp|wechat|stk|momo)\M|số tài khoản|chuyển khoản|\mbank\M'
$$;

-- ── Records, standing and sanctions ─────────────────────────────────────────

-- Someone missed a meal when enough of the table says so: two people, or the
-- only other person at a table for two, and never fewer than half the others.
create or replace function public.person_json(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with done as (
    select s.meal,
      (select count(*) from seats x where x.meal = s.meal) as n,
      (select count(*) from thanks t where t.meal = s.meal and t.whom = p and t.sticker = 'absent') as missed
    from seats s join meals m on m.id = s.meal
    where s.person = p and now() >= m.at + interval '2 hours'
  ), counted as (
    select *, (missed >= least(2, n - 1) and missed * 2 >= n - 1) as no_show from done where n >= 2
  )
  select
    case when pr.id is null then
      jsonb_build_object('id', coalesce(p::text, ''), 'name', '…', 'mascot', 'koala', 'color', 'blue', 'birthYear', 2000,
        'foods', '[]'::jsonb, 'diets', '[]'::jsonb, 'talk', 2, 'languages', '[]'::jsonb, 'prompts', '[]'::jsonb, 'work', '', 'lateCancels', 0)
    else
      jsonb_build_object('id', pr.id, 'name', pr.name, 'mascot', pr.mascot, 'color', pr.color, 'birthYear', pr.birth_year,
        'foods', to_jsonb(pr.foods), 'diets', to_jsonb(pr.diets), 'talk', pr.talk,
        'languages', to_jsonb(pr.languages), 'prompts', pr.prompts, 'work', pr.work, 'lateCancels', pr.cancels)
    end || jsonb_build_object(
      'meals', (select count(*) from counted where not no_show),
      'absent', (select count(*) from counted where no_show),
      'stickers', coalesce((
        select jsonb_object_agg(sticker, c) from (
          select t.sticker, count(*) as c from thanks t join counted on counted.meal = t.meal
          where t.whom = p and t.sticker <> 'absent' group by t.sticker
        ) x
      ), '{}'::jsonb)
    )
  from (select 1) as one left join profiles pr on pr.id = p
$$;

-- Signed in and allowed to ask for seats and host: not on a no-show pause.
create or replace function public.active() returns public.profiles language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  if p.paused_until > now() then perform nope('paused'); end if;
  return p;
end $$;

-- A stool came free: the first person on the waitlist who can still make it gets it.
create or replace function public.refill(m uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  x public.meals;
  a record;
begin
  select * into x from meals where id = m;
  if not found or x.at <= now() then return; end if;
  for a in select * from asks where meal = m and state = 'standby' order by at loop
    exit when (select count(*) from seats where meal = m) >= x.seats;
    continue when busy(a.person, x.at) or exists (select 1 from seats s where s.meal = m and apart(s.person, a.person));
    delete from asks where meal = m and person = a.person;
    insert into seats (meal, person) values (m, a.person);
    perform ping(everyone_at(m));
    perform push(a.person, 'Có ghế rồi! Bạn vào bàn', 'A stool came free. You’re in!', x.title, m);
  end loop;
end $$;

-- Close an account: off every future table, and their phone can't come back.
create or replace function public.close_account(who uuid, why text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  them uuid[];
  left_meals uuid[];
  m uuid;
  phone text := (select u.phone from auth.users u where u.id = who);
begin
  if exists (select 1 from profiles where id = who and banned_at is not null) then return; end if;
  them := array(select distinct unnest(everyone_at(s.meal)) from seats s join meals x on x.id = s.meal where s.person = who and x.at > now());
  left_meals := array(select s.meal from seats s join meals x on x.id = s.meal where s.person = who and x.at > now() and x.host is distinct from who);
  update profiles set banned_at = now() where id = who;
  delete from meals where host = who and at > now();
  delete from seats s using meals x where x.id = s.meal and s.person = who and x.at > now();
  delete from asks s using meals x where x.id = s.meal and s.person = who and x.at > now();
  delete from push_tokens where person = who;
  if phone is not null then insert into banned_phones (phone) values (phone) on conflict do nothing; end if;
  foreach m in array left_meals loop perform refill(m); end loop;
  perform ping(them || who);
  perform ping_everyone();
end $$;

-- After a no-show counts: a warning, then two weeks off, then the account closes.
create or replace function public.judge(who uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r jsonb := person_json(who);
  absent int := (r->>'absent')::int;
  total int := absent + (r->>'meals')::int;
begin
  if absent = 0 then return; end if;
  update profiles set warned_at = coalesce(warned_at, now()) where id = who;
  if total >= 6 and absent::numeric / total > 0.34 then
    insert into reports (by, about, about_name, about_phone, why, resolved_at, banned)
    values (null, who, (select name from profiles where id = who), (select phone from auth.users where id = who), 'flake rate', now(), true);
    perform close_account(who, 'flake rate');
  elsif total >= 5 and absent::numeric / total > 0.2 then
    update profiles set paused_until = now() + interval '14 days' where id = who;
    perform push(who, 'Tạm nghỉ 2 tuần vì bùng kèo', 'Two weeks off for missed meals', 'Bạn vẫn xem được bàn, nhưng chưa xin ghế hay mở bàn được.', null);
  else
    perform push(who, 'Cả bàn nói bạn không tới', 'Your table says you didn’t come', 'Lần sau không đi được thì nhường ghế sớm nhé.', null);
  end if;
end $$;

-- ── Tables as people see them ───────────────────────────────────────────────

create or replace function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  inside boolean := is_seated(m.id, who);
  over boolean := now() >= m.at + interval '2 hours';
  my_ask text;
begin
  select state into my_ask from asks where meal = m.id and person = who;
  return jsonb_build_object(
    'id', m.id, 'dish', m.dish, 'title', m.title, 'city', m.city, 'area', m.area, 'at', ms(m.at),
    'seats', m.seats, 'pay', m.pay, 'amount', m.amount, 'womenOnly', m.women_only, 'question', m.question, 'lang', m.lang,
    'host', person_json(m.host),
    'people', coalesce((select jsonb_agg(person_json(s.person) order by s.at) from seats s where s.meal = m.id), '[]'),
    'mine', case when m.host = who then 'host' when inside then 'seated' else coalesce(my_ask, 'none') end,
    'over', over,
    'where', case when inside then jsonb_build_object('place', m.place, 'address', m.address) end,
    'chat', case when inside then coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'from', x.sender, 'text', x.text, 'at', ms(x.at), 'kind', x.kind, 'flag', x.flag) order by x.n) from (
        select * from messages where meal = m.id order by n desc limit chat_last
      ) x
    ), '[]') end,
    'confirmed', case when inside then coalesce((select jsonb_agg(person order by at) from seats where meal = m.id and confirmed_at is not null), '[]') else '[]' end,
    'asks', case when m.host = who and now() < m.at then coalesce((
      select jsonb_agg(jsonb_build_object('person', person_json(a.person), 'answer', a.answer, 'at', ms(a.at), 'state', a.state) order by a.at)
      from asks a where a.meal = m.id and a.state <> 'declined'
    ), '[]') else '[]' end,
    'standby', (select count(*) from asks where meal = m.id and state = 'standby'),
    'toThank', case when inside and over then coalesce((
      select jsonb_agg(s.person order by s.at) from seats s
      where s.meal = m.id and s.person <> who
        and not exists (select 1 from thanks t where t.meal = m.id and t.by = who and t.whom = s.person)
    ), '[]') else '[]' end
  );
end $$;

-- ── Actions, changed ────────────────────────────────────────────────────────

create or replace function public.act_me(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  return jsonb_build_object(
    'id', p.id, 'name', p.name, 'mascot', p.mascot, 'color', p.color, 'birthYear', p.birth_year, 'gender', p.gender,
    'city', p.city, 'foods', to_jsonb(p.foods), 'diets', to_jsonb(p.diets), 'talk', p.talk,
    'blocked', coalesce((select jsonb_agg(whom) from blocks where by = p.id), '[]'),
    'cancels', p.cancels,
    'admin', exists (select 1 from admins where person = p.id),
    'standing', case when p.paused_until > now() then 'paused' when p.warned_at is not null then 'warned' else 'ok' end,
    'pausedUntil', case when p.paused_until > now() then ms(p.paused_until) end
  ) || person_json(p.id) || jsonb_build_object(
    'blockedPeople', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.whom, 'name', x.name) order by b.at)
      from blocks b join profiles x on x.id = b.whom where b.by = p.id
    ), '[]')
  );
end $$;

create or replace function public.act_save(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  old public.profiles;
  year int := extract(year from now() at time zone 'Asia/Ho_Chi_Minh');
  born int;
  g text;
  c text;
  langs text[];
  prompts jsonb := '[]';
  x jsonb;
  w text := '';
begin
  if me is null then perform nope('sign-in'); end if;
  if exists (select 1 from banned_phones b join auth.users u on u.phone = b.phone where u.id = me) then perform nope('banned'); end if;
  select * into old from profiles where id = me;
  if old.banned_at is not null then perform nope('banned'); end if;
  perform throttle(me);
  born := whole(a->'birthYear', 1930, year);
  -- Only the year is asked, so wait until the birthday has surely passed.
  if year - born < 19 then perform nope('too-young'); end if;
  if jsonb_typeof(a->'prompts') is distinct from 'array' or jsonb_array_length(a->'prompts') > 3 then perform nope('bad-input'); end if;
  for x in select * from jsonb_array_elements(a->'prompts') loop
    prompts := prompts || jsonb_build_object('q', whole(x->'q', 0, 11), 'a', tidy_words(clean(x->'a', 1, 120)));
  end loop;
  if (select count(distinct e->>'q') from jsonb_array_elements(prompts) e) <> jsonb_array_length(prompts) then perform nope('bad-input'); end if;
  langs := some_of(a->'languages', choices('language'));
  if cardinality(langs) = 0 then perform nope('bad-input'); end if;
  if a->'work' is not null and a->>'work' <> '' then w := tidy_words(clean(a->'work', 0, 40)); end if;
  g := one_of(a->'gender', choices('gender'));
  -- Women-only tables rely on this answer, so it can't be switched later.
  if old.id is not null and old.gender <> g then perform nope('bad-input'); end if;
  if old.id is null and a->'agreed' is distinct from 'true'::jsonb then perform nope('agree-first'); end if;
  c := one_of(a->'city', choices('city'));
  if jsonb_typeof(a->'talk') is distinct from 'number' or not (a->>'talk') in ('1', '2', '3') then perform nope('bad-input'); end if;
  insert into profiles (id, name, mascot, color, birth_year, gender, city, foods, diets, talk, languages, prompts, work, agreed_at)
  values (me, clean(a->'name', 1, 20), one_of(a->'mascot', choices('mascot')), one_of(a->'color', choices('color')),
    born, g, c, some_of(a->'foods', choices('dish')), some_of(a->'diets', choices('diet')), (a->>'talk')::int, langs, prompts, w, now())
  on conflict (id) do update set
    name = excluded.name, mascot = excluded.mascot, color = excluded.color, birth_year = excluded.birth_year,
    city = excluded.city, foods = excluded.foods, diets = excluded.diets, talk = excluded.talk,
    languages = excluded.languages, prompts = excluded.prompts, work = excluded.work, updated_at = now();
  perform ping(array(select distinct s2.person from seats s1 join seats s2 on s2.meal = s1.meal where s1.person = me and s2.person <> me));
  return null;
end $$;

create or replace function public.act_tables(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  c text := one_of(a->'city', choices('city'));
  open boolean := exists (select 1 from open_cities where city = c);
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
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
        or (m.at > now() and exists (select 1 from asks x where x.meal = m.id and x.person = p.id and x.state <> 'declined') and can_see(p.id, m))
    ), '[]'),
    'tonight', (
      select jsonb_build_object('tables', count(*), 'people', coalesce(sum((select count(*) from seats s where s.meal = m.id)), 0))
      from meals m where m.city = c and (m.at at time zone 'Asia/Ho_Chi_Minh')::date = today and m.at + interval '2 hours' > now() and can_see(p.id, m)
    ),
    'cityOpen', open,
    'waiting', case when open then 0 else (select count(*) from profiles where city = c and banned_at is null) end
  );
end $$;

create or replace function public.act_host(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  c text;
  t timestamptz;
  pay text;
  women boolean := coalesce(a->'womenOnly' = 'true'::jsonb, false);
  new_id uuid;
begin
  perform throttle(p.id);
  c := one_of(a->'city', choices('city'));
  if not exists (select 1 from open_cities where city = c) then perform nope('not-open'); end if;
  t := to_timestamp(whole(a->'at', 0, 9007199254740991) / 1000.0);
  if t < now() + interval '15 minutes' then perform nope('past'); end if;
  if t > now() + interval '30 days' then perform nope('bad-input'); end if;
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if busy(p.id, t) then perform nope('clash'); end if;
  if (select count(*) from meals where host = p.id and at > now()) >= 5 then perform nope('too-many'); end if;
  if women and p.gender <> 'woman' then perform nope('bad-input'); end if;
  pay := one_of(a->'pay', choices('pay'));
  insert into meals (host, city, at, pay, women_only, dish, title, area, place, address, seats, amount, question, lang)
  values (p.id, c, t, pay, women,
    one_of(a->'dish', choices('dish')),
    tidy_words(clean(a->'title', 3, 60)),
    one_of(a->'area', choices(c)),
    clean(a->'place', 2, 60),
    clean(a->'address', 5, 120),
    whole(a->'seats', 2, 8),
    case when pay = 'treat' then 0 else whole(a->'amount', 10000, 5000000) end,
    tidy_words(clean(a->'question', 3, 120)),
    case when a->'lang' is null then 'vi' else one_of(a->'lang', choices('tablelang')) end)
  returning meals.id into new_id;
  insert into seats (meal, person, confirmed_at) values (new_id, p.id, now());
  perform ping_everyone();
  return jsonb_build_object('id', new_id);
end $$;

-- Ask for a stool. When the table is full, the host can still put you on the waitlist.
create or replace function public.act_ask(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals;
  answer text;
begin
  perform throttle(p.id);
  m := find_meal(p.id, a->'id', true);
  answer := tidy_words(clean(a->'answer', 1, 200));
  if now() >= m.at then perform nope('past'); end if;
  if is_seated(m.id, p.id) or exists (select 1 from asks where meal = m.id and person = p.id) then perform nope('bad-input'); end if;
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if busy(p.id, m.at) then perform nope('clash'); end if;
  insert into asks (meal, person, answer) values (m.id, p.id, answer);
  perform ping(array[m.host]);
  perform push(m.host, p.name || ' xin một ghế ở bàn của bạn', p.name || ' asked for a seat at your table', m.title, m.id);
  return null;
end $$;

create or replace function public.act_decide(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  guest uuid := uuid_or_null(a->'person');
begin
  perform throttle(p.id);
  m := at_meal(p.id, a->'id', true);
  if m.host <> p.id then perform nope('not-yours'); end if;
  if now() >= m.at then perform nope('past'); end if;
  if not exists (select 1 from asks where meal = m.id and person = guest and state <> 'declined') then perform nope('gone'); end if;
  if a->'yes' is distinct from 'true'::jsonb then
    update asks set state = 'declined' where meal = m.id and person = guest;
    perform ping(array[guest]);
    return null;
  end if;
  perform pg_advisory_xact_lock(hashtext(guest::text));
  if busy(guest, m.at) then perform nope('clash'); end if;
  if exists (select 1 from seats s where s.meal = m.id and apart(s.person, guest)) then perform nope('gone'); end if;
  -- No stool free: they wait in line and get the next one.
  if (select count(*) from seats where meal = m.id) >= m.seats then
    update asks set state = 'standby' where meal = m.id and person = guest;
    perform ping(array[guest]);
    perform push(guest, 'Bạn đang trong hàng chờ', 'You’re on the waitlist', m.title, m.id);
    return null;
  end if;
  delete from asks where meal = m.id and person = guest;
  insert into seats (meal, person) values (m.id, guest);
  perform ping(everyone_at(m.id));
  perform ping_everyone();
  perform push(guest, 'Bạn được vào bàn rồi!', 'You’re in!', m.title, m.id);
  return null;
end $$;

create or replace function public.act_leave(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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
  elsif is_seated(m.id, p.id) then
    -- Giving up a seat close to the meal shows on your profile.
    if m.at - now() < interval '3 hours' then update profiles set cancels = cancels + 1 where id = p.id; end if;
    perform take_off(m.id, p.id);
    perform refill(m.id);
  elsif exists (select 1 from asks where meal = m.id and person = p.id and state <> 'declined') then
    perform take_off(m.id, p.id);
  end if;
  perform ping(them);
  perform ping_everyone();
  return null;
end $$;

-- "Chốt kèo": still coming.
create or replace function public.act_confirm(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
begin
  if now() >= m.at then perform nope('past'); end if;
  update seats set confirmed_at = coalesce(confirmed_at, now()) where meal = m.id and person = p.id;
  perform ping(everyone_at(m.id));
  return null;
end $$;

-- Running late tells the whole table, from half an hour before to half an hour after.
create or replace function public.act_late(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  minutes int := whole(a->'minutes', 5, 60);
  u uuid;
begin
  if now() < m.at - interval '30 minutes' or now() > m.at + interval '30 minutes' then perform nope('past'); end if;
  perform throttle(p.id);
  insert into messages (meal, sender, text, kind) values (m.id, p.id, minutes::text, 'late');
  perform ping(everyone_at(m.id));
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    perform push(u, p.name || ' tới trễ ' || minutes || ' phút', p.name || ' is ' || minutes || ' minutes late', m.title, m.id);
  end loop;
  return null;
end $$;

create or replace function public.act_say(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  raw text := clean(a->'text', 1, 500);
  k text := case when a->'kind' = '"card"'::jsonb then 'card' else 'text' end;
  body text := case when k = 'card' then raw else tidy_words(raw) end;
  -- Contact details before people have met are how scams start. After, swapping Zalo is the point.
  f text := case when k = 'text' and now() < m.at and looks_like_contact(raw) then 'contact' end;
  u uuid;
begin
  if (select count(*) from messages where meal = m.id and sender = p.id and at > now() - interval '10 seconds') >= 6 then perform nope('too-fast'); end if;
  perform throttle(p.id);
  insert into messages (meal, sender, text, kind, flag) values (m.id, p.id, body, k, f);
  delete from messages where meal = m.id and n <= (select n from messages where meal = m.id order by n desc offset 300 limit 1);
  perform ping(everyone_at(m.id));
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    perform push(u, p.name || ' · ' || m.title, p.name || ' · ' || m.title, body, m.id);
  end loop;
  return null;
end $$;

create or replace function public.act_thank(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  them uuid := uuid_or_null(a->'person');
  sticker text;
begin
  perform throttle(p.id);
  if now() < m.at + interval '2 hours' or them = p.id or not is_seated(m.id, them) then perform nope('bad-input'); end if;
  if exists (select 1 from thanks where meal = m.id and by = p.id and thanks.whom = them) then perform nope('bad-input'); end if;
  sticker := one_of(a->'sticker', choices('sticker') || array['absent']);
  insert into thanks (meal, by, whom, sticker) values (m.id, p.id, them, sticker);
  if sticker = 'absent' then perform judge(them); end if;
  perform ping(array[them]);
  return null;
end $$;

create or replace function public.act_report(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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
    perform refill(x.id);
  end loop;
  perform ping(array[p.id, them]);
  perform ping_everyone();
  return null;
end $$;

create or replace function public.act_forget(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  them uuid[];
  left_meals uuid[];
  m uuid;
begin
  if me is null or not exists (select 1 from profiles where id = me) then perform nope('sign-in'); end if;
  them := array(select distinct unnest(everyone_at(s.meal)) from seats s join meals x on x.id = s.meal where s.person = me and x.at > now());
  left_meals := array(select s.meal from seats s join meals x on x.id = s.meal where s.person = me and x.at > now() and x.host is distinct from me);
  delete from meals where host = me and at > now();
  delete from seats s using meals x where x.id = s.meal and s.person = me and x.at > now();
  -- Profile, messages, stories, thanks given, blocks and phones all go with the login.
  delete from auth.users where id = me;
  foreach m in array left_meals loop perform refill(m); end loop;
  perform ping(them);
  perform ping_everyone();
  return null;
end $$;

create or replace function public.act_resolve(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in_admin();
  r public.reports;
  ban boolean := a->'ban' = 'true'::jsonb;
begin
  select * into r from reports where id = uuid_or_null(a->'id');
  if not found then perform nope('gone'); end if;
  if ban and r.about is not null then
    perform close_account(r.about, 'moderator');
    if r.about_phone is not null then insert into banned_phones (phone) values (r.about_phone) on conflict do nothing; end if;
  end if;
  -- A story report also takes the story down.
  if ban and r.story is not null then insert into story_hides (story, person) values (r.story, p.id) on conflict do nothing; end if;
  update reports set resolved_at = now(), resolved_by = p.id, banned = ban or banned
  where id = r.id or (ban and about = r.about and resolved_at is null);
  return null;
end $$;

-- ── Stories ─────────────────────────────────────────────────────────────────

create or replace function public.story_visible(s public.stories, who uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from meals m where m.id = s.meal
      and now() <= m.at + interval '7 days'
      and (not m.women_only or (select gender from profiles where id = who) = 'woman' or is_seated(m.id, who))
  )
  and not exists (select 1 from story_hides where story = s.id)
  and (select count(*) from story_reports where story = s.id) < 3
  and not exists (select 1 from story_reports where story = s.id and person = who)
  and not apart(who, s.author)
  and not exists (select 1 from profiles where id = s.author and banned_at is not null)
$$;

-- Photos are private files; you may load one only if you may see its story.
create or replace function public.can_see_photo(path text) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select split_part(path, '/', 1) = auth.uid()::text
    or exists (select 1 from stories s where s.photo = path and story_visible(s, auth.uid()))
$$;

create or replace function public.story_json(who uuid, s public.stories) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'id', s.id, 'photo', s.photo, 'caption', s.caption, 'at', ms(s.at),
    'author', person_json(s.author),
    'table', jsonb_build_object('id', m.id, 'title', m.title, 'dish', m.dish, 'area', m.area),
    'reactions', coalesce((select jsonb_object_agg(reaction, c) from (select reaction, count(*) c from story_reactions where story = s.id group by reaction) x), '{}'),
    'mine', (select reaction from story_reactions where story = s.id and person = who),
    'canHide', s.author = who or is_seated(m.id, who),
    'next', (
      select jsonb_build_object('id', n.id, 'title', n.title, 'at', ms(n.at)) from meals n
      where n.host = m.host and n.at > now() and (select count(*) from seats x where x.meal = n.id) < n.seats
        and not is_seated(n.id, who) and can_see(who, n)
      order by n.at limit 1
    )
  ) from meals m where m.id = s.meal
$$;

create or replace function public.find_story(who uuid, ref jsonb) returns public.stories language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.stories;
begin
  select * into s from stories where id = uuid_or_null(ref);
  if not found or not story_visible(s, who) then perform nope('gone'); end if;
  return s;
end $$;

create or replace function public.act_stories(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  c text := one_of(a->'city', choices('city'));
begin
  return coalesce((
    select jsonb_agg(story_json(p.id, s) order by s.at desc) from (
      select s.* from stories s join meals m on m.id = s.meal
      where m.city = c and s.at > now() - interval '9 days' and story_visible(s, p.id)
      order by s.at desc limit 60
    ) s
  ), '[]');
end $$;

-- One photo per person per meal, from the start of the meal until a day after it.
create or replace function public.act_post(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := at_meal(p.id, a->'id');
  photo text := clean(a->'photo', 1, 400);
  caption text := '';
  new_id uuid;
  u uuid;
begin
  perform throttle(p.id);
  if now() < m.at or now() > m.at + interval '26 hours' then perform nope('past'); end if;
  if split_part(photo, '/', 1) <> p.id::text then perform nope('bad-input'); end if;
  if exists (select 1 from stories where meal = m.id and author = p.id) then perform nope('bad-input'); end if;
  if a->'caption' is not null and a->>'caption' <> '' then caption := tidy_words(clean(a->'caption', 0, 200)); end if;
  insert into stories (meal, author, photo, caption) values (m.id, p.id, photo, caption) returning id into new_id;
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    perform push(u, p.name || ' vừa đăng ảnh bữa ăn', p.name || ' posted your meal', m.title, m.id);
  end loop;
  return jsonb_build_object('id', new_id);
end $$;

create or replace function public.act_react(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
  is_first boolean := not exists (select 1 from story_reactions where story = s.id);
begin
  perform throttle(p.id);
  if a->'reaction' is null or a->'reaction' = 'null'::jsonb then
    delete from story_reactions where story = s.id and person = p.id;
    return null;
  end if;
  insert into story_reactions (story, person, reaction) values (s.id, p.id, one_of(a->'reaction', choices('reaction')))
  on conflict (story, person) do update set reaction = excluded.reaction;
  -- The first reaction is worth a nudge; the rest wait for the next visit.
  if is_first and s.author <> p.id then
    perform push(s.author, p.name || ' thích ảnh bữa ăn của bạn', p.name || ' liked your meal photo', '', null);
  end if;
  return null;
end $$;

-- Anyone who was at the meal can take a story down: it may be their face.
create or replace function public.act_unpost(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
begin
  if s.author <> p.id and not is_seated(s.meal, p.id) then perform nope('not-yours'); end if;
  insert into story_hides (story, person) values (s.id, p.id) on conflict do nothing;
  return null;
end $$;

-- Hidden for you at once, and for everyone after three reports.
create or replace function public.act_report_story(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
  m public.meals;
begin
  if s.author = p.id then perform nope('bad-input'); end if;
  select * into m from meals where id = s.meal;
  insert into story_reports (story, person) values (s.id, p.id) on conflict do nothing;
  insert into reports (by, about, about_name, about_phone, meal, meal_title, why, story)
  values (p.id, s.author, (select name from profiles where id = s.author), (select phone from auth.users where id = s.author), m.id, m.title, clean(a->'why', 1, 500), s.id);
  return null;
end $$;

-- ── Reminders ───────────────────────────────────────────────────────────────

-- The day before, and two hours before: "Chốt kèo?" Run every five minutes.
create or replace function public.remind() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  m public.meals;
  u uuid;
begin
  for m in select * from meals where not reminded_day and at <= now() + interval '24 hours' and at > now() + interval '2 hours' loop
    update meals set reminded_day = true where id = m.id;
    foreach u in array array(select person from seats where meal = m.id and confirmed_at is null) loop
      perform push(u, 'Mai ăn nha! Chốt kèo không?', 'Tomorrow’s meal: still coming?', m.title, m.id);
    end loop;
  end loop;
  for m in select * from meals where not reminded_soon and at <= now() + interval '2 hours' and at > now() loop
    update meals set reminded_soon = true, reminded_day = true where id = m.id;
    foreach u in array array(select person from seats where meal = m.id) loop
      perform push(u, '2 tiếng nữa là ăn rồi', 'Two hours to go', m.title || ' · ' || m.place, m.id);
    end loop;
  end loop;
end $$;
select cron.schedule('scooch-remind', '*/5 * * * *', 'select public.remind()');

-- Stories go a little after they stop showing. (Their photo files stay until a cleanup job removes them.)
create or replace function public.tidy() returns void language sql security definer set search_path = public, pg_temp as $$
  delete from messages x using meals m where m.id = x.meal and m.at < now() - interval '2 hours' - interval '7 days';
  delete from asks x using meals m where m.id = x.meal and m.at < now() - interval '2 hours' - interval '7 days';
  update meals set address = '' where address <> '' and at < now() - interval '2 hours' - interval '7 days';
  delete from stories s using meals m where m.id = s.meal and m.at < now() - interval '9 days';
  delete from usage where minute < now() - interval '10 minutes';
$$;

-- ── Photos ──────────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stories', 'stories', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);
create policy "Upload your own meal photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'stories' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "See meal photos you may see" on storage.objects for select to authenticated
  using (bucket_id = 'stories' and public.can_see_photo(name));
create policy "Delete your own meal photos" on storage.objects for delete to authenticated
  using (bucket_id = 'stories' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ── Who may call what ───────────────────────────────────────────────────────

revoke execute on all functions in schema public from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['me','save','tables','table','host','ask','decide','leave','confirm','late','say','thank','report','unblock','forget','push','reports','resolve','stories','post','react','unpost','report_story'] loop
    execute format('grant execute on function public.act_%s(jsonb) to authenticated', f);
  end loop;
end $$;
grant execute on function public.can_see_photo(text) to authenticated;
