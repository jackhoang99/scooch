-- Bugs the test bots found. Each function below is the newest version of itself with only the
-- noted lines changed. Mirrors shared/core.ts.

-- Someone banned who signed up by email can't come back with the same address, as with phones.
create table public.banned_emails (
  email text primary key,
  at timestamptz not null default now()
);
alter table public.banned_emails enable row level security;

-- Row level security already hides every row, but these were never closed the way the older tables were.
revoke all on public.banned_emails, public.late_cancels, public.cancel_notices, public.feedback, public.table_alerts, public.story_replies, public.email_codes from public, anon, authenticated;

-- Calling a table off tells everyone with a seat, or still waiting for one, and nobody who was turned down or removed.
create function public.call_off(m public.meals, host_name text, why text, note text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  told uuid[];
  u uuid;
begin
  told := array(
    select distinct x from unnest(
      array(select person from seats where meal = m.id)
      || array(select person from asks where meal = m.id and state <> 'declined')
      || array(select plus from asks where meal = m.id and state <> 'declined' and plus is not null)
    ) x where x is distinct from m.host
  );
  insert into cancel_notices (person, title, meal_at, host_name, reason, note)
  select x, m.title, m.at, call_off.host_name, why, call_off.note from unnest(told) x;
  delete from meals where id = m.id;
  foreach u in array told loop
    perform push(u, 'Bàn đã bị huỷ: ' || reason_words(why, 'vi'), 'This table was called off: ' || reason_words(why, 'en'),
      case when call_off.note = '' then m.title else m.title || ' · “' || call_off.note || '”' end, null);
  end loop;
end $$;
revoke all on function public.call_off(public.meals, text, text, text) from public, anon, authenticated;

-- Photos stop when the meal ends, not 26 hours after it starts.
CREATE OR REPLACE FUNCTION public.act_post(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := active();
  m public.meals := at_meal(p.id, a->'id');
  photo text := clean(a->'photo', 1, 400);
  caption text := '';
  new_id uuid;
  st public.stories;
  u uuid;
begin
  perform throttle(p.id);
  if now() < m.at then perform nope('past'); end if;
  if now() >= m.at + m.mins * interval '1 minute' then perform nope('meal-over'); end if;
  if split_part(photo, '/', 1) <> p.id::text then perform nope('bad-input'); end if;
  if exists (select 1 from stories where meal = m.id and author = p.id) then perform nope('bad-input'); end if;
  if a->'caption' is not null and a->>'caption' <> '' then caption := tidy_words(clean(a->'caption', 0, 200)); end if;
  insert into stories (meal, author, photo, caption) values (m.id, p.id, photo, caption) returning id into new_id;
  select * into st from stories where id = new_id;
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    perform push(u, p.name || ' vừa đăng ảnh bữa ăn', p.name || ' posted your meal', m.title, m.id);
  end loop;
  -- Food friends who weren't at the table, and can see the post.
  for u in
    select distinct g.whom from again g
    where g.by = p.id and are_friends(p.id, g.whom) and not apart(p.id, g.whom)
      and not exists (select 1 from seats x where x.meal = m.id and x.person = g.whom)
  loop
    continue when not story_visible(st, u);
    perform push_story(u, p.name || ' vừa đăng tin mới', p.name || ' posted a story', coalesce(nullif(caption, ''), m.title), new_id);
  end loop;
  return jsonb_build_object('id', new_id);
end $function$;

-- Add friend opens when that meal ends, however long it was.
CREATE OR REPLACE FUNCTION public.act_befriend(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  them uuid := uuid_or_null(a->'person');
  asked boolean;
begin
  perform throttle(p.id);
  if them is null or them = p.id or apart(p.id, them) or not exists (
    select 1 from seats x join seats y on y.meal = x.meal join meals m on m.id = x.meal
    where x.person = p.id and y.person = them and now() >= m.at + m.mins * interval '1 minute'
  ) then perform nope('bad-input'); end if;
  asked := exists (select 1 from friend_asks f where f.by = p.id and f.whom = them);
  delete from friend_asks f where (f.by = p.id and f.whom = them) or (f.by = them and f.whom = p.id);
  if a->'yes' is distinct from 'true'::jsonb then
    delete from again g where g.by = p.id and g.whom = them;
    perform ping(array[p.id, them]);
    return null;
  end if;
  insert into again (by, whom) values (p.id, them) on conflict do nothing;
  if are_friends(p.id, them) then
    perform push_friend(them, p.id, 'Bạn có một bạn ăn mới: ' || p.name, 'New food friend: ' || p.name, 'Hai bạn đều muốn ăn cùng nhau lần nữa');
  else
    insert into friend_asks (by, whom) values (p.id, them);
    if not asked then
      perform push_ask(them, p.name || ' muốn làm bạn ăn với bạn', p.name || ' wants to be food friends',
        'Bấm để đồng ý hoặc bỏ qua', 'Tap to accept or ignore');
    end if;
  end if;
  perform ping(array[p.id, them]);
  return null;
end $function$;

-- Only people with a seat make a cancel late; someone who asked, or was turned down, does not.
CREATE OR REPLACE FUNCTION public.leave_before_notify(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  m public.meals;
  them uuid[];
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
    guests := (select count(*) from seats where meal = m.id) > 1;
    -- Calling off a table people are counting on: on the day it shows, and within four hours it pauses you too.
    if guests and m.at - now() < interval '4 hours' then perform late_cancel(p.id);
    elsif guests and m.at - now() < interval '24 hours' then update profiles set cancels = cancels + 1 where id = p.id;
    end if;
    perform call_off(m, p.name, why, note);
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
end $function$;

-- When the host has deleted their account, nobody inherits their powers. And a person who can't be read is a mistake, not "me".
CREATE OR REPLACE FUNCTION public.act_here(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  who uuid := coalesce(uuid_or_null(a->'person'), p.id);
begin
  perform throttle(p.id);
  if who <> p.id and m.host is distinct from p.id then perform nope('not-yours'); end if;
  if coalesce(jsonb_typeof(a->'person'), 'null') <> 'null' and uuid_or_null(a->'person') is null then perform nope('bad-input'); end if;
  if not is_seated(m.id, who) then perform nope('bad-input'); end if;
  if now() < m.at - interval '1 hour' or now() >= m.at + m.mins * interval '1 minute' then perform nope('past'); end if;
  update seats set arrived_at = coalesce(arrived_at, now()), confirmed_at = coalesce(confirmed_at, now()) where meal = m.id and person = who;
  perform ping(everyone_at(m.id));
  return null;
end $function$;

-- The same: no host, no host powers.
CREATE OR REPLACE FUNCTION public.act_unphoto(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  x public.album;
begin
  perform throttle(p.id);
  select * into x from album where id = uuid_or_null(a->'photo') and meal = m.id;
  if not found then perform nope('gone'); end if;
  if x.author <> p.id and m.host is distinct from p.id then perform nope('not-yours'); end if;
  delete from album where id = x.id;
  perform ping(everyone_at(m.id));
  return null;
end $function$;

-- The same: no host, no host powers.
CREATE OR REPLACE FUNCTION public.act_end(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  u uuid;
begin
  perform throttle(p.id);
  if m.host is distinct from p.id then perform nope('not-yours'); end if;
  if now() < m.at or now() >= m.at + m.mins * interval '1 minute' then perform nope('past'); end if;
  update meals set planned_at = coalesce(planned_at, at), at = now() - mins * interval '1 minute' where id = m.id;
  for u in select person from seats where meal = m.id and person <> p.id loop
    perform push(u, 'Bữa ăn kết thúc rồi. Tặng sticker cho cả bàn nha', 'That’s a wrap! Hand out stickers to the table', m.title, m.id);
  end loop;
  perform ping(everyone_at(m.id));
  return null;
end $function$;

-- The same: no host, no host powers.
CREATE OR REPLACE FUNCTION public.act_repeat(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  t timestamptz;
begin
  if m.host is distinct from p.id then perform nope('not-yours'); end if;
  t := m.at + interval '7 days';
  while t < now() + interval '15 minutes' loop t := t + interval '7 days'; end loop;
  return act_host(jsonb_build_object(
    'dish', m.dish, 'title', m.title, 'city', m.city, 'area', m.area, 'place', m.place,
    'address', case when length(m.address) >= 5 then m.address else m.place || ', ' || m.area end,
    'at', ms(t), 'seats', m.seats, 'pay', m.pay, 'amount', greatest(m.amount, 10000), 'womenOnly', m.women_only,
    'question', m.question, 'lang', m.lang, 'vibe', m.vibe, 'lgbtq', m.lgbtq,
    -- A week on, the coordinates may already be gone; then the place starts fresh.
    'placeId', case when m.lat is null then null else m.place_id end, 'lat', m.lat, 'lng', m.lng));
end $function$;

-- People who were turned down don't hear about the new host.
CREATE OR REPLACE FUNCTION public.act_take_host(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  m public.meals;
  u uuid;
begin
  perform throttle(p.id);
  m := at_meal(p.id, a->'id', true);
  if m.heir is distinct from p.id then perform nope('gone'); end if;
  if now() >= m.at then perform nope('past'); end if;
  if a->'yes' is distinct from 'true'::jsonb then
    update meals set heir = null where id = m.id;
    perform ping(array[p.id, m.host]);
    perform push(m.host, p.name || ' chưa làm chủ bàn được', p.name || ' can’t host this one', m.title, m.id);
    return null;
  end if;
  p := active();
  perform pg_advisory_xact_lock(hashtext(p.id::text));
  if (select count(*) from meals where host = p.id and at > now()) >= 5 then perform nope('too-many'); end if;
  update meals set host = p.id, heir = null where id = m.id;
  -- The host sits first.
  update seats set at = (select min(at) from seats where meal = m.id) - interval '1 second' where meal = m.id and person = p.id;
  update seats set confirmed_at = coalesce(confirmed_at, now()) where meal = m.id and person = p.id;
  perform ping(everyone_at(m.id) || array(select person from asks where meal = m.id));
  perform ping_everyone();
  for u in select person from seats where meal = m.id union select person from asks where meal = m.id and state <> 'declined' loop
    if u <> p.id then perform push(u, p.name || ' là chủ bàn mới', p.name || ' is hosting now', m.title, m.id); end if;
  end loop;
  return null;
end $function$;

-- A ban remembers the email too, tells the guests of any table it calls off, and withdraws an offer to host.
CREATE OR REPLACE FUNCTION public.close_account(who uuid, why text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  them uuid[];
  left_meals uuid[];
  m uuid;
  phone text := (select u.phone from auth.users u where u.id = who);
  mail text := (select lower(u.email) from auth.users u where u.id = who);
  t public.meals;
begin
  if exists (select 1 from profiles where id = who and banned_at is not null) then return; end if;
  them := array(select distinct unnest(everyone_at(s.meal)) from seats s join meals x on x.id = s.meal where s.person = who and x.at > now());
  left_meals := array(select s.meal from seats s join meals x on x.id = s.meal where s.person = who and x.at > now() and x.host is distinct from who order by s.meal);
  update profiles set banned_at = now() where id = who;
  for t in select * from meals where host = who and at > now() order by id for update loop
    perform call_off(t, (select name from profiles where id = who), 'other', '');
  end loop;
  update meals set heir = null where heir = who;
  delete from seats s using meals x where x.id = s.meal and s.person = who and x.at > now();
  delete from asks s using meals x where x.id = s.meal and s.person = who and x.at > now();
  delete from push_tokens where person = who;
  if phone is not null then insert into banned_phones (phone) values (phone) on conflict do nothing; end if;
  if coalesce(mail, '') <> '' then insert into banned_emails (email) values (mail) on conflict do nothing; end if;
  foreach m in array left_meals loop perform refill(m); end loop;
  perform ping(them || who);
  perform ping_everyone();
end $function$;

-- Deleting your account tells the guests of any table it calls off.
CREATE OR REPLACE FUNCTION public.act_forget(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  me uuid := auth.uid();
  them uuid[];
  left_meals uuid[];
  m uuid;
  t public.meals;
begin
  if me is null or not exists (select 1 from profiles where id = me) then perform nope('sign-in'); end if;
  them := array(select distinct unnest(everyone_at(s.meal)) from seats s join meals x on x.id = s.meal where s.person = me and x.at > now());
  left_meals := array(select s.meal from seats s join meals x on x.id = s.meal where s.person = me and x.at > now() and x.host is distinct from me order by s.meal);
  for t in select * from meals where host = me and at > now() order by id for update loop
    perform call_off(t, (select name from profiles where id = me), 'other', '');
  end loop;
  delete from seats s using meals x where x.id = s.meal and s.person = me and x.at > now();
  -- Profile, messages, stories, thanks given, blocks and phones all go with the login.
  delete from auth.users where id = me;
  foreach m in array left_meals loop perform refill(m); end loop;
  perform ping(them);
  perform ping_everyone();
  return null;
end $function$;

-- The other half of the email ban.
CREATE OR REPLACE FUNCTION public.save_before_username(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  me uuid := auth.uid();
  old public.profiles;
  year int := extract(year from now() at time zone 'Asia/Ho_Chi_Minh');
  born int;
  g text;
  c text;
  langs text[];
  prompts jsonb := '[]';
  picks jsonb := '[]';
  x jsonb;
  w text := '';
  h text := '';
  zs text := '';
  mb text := '';
  sp int := 0;
  dr int := 0;
begin
  if me is null then perform nope('sign-in'); end if;
  if exists (select 1 from banned_phones b join auth.users u on u.phone = b.phone where u.id = me)
    or exists (select 1 from banned_emails b join auth.users u on lower(u.email) = b.email where u.id = me) then perform nope('banned'); end if;
  select * into old from profiles where id = me;
  if old.banned_at is not null then perform nope('banned'); end if;
  perform throttle(me);
  born := whole(a->'birthYear', 1930, year);
  -- Only the year is asked, so wait until the birthday has surely passed.
  if year - born < 19 then perform nope('too-young'); end if;
  if jsonb_typeof(a->'prompts') is distinct from 'array' or jsonb_array_length(a->'prompts') > 3 then perform nope('bad-input'); end if;
  for x in select * from jsonb_array_elements(a->'prompts') loop
    prompts := prompts || jsonb_build_object('q', whole(x->'q', 0, 23), 'a', tidy_words(clean(x->'a', 1, 120)));
  end loop;
  if (select count(distinct e->>'q') from jsonb_array_elements(prompts) e) <> jsonb_array_length(prompts) then perform nope('bad-input'); end if;
  langs := some_of(a->'languages', choices('language'));
  if cardinality(langs) = 0 then perform nope('bad-input'); end if;
  if a->'work' is not null and a->>'work' <> '' then w := tidy_words(clean(a->'work', 0, 40)); end if;
  -- The basics. Apps from before them leave them out, which keeps them empty.
  if a->'home' is not null and a->>'home' <> '' then h := tidy_words(clean(a->'home', 1, 30)); end if;
  if a->'sign' is not null and a->>'sign' <> '' then
    zs := one_of(a->'sign', array['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces']);
  end if;
  if a->'mbti' is not null and a->>'mbti' <> '' then
    mb := one_of(a->'mbti', array['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP']);
  end if;
  if a->'spice' is not null then sp := whole(a->'spice', 0, 3); end if;
  if a->'drinks' is not null then dr := whole(a->'drinks', 0, 3); end if;
  if a->'picks' is not null then
    if jsonb_typeof(a->'picks') <> 'array' or jsonb_array_length(a->'picks') > 8 then perform nope('bad-input'); end if;
    for x in select * from jsonb_array_elements(a->'picks') loop
      picks := picks || jsonb_build_object('q', whole(x->'q', 0, 7), 'a', whole(x->'a', 0, 1));
    end loop;
    if (select count(distinct e->>'q') from jsonb_array_elements(picks) e) <> jsonb_array_length(picks) then perform nope('bad-input'); end if;
  end if;
  g := one_of(a->'gender', choices('gender'));
  -- Women-only tables rely on this answer, so it can't be switched later.
  if old.id is not null and old.gender <> g then perform nope('bad-input'); end if;
  if old.id is null and a->'agreed' is distinct from 'true'::jsonb then perform nope('agree-first'); end if;
  c := one_of(a->'city', choices('city'));
  if jsonb_typeof(a->'talk') is distinct from 'number' or not (a->>'talk') in ('1', '2', '3') then perform nope('bad-input'); end if;
  insert into profiles (id, name, mascot, color, birth_year, gender, city, foods, diets, talk, languages, prompts, work,
    home, sign, mbti, spice, drinks, picks, agreed_at)
  values (me, clean(a->'name', 1, 20), one_of(a->'mascot', choices('mascot')), one_of(a->'color', choices('color')),
    born, g, c, some_of(a->'foods', choices('dish')), some_of(a->'diets', choices('diet')), (a->>'talk')::int, langs, prompts, w,
    h, zs, mb, sp, dr, picks, now())
  on conflict (id) do update set
    name = excluded.name, mascot = excluded.mascot, color = excluded.color, birth_year = excluded.birth_year,
    city = excluded.city, foods = excluded.foods, diets = excluded.diets, talk = excluded.talk,
    languages = excluded.languages, prompts = excluded.prompts, work = excluded.work,
    home = excluded.home, sign = excluded.sign, mbti = excluded.mbti, spice = excluded.spice, drinks = excluded.drinks, picks = excluded.picks,
    updated_at = now();
  perform ping(array(select distinct s2.person from seats s1 join seats s2 on s2.meal = s1.meal where s1.person = me and s2.person <> me));
  return null;
end $function$;

-- One "didn't come" only counts once the table agrees. Judge at the mark that settles it, not on every mark. The lock makes two marks at once count one after the other.
CREATE OR REPLACE FUNCTION public.thank_before_here(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id', true);
  them uuid := uuid_or_null(a->'person');
  sticker text;
  marks int;
  others int;
begin
  perform throttle(p.id);
  if now() < m.at + m.mins * interval '1 minute' or them = p.id or not is_seated(m.id, them) then perform nope('bad-input'); end if;
  if exists (select 1 from thanks where meal = m.id and by = p.id and thanks.whom = them) then perform nope('bad-input'); end if;
  sticker := one_of(a->'sticker', choices('sticker') || array['absent']);
  insert into thanks (meal, by, whom, sticker) values (m.id, p.id, them, sticker);
  if sticker = 'absent' then
    select count(*) into marks from thanks where meal = m.id and thanks.whom = them and thanks.sticker = 'absent';
    select count(*) - 1 into others from seats where meal = m.id;
    if marks >= least(2, others) and marks * 2 >= others
      and not (marks - 1 >= least(2, others) and (marks - 1) * 2 >= others) then perform judge(them); end if;
  end if;
  perform ping(array[them]);
  return null;
end $function$;

-- A background update (keep) only moves a share that is still on. It never starts one again after it stopped.
CREATE OR REPLACE FUNCTION public.act_spot(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
  -- An hour after it started, sharing ends: the next update turns it off instead.
  -- (No error here: raising one would undo the delete.)
  if exists (select 1 from spots where meal = m.id and person = p.id and since <= now() - interval '1 hour') then
    delete from spots where meal = m.id and person = p.id;
    perform ping(array(select person from seats where meal = m.id));
    return null;
  end if;
  if a->'keep' = 'true'::jsonb and not exists (select 1 from spots where meal = m.id and person = p.id) then return null; end if;
  if not is_number(a->'lat') or not is_number(a->'lng') then perform nope('bad-input'); end if;
  plat := round((a->>'lat')::numeric, 5);
  plng := round((a->>'lng')::numeric, 5);
  if abs(plat) > 90 or abs(plng) > 180 then perform nope('bad-input'); end if;
  insert into spots (meal, person, lat, lng, at, since) values (m.id, p.id, plat, plng, now(), now())
  on conflict (meal, person) do update set lat = excluded.lat, lng = excluded.lng, at = excluded.at;
  perform ping(array(select person from seats where meal = m.id and person <> p.id));
  return null;
end $function$;

-- Two things at once can no longer overfill a table, or seat one person at two tables at the same time.
CREATE OR REPLACE FUNCTION public.refill(m uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  x public.meals;
  a public.asks;
begin
  select * into x from meals where id = m for update;
  if not found or x.at <= now() then return; end if;
  for a in select * from asks where meal = m and state = 'standby' order by at loop
    exit when (select count(*) from seats where meal = m) >= x.seats;
    continue when (select count(*) from seats where meal = m) + (case when a.plus is null then 1 else 2 end) > x.seats;
    perform pg_advisory_xact_lock(hashtext(p::text)) from (select unnest(array_remove(array[a.person, a.plus], null)) p order by 1) q;
    continue when not ask_fits(x, a);
    perform seat_ask(x, a);
    perform ping(everyone_at(m));
    perform push(a.person, 'Có ghế rồi! Bạn vào bàn', 'A stool came free. You’re in!', x.title, m);
    if a.plus is not null then perform push(a.plus, 'Có ghế rồi! Bạn vào bàn', 'A stool came free. You’re in!', x.title, m); end if;
  end loop;
end $function$;

-- Always in the same order, so two at once can't block each other.
CREATE OR REPLACE FUNCTION public.part_ways(me uuid, them uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare x public.meals;
begin
  insert into blocks (by, whom) values (me, them) on conflict do nothing;
  for x in select * from meals where at > now() order by id loop
    if x.host = me then perform take_off(x.id, them);
    elsif is_seated(x.id, them) or x.host = them then perform take_off(x.id, me);
    else continue;
    end if;
    perform refill(x.id);
  end loop;
  perform ping(array[me, them]);
  perform ping_everyone();
end $function$;

-- A report only touches the tables you two share, not every table there is.
CREATE OR REPLACE FUNCTION public.act_report(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p public.profiles := signed_in();
  m public.meals;
  them uuid := uuid_or_null(a->'person');
  why text;
begin
  perform throttle(p.id);
  m := find_meal(p.id, a->'id');
  why := clean(a->'why', 1, 500);
  if them is null or them = p.id or not (is_seated(m.id, them) or (m.host = p.id and exists (select 1 from asks where meal = m.id and person = them))) then
    perform nope('bad-input');
  end if;
  insert into reports (by, about, about_name, about_phone, meal, meal_title, why)
  values (p.id, them, (select name from profiles where id = them), (select phone from auth.users where id = them), m.id, m.title, why);
  -- Nobody should have to sit with someone they just reported.
  perform part_ways(p.id, them);
  return null;
end $function$;

-- Moving a table brings its reminders back, and can't clash with a seat you get at the same moment.
CREATE OR REPLACE FUNCTION public.edit_before_day(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
    perform pg_advisory_xact_lock(hashtext(p.id::text));
    if busy(p.id, t, m.id) then perform nope('clash'); end if;
  end if;
  update meals set
    title = tidy_words(clean(a->'title', 3, 60)),
    question = tidy_words(clean(a->'question', 3, 120)),
    seats = s,
    lang = one_of(a->'lang', choices('tablelang')),
    at = t,
    reminded_day = reminded_day and t = m.at,
    reminded_soon = reminded_soon and t = m.at
  where id = m.id;
  perform refill(m.id);
  perform ping(everyone_at(m.id));
  perform ping_everyone();
  return null;
end $function$;

-- "How was it?" goes out an hour after the meal ends, however long it was.
CREATE OR REPLACE FUNCTION public.remind_before_expiry()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  m public.meals;
  u uuid;
begin
  perform remind_before_after();
  for m in select * from meals where not reminded_after and at + mins * interval '1 minute' <= now() - interval '1 hour' loop
    update meals set reminded_after = true where id = m.id;
    if m.at < now() - interval '1 day' then continue; end if;
    foreach u in array array(select person from seats where meal = m.id) loop
      perform push(u, 'Bữa ăn thế nào? Dán sticker và đăng ảnh nha', 'How was it? Hand out stickers and post your photo', m.title, m.id);
    end loop;
  end loop;
end $function$;
