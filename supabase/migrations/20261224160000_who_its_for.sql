-- Who a table is for. Women-only tables are now seen by everyone and say so, but only
-- women can ask. LGBTQ+ tables carry a label and take anyone. The same rules as shared/core.ts.

alter table public.meals add column lgbtq boolean not null default false;

-- Blocks still hide tables both ways. Women only no longer does.
create or replace function public.can_see(who uuid, m public.meals) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select is_seated(m.id, who) or not exists (select 1 from seats s where s.meal = m.id and apart(who, s.person))
$$;

create function public.allowed(who uuid, m public.meals) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select not m.women_only or exists (select 1 from profiles where id = who and gender = 'woman')
$$;

alter function public.act_ask(jsonb) rename to ask_before_allowed;
create function public.act_ask(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := find_meal(p.id, a->'id');
begin
  if not allowed(p.id, m) then perform nope('women-only'); end if;
  return ask_before_allowed(a);
end $$;

alter function public.act_host(jsonb) rename to host_before_lgbtq;
create function public.act_host(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r jsonb := host_before_lgbtq(a);
begin
  if a->'lgbtq' = 'true'::jsonb then update meals set lgbtq = true where id = (r->>'id')::uuid and not women_only; end if;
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
    'question', m.question, 'lang', m.lang, 'vibe', m.vibe, 'lgbtq', m.lgbtq,
    -- A week on, the coordinates may already be gone; then the place starts fresh.
    'placeId', case when m.lat is null then null else m.place_id end, 'lat', m.lat, 'lng', m.lng));
end $$;

alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_lgbtq;
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  return meal_json_before_lgbtq(who, m, chat_last) || jsonb_build_object('lgbtq', m.lgbtq);
end $$;

-- "Tell me when" never points at a table the person can't join.
create or replace function public.alert_matches(x public.table_alerts, m public.meals) returns boolean language sql stable as $$
  select m.city = x.city and (cardinality(x.dishes) = 0 or m.dish = any (x.dishes)) and (cardinality(x.areas) = 0 or m.area = any (x.areas))
    and allowed(x.person, m)
$$;

revoke all on function public.allowed(uuid, public.meals), public.ask_before_allowed(jsonb), public.host_before_lgbtq(jsonb),
  public.meal_json_before_lgbtq(uuid, public.meals, int), public.meal_json(uuid, public.meals, int), public.act_ask(jsonb), public.act_host(jsonb)
  from public, anon, authenticated;
grant execute on function public.act_ask(jsonb), public.act_host(jsonb) to authenticated;
