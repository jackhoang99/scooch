-- Food friends (both said "eat again"), bringing one along, VietQR pay-back,
-- repeating a table, host call-offs counting as late cancels, and the food
-- passport. Same rules as shared/core.ts.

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
    when 'bank' then array['VCB','TCB','MB','ACB','VPB','BIDV','CTG','TPB','VBA','STB','VIB','HDB','SHB','MSB','OCB']
    when 'city' then array['Sài Gòn','Hà Nội','Đà Nẵng']
    when 'Sài Gòn' then array['Bến Thành','Tân Định','Thảo Điền','Bình Thạnh','Phú Nhuận','Chợ Lớn','Gò Vấp','Phú Mỹ Hưng','Thủ Đức']
    when 'Hà Nội' then array['Hoàn Kiếm','Ba Đình','Tây Hồ','Đống Đa','Cầu Giấy','Hai Bà Trưng','Thanh Xuân','Mỹ Đình']
    when 'Đà Nẵng' then array['Hải Châu','An Thượng','Mỹ An','Sơn Trà','Thanh Khê']
  end
$$;

-- ── Columns and tables ──────────────────────────────────────────────────────

-- "I'd eat with them again." Two rows facing each other make food friends.
create table public.again (
  by uuid not null references public.profiles on delete cascade,
  whom uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now(),
  primary key (by, whom)
);
create index on public.again (whom);
alter table public.again enable row level security;

-- Your own account for VietQR. Shown only to guests at your tables.
create table public.bank_accounts (
  person uuid primary key references public.profiles on delete cascade,
  bank text not null,
  account text not null,
  holder text not null
);
alter table public.bank_accounts enable row level security;

alter table public.asks add column plus uuid references public.profiles on delete set null;
alter table public.seats add column paid_at timestamptz;

revoke all on public.again, public.bank_accounts from anon, authenticated;

-- ── Helpers ─────────────────────────────────────────────────────────────────

create or replace function public.friends_of(who uuid) returns setof uuid language sql stable security definer set search_path = public, pg_temp as $$
  select a.whom from again a
  where a.by = who and exists (select 1 from again b where b.by = a.whom and b.whom = who) and not apart(who, a.whom)
$$;

create or replace function public.are_friends(x uuid, y uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from again a join again b on b.by = a.whom and b.whom = a.by where a.by = x and a.whom = y) and not apart(x, y)
$$;

-- Meals that happened, and the person wasn't marked absent by the table.
create or replace function public.eaten(who uuid) returns setof public.meals language sql stable security definer set search_path = public, pg_temp as $$
  select m.* from meals m join seats s on s.meal = m.id and s.person = who
  where now() >= m.at + interval '2 hours'
    and (select count(*) from seats x where x.meal = m.id) >= 2
    and not (
      with n as (select count(*) - 1 as others from seats x where x.meal = m.id),
           k as (select count(*) as marks from thanks t where t.meal = m.id and t.whom = who and t.sticker = 'absent')
      select marks >= least(2, others) and marks * 2 >= others from n, k
    )
$$;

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
    'top', (select jsonb_build_object('id', person, 'name', name, 'meals', n) from top)
  )
$$;

-- Who an ask needs stools for, and whether they can all sit now.
create or replace function public.ask_fits(m public.meals, x public.asks) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select bool_and(not busy(p, m.at) and not exists (select 1 from seats s where s.meal = m.id and apart(s.person, p)))
  from unnest(array_remove(array[x.person, x.plus], null)) p
$$;

create or replace function public.seat_ask(m public.meals, x public.asks) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from asks where meal = m.id and person = x.person;
  insert into seats (meal, person) values (m.id, x.person);
  if x.plus is not null then insert into seats (meal, person) values (m.id, x.plus); end if;
end $$;

-- Remove someone from a table: their seat, their request, and being someone's plus one.
create or replace function public.take_off(m uuid, who uuid) returns void language sql security definer set search_path = public, pg_temp as $$
  delete from seats where meal = m and person = who;
  delete from asks where meal = m and person = who;
  update asks set plus = null where meal = m and plus = who;
$$;

-- A stool came free: the first people on the waitlist who can still make it get it.
create or replace function public.refill(m uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  x public.meals;
  a public.asks;
begin
  select * into x from meals where id = m;
  if not found or x.at <= now() then return; end if;
  for a in select * from asks where meal = m and state = 'standby' order by at loop
    exit when (select count(*) from seats where meal = m) >= x.seats;
    continue when (select count(*) from seats where meal = m) + (case when a.plus is null then 1 else 2 end) > x.seats;
    continue when not ask_fits(x, a);
    perform seat_ask(x, a);
    perform ping(everyone_at(m));
    perform push(a.person, 'Có ghế rồi! Bạn vào bàn', 'A stool came free. You’re in!', x.title, m);
    if a.plus is not null then perform push(a.plus, 'Có ghế rồi! Bạn vào bàn', 'A stool came free. You’re in!', x.title, m); end if;
  end loop;
end $$;

create or replace function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  inside boolean := is_seated(m.id, who);
  over boolean := now() >= m.at + interval '2 hours';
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
    'where', case when inside then jsonb_build_object('place', m.place, 'address', m.address) end,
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
    ), '[]'),
    'again', coalesce((select jsonb_agg(whom) from again where by = p.id), '[]'),
    'friends', coalesce((select jsonb_agg(person_json(f)) from friends_of(p.id) f), '[]'),
    'passport', passport(p.id),
    'bank', (select jsonb_build_object('bank', bank, 'account', account, 'holder', holder) from bank_accounts where person = p.id)
  );
end $$;

create or replace function public.act_bank(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  acc text;
begin
  perform throttle(p.id);
  if a->'bank' is null or jsonb_typeof(a->'bank') = 'null' then
    delete from bank_accounts where person = p.id;
    return null;
  end if;
  acc := clean(a->'bank'->'account', 4, 19);
  if acc !~ '^[0-9A-Za-z]+$' then perform nope('bad-input'); end if;
  insert into bank_accounts (person, bank, account, holder)
  values (p.id, one_of(a->'bank'->'bank', choices('bank')), acc, upper(clean(a->'bank'->'holder', 2, 50)))
  on conflict (person) do update set bank = excluded.bank, account = excluded.account, holder = excluded.holder;
  return null;
end $$;

create or replace function public.act_again(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  them uuid := uuid_or_null(a->'person');
begin
  perform throttle(p.id);
  if them is null or them = p.id or not exists (
    select 1 from seats x join seats y on y.meal = x.meal join meals m on m.id = x.meal
    where x.person = p.id and y.person = them and now() >= m.at + interval '2 hours'
  ) then perform nope('bad-input'); end if;
  if a->'yes' = 'true'::jsonb then
    insert into again (by, whom) values (p.id, them) on conflict do nothing;
    if are_friends(p.id, them) then
      perform push(them, 'Bạn có một bạn ăn mới: ' || p.name, 'New food friend: ' || p.name, 'Hai bạn đều muốn ăn cùng nhau lần nữa', null);
      perform ping(array[them]);
    end if;
  else
    delete from again where by = p.id and whom = them;
  end if;
  return null;
end $$;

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
  title := tidy_words(clean(a->'title', 3, 60));
  insert into meals (host, city, at, pay, women_only, dish, title, area, place, address, seats, amount, question, lang)
  values (p.id, c, t, pay, women,
    one_of(a->'dish', choices('dish')),
    title,
    one_of(a->'area', choices(c)),
    clean(a->'place', 2, 60),
    clean(a->'address', 5, 120),
    whole(a->'seats', 2, 8),
    case when pay = 'treat' then 0 else whole(a->'amount', 10000, 5000000) end,
    tidy_words(clean(a->'question', 3, 120)),
    case when a->'lang' is null then 'vi' else one_of(a->'lang', choices('tablelang')) end)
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
    'question', m.question, 'lang', m.lang));
end $$;

-- Ask for a stool, alone or with a food friend.
create or replace function public.act_ask(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals;
  answer text;
  friend public.profiles;
  there boolean;
begin
  perform throttle(p.id);
  m := find_meal(p.id, a->'id', true);
  answer := tidy_words(clean(a->'answer', 1, 200));
  if now() >= m.at then perform nope('past'); end if;
  if is_seated(m.id, p.id) or exists (select 1 from asks where meal = m.id and (person = p.id or plus = p.id)) then perform nope('bad-input'); end if;
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if busy(p.id, m.at) then perform nope('clash'); end if;
  if a->'plus' is not null and jsonb_typeof(a->'plus') <> 'null' then
    select * into friend from profiles where id = uuid_or_null(a->'plus');
    if friend.id is null or not are_friends(p.id, friend.id) or m.seats - 1 < 2 then perform nope('bad-input'); end if;
    if is_seated(m.id, friend.id) or exists (select 1 from asks where meal = m.id and (person = friend.id or plus = friend.id)) then perform nope('bad-input'); end if;
    if friend.paused_until > now() or friend.banned_at is not null or not can_see(friend.id, m) then perform nope('bad-input'); end if;
    if busy(friend.id, m.at) then perform nope('clash'); end if;
  end if;
  insert into asks (meal, person, answer, plus) values (m.id, p.id, answer, friend.id);
  perform ping(array_remove(array[m.host, friend.id], null));
  perform push(m.host, p.name || ' xin ' || case when friend.id is null then 'một ghế' else 'hai ghế' end || ' ở bàn của bạn',
    p.name || ' asked for ' || case when friend.id is null then 'a seat' else 'two seats' end || ' at your table', m.title, m.id);
  if friend.id is not null then
    perform push(friend.id, p.name || ' rủ bạn đi ăn cùng', p.name || ' is bringing you along', m.title, m.id);
  end if;
  return null;
end $$;

create or replace function public.act_decide(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  guest uuid := uuid_or_null(a->'person');
  x public.asks;
  who uuid[];
  u uuid;
begin
  perform throttle(p.id);
  m := at_meal(p.id, a->'id', true);
  if m.host <> p.id then perform nope('not-yours'); end if;
  if now() >= m.at then perform nope('past'); end if;
  select * into x from asks where meal = m.id and person = guest and state <> 'declined';
  if not found then perform nope('gone'); end if;
  who := array_remove(array[x.person, x.plus], null);
  if a->'yes' is distinct from 'true'::jsonb then
    update asks set state = 'declined' where meal = m.id and person = guest;
    perform ping(who);
    return null;
  end if;
  perform pg_advisory_xact_lock(hashtext(guest::text));
  if not ask_fits(m, x) then perform nope('clash'); end if;
  -- Not enough stools: they wait in line and get the next ones.
  if (select count(*) from seats where meal = m.id) + cardinality(who) > m.seats then
    update asks set state = 'standby' where meal = m.id and person = guest;
    perform ping(who);
    foreach u in array who loop perform push(u, 'Bạn đang trong hàng chờ', 'You’re on the waitlist', m.title, m.id); end loop;
    return null;
  end if;
  perform seat_ask(m, x);
  perform ping(everyone_at(m.id));
  perform ping_everyone();
  foreach u in array who loop perform push(u, 'Bạn được vào bàn rồi!', 'You’re in!', m.title, m.id); end loop;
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
  them := everyone_at(m.id) || array(select person from asks where meal = m.id and plus = p.id);
  if m.host = p.id then
    -- Calling off a table people are counting on, on the day, shows like a late cancel.
    if cardinality(everyone_at(m.id)) > 1 and m.at - now() < interval '24 hours' then
      update profiles set cancels = cancels + 1 where id = p.id;
    end if;
    delete from meals where id = m.id;
    foreach u in array array(select x from unnest(them) x where x <> p.id) loop
      perform push(u, 'Bàn đã bị huỷ', 'This table was called off', m.title, null);
    end loop;
  elsif is_seated(m.id, p.id) then
    if m.at - now() < interval '3 hours' then update profiles set cancels = cancels + 1 where id = p.id; end if;
    perform take_off(m.id, p.id);
    perform refill(m.id);
  elsif exists (select 1 from asks where meal = m.id and (person = p.id or plus = p.id) and state <> 'declined') then
    perform take_off(m.id, p.id);
  end if;
  perform ping(them);
  perform ping_everyone();
  return null;
end $$;

create or replace function public.act_paid(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
begin
  perform throttle(p.id);
  if m.host = p.id or m.pay not in ('split', 'price') then perform nope('bad-input'); end if;
  update seats set paid_at = case when a->'yes' = 'false'::jsonb then null else coalesce(paid_at, now()) end
  where meal = m.id and person = p.id;
  perform ping(everyone_at(m.id));
  return null;
end $$;

-- Tables you asked for, or were brought along to, show in your plans.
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
        or (m.at > now() and exists (select 1 from asks x where x.meal = m.id and (x.person = p.id or x.plus = p.id) and x.state <> 'declined') and can_see(p.id, m))
    ), '[]'),
    'tonight', (
      select jsonb_build_object('tables', count(*), 'people', coalesce(sum((select count(*) from seats s where s.meal = m.id)), 0))
      from meals m where m.city = c and (m.at at time zone 'Asia/Ho_Chi_Minh')::date = today and m.at + interval '2 hours' > now() and can_see(p.id, m)
    ),
    'cityOpen', open,
    'waiting', case when open then 0 else (select count(*) from profiles where city = c and banned_at is null) end
  );
end $$;

do $$
declare f text;
begin
  foreach f in array array['bank', 'again', 'repeat', 'paid'] loop
    execute format('revoke all on function public.act_%s(jsonb) from public, anon', f);
    execute format('grant execute on function public.act_%s(jsonb) to authenticated', f);
  end loop;
end $$;
revoke all on function public.friends_of(uuid), public.are_friends(uuid, uuid), public.eaten(uuid), public.passport(uuid),
  public.ask_fits(public.meals, public.asks), public.seat_ask(public.meals, public.asks) from public, anon, authenticated;
