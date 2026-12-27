-- Badge perks: trying 3 dishes unlocks a signature dish on your profile (and all 15 a gold ring, which the
-- app draws), and hosting 5 meals that happened unlocks 8 open tables instead of 5. Mirrors FOOD_LEVELS and OPEN_TABLES in shared/core.ts.

alter table public.profiles add column signature text check (signature = any (public.choices('dish')));

-- Different dishes from meals that happened and they turned up to.
create function public.dishes_tasted(who uuid) returns int language sql stable security definer set search_path = public, pg_temp as $$
  select count(distinct dish)::int from eaten(who)
$$;
create function public.open_tables_max(who uuid) returns int language sql stable security definer set search_path = public, pg_temp as $$
  select case when (select count(*) from eaten(who) e where e.host = who) >= 5 then 8 else 5 end
$$;
revoke all on function public.dishes_tasted(uuid), public.open_tables_max(uuid) from public, anon, authenticated;

-- The dish to show on your profile, or null for none: one you've eaten, once you've tried three.
create function public.act_signature(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  d text;
begin
  perform throttle(p.id);
  if jsonb_typeof(a->'dish') = 'null' then
    update profiles set signature = null where id = p.id;
    return null;
  end if;
  d := one_of(a->'dish', choices('dish'));
  if dishes_tasted(p.id) < 3 or not exists (select 1 from eaten(p.id) e where e.dish = d) then perform nope('bad-input'); end if;
  update profiles set signature = d where id = p.id;
  return null;
end $$;
revoke all on function public.act_signature(jsonb) from public, anon;
grant execute on function public.act_signature(jsonb) to authenticated;

-- Each function below is the newest version of itself with only the noted line changed.

-- Everyone sees someone's food level and signature dish.
CREATE OR REPLACE FUNCTION public.person_json(p uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select person_json_before_username(p) || jsonb_build_object('username', coalesce((select username from profiles where id = p), ''),
    'tasted', dishes_tasted(p), 'signature', (select signature from profiles where id = p))
$function$;

-- The limit on open tables goes up once they've hosted a few meals.
CREATE OR REPLACE FUNCTION public.host_before_vibe(a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
  if (select count(*) from meals where host = p.id and at > now()) >= open_tables_max(p.id) then perform nope('too-many'); end if;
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
end $function$;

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
  if (select count(*) from meals where host = p.id and at > now()) >= open_tables_max(p.id) then perform nope('too-many'); end if;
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
