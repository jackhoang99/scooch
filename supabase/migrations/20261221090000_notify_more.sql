-- More push notifications: the host hears when a guest drops out, a guest hears
-- when the host says no, and everyone is reminded to hand out stickers after the meal.
-- The app shows the same moments as a banner while it's open (src/Alerts.tsx).

-- Leaving a table: the host learns a stool came free, unless the waitlist filled it.
alter function public.act_leave(jsonb) rename to leave_before_notify;
create function public.act_leave(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := find_meal(p.id, a->'id', true);
  was_seated boolean := m.host <> p.id and is_seated(m.id, p.id);
  r jsonb;
begin
  r := leave_before_notify(a);
  if was_seated and exists (select 1 from meals where id = m.id) then
    perform push(m.host,
      p.name || ' không tới được nữa',
      p.name || ' can’t make it anymore',
      m.title, m.id);
  end if;
  return r;
end $$;

-- Saying no: a kind word, so nobody waits on a table that won't happen for them.
alter function public.act_decide(jsonb) rename to decide_before_notify;
create function public.act_decide(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id', true);
  x public.asks;
  r jsonb;
  u uuid;
begin
  select * into x from asks where meal = m.id and person = uuid_or_null(a->'person') and state <> 'declined';
  r := decide_before_notify(a);
  if x.person is not null and a->'yes' is distinct from 'true'::jsonb then
    foreach u in array array_remove(array[x.person, x.plus], null) loop
      perform push(u, 'Lần này chưa được rồi. Còn nhiều bàn khác nha', 'Not this time. Plenty of other tables are open', m.title, null);
    end loop;
  end if;
  return r;
end $$;

-- After the meal: hand out stickers and post a photo, once, an hour after it ends.
alter table public.meals add column reminded_after boolean not null default false;
update public.meals set reminded_after = true where at < now();
create index on public.meals (at) where not reminded_after;

alter function public.remind() rename to remind_before_after;
create function public.remind() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  m public.meals;
  u uuid;
begin
  perform remind_before_after();
  for m in select * from meals where not reminded_after and at <= now() - interval '3 hours' loop
    update meals set reminded_after = true where id = m.id;
    if m.at < now() - interval '1 day' then continue; end if;
    foreach u in array array(select person from seats where meal = m.id) loop
      perform push(u, 'Bữa ăn thế nào? Dán sticker và đăng ảnh nha', 'How was it? Hand out stickers and post your photo', m.title, m.id);
    end loop;
  end loop;
end $$;

revoke all on function public.leave_before_notify(jsonb), public.decide_before_notify(jsonb), public.remind_before_after() from public, anon, authenticated;
revoke all on function public.act_leave(jsonb), public.act_decide(jsonb) from public, anon;
grant execute on function public.act_leave(jsonb), public.act_decide(jsonb) to authenticated;
revoke all on function public.remind() from public, anon, authenticated;
