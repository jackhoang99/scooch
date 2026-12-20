-- A host can ask a guest to take over the table. It only changes hands once they say yes,
-- and the old host stays on as a guest. Mirrors shared/core.ts.

alter table public.meals add column heir uuid references public.profiles on delete set null;

create or replace function public.take_off(m uuid, who uuid) returns void language sql security definer set search_path = public, pg_temp as $$
  delete from seats where meal = m and person = who;
  delete from asks where meal = m and person = who;
  update asks set plus = null where meal = m and plus = who;
  delete from invites where meal = m and person = who;
  update meals set heir = null where id = m and heir = who;
$$;

create function public.act_offer_host(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals;
  them uuid := uuid_or_null(a->'person');
  before uuid;
begin
  perform throttle(p.id);
  m := at_meal(p.id, a->'id', true);
  if m.host <> p.id then perform nope('not-yours'); end if;
  if now() >= m.at then perform nope('past'); end if;
  if them is null and coalesce(jsonb_typeof(a->'person'), '') <> 'null' then perform nope('bad-input'); end if;
  if them is not null and (them = p.id or not is_seated(m.id, them)) then perform nope('bad-input'); end if;
  before := m.heir;
  update meals set heir = them where id = m.id;
  perform ping(array_remove(array[p.id, before, them], null));
  if them is not null and them is distinct from before then
    perform push(them, p.name || ' nhờ bạn làm chủ bàn', p.name || ' wants you to host this table', m.title, m.id);
  end if;
  return null;
end $$;

create function public.act_take_host(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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
  foreach u in array everyone_at(m.id) loop
    if u <> p.id then perform push(u, p.name || ' là chủ bàn mới', p.name || ' is hosting now', m.title, m.id); end if;
  end loop;
  return null;
end $$;

-- Only the host and the guest they asked see the offer.
alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_heir;
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  return meal_json_before_heir(who, m, chat_last) || jsonb_build_object('heir', case when now() < m.at and (m.host = who or m.heir = who) then m.heir end);
end $$;

revoke all on function public.meal_json_before_heir(uuid, public.meals, int), public.meal_json(uuid, public.meals, int) from public, anon, authenticated;
revoke all on function public.act_offer_host(jsonb), public.act_take_host(jsonb) from public, anon;
grant execute on function public.act_offer_host(jsonb), public.act_take_host(jsonb) to authenticated;
