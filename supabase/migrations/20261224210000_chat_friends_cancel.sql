-- Stickers and live location in a table's chat, asking someone you ate with to be food friends,
-- and no cancelling a table in its last hour. Mirrors shared/core.ts.

alter table public.messages drop constraint messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text', 'card', 'late', 'sticker', 'spot'));

create or replace function public.act_say(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  k text := case when a->>'kind' in ('card', 'sticker', 'spot') then a->>'kind' else 'text' end;
  raw text;
  body text;
  f text;
  u uuid;
begin
  if k = 'sticker' then
    body := one_of(a->'text', choices('sticker') || choices('mascot') || choices('dish'));
  elsif k = 'spot' then
    -- "Here's where I am" only goes out while you're really sharing.
    if not exists (select 1 from spots where meal = m.id and person = p.id) then perform nope('bad-input'); end if;
    body := 'live';
  else
    raw := clean(a->'text', 1, 500);
    body := case when k = 'card' then raw else tidy_words(raw) end;
    -- Contact details before people have met are how scams start. After, swapping Zalo is the point.
    f := case when k = 'text' and now() < m.at and looks_like_contact(raw) then 'contact' end;
  end if;
  if (select count(*) from messages where meal = m.id and sender = p.id and at > now() - interval '10 seconds') >= 6 then perform nope('too-fast'); end if;
  perform throttle(p.id);
  insert into messages (meal, sender, text, kind, flag) values (m.id, p.id, body, k, f);
  delete from messages where meal = m.id and n <= (select n from messages where meal = m.id order by n desc offset 300 limit 1);
  perform ping(everyone_at(m.id));
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    if k = 'sticker' then perform push(u, p.name || ' gửi một sticker', p.name || ' sent a sticker', m.title, m.id);
    elsif k = 'spot' then perform push(u, p.name || ' đang chia sẻ vị trí', p.name || ' is sharing their location', m.title, m.id);
    else perform push(u, p.name || ' · ' || m.title, p.name || ' · ' || m.title, body, m.id);
    end if;
  end loop;
  return null;
end $$;

-- ── Asking to be food friends ───────────────────────────────────────────────

-- Unlike the quiet pick after a meal, the other person hears about this one.
create table public.friend_asks (
  by uuid not null references public.profiles on delete cascade,
  whom uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now(),
  primary key (by, whom)
);
create index on public.friend_asks (whom);
alter table public.friend_asks enable row level security;
revoke all on public.friend_asks from anon, authenticated;

create function public.act_befriend(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  them uuid := uuid_or_null(a->'person');
  asked boolean;
begin
  perform throttle(p.id);
  if them is null or them = p.id or apart(p.id, them) or not exists (
    select 1 from seats x join seats y on y.meal = x.meal join meals m on m.id = x.meal
    where x.person = p.id and y.person = them and now() >= m.at + interval '2 hours'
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
    perform push(them, 'Bạn có một bạn ăn mới: ' || p.name, 'New food friend: ' || p.name, 'Hai bạn đều muốn ăn cùng nhau lần nữa', null);
  else
    insert into friend_asks (by, whom) values (p.id, them);
    if not asked then perform push(them, p.name || ' muốn làm bạn ăn với bạn', p.name || ' wants to be food friends', '', null); end if;
  end if;
  perform ping(array[p.id, them]);
  return null;
end $$;

alter function public.act_me(jsonb) rename to me_before_friend_asks;
create function public.act_me(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r jsonb := me_before_friend_asks(a);
  who uuid := auth.uid();
begin
  if jsonb_typeof(r) is distinct from 'object' then return r; end if;
  return r || jsonb_build_object('friendAsks', coalesce((
    select jsonb_agg(person_json(f.by) order by f.at desc)
    from friend_asks f join profiles q on q.id = f.by
    where f.whom = who and q.banned_at is null and not apart(who, f.by) and not are_friends(who, f.by)
  ), '[]'));
end $$;

-- ── No cancelling in the last hour ──────────────────────────────────────────

-- Once guests are on their way the table goes ahead. The host can still hand it to someone else.
alter function public.act_leave(jsonb) rename to leave_before_cutoff;
create function public.act_leave(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := find_meal(p.id, a->'id', true);
begin
  if m.host = p.id and now() < m.at and m.at - now() < interval '1 hour' and (select count(*) from seats where meal = m.id) > 1 then
    perform nope('too-late-cancel');
  end if;
  return leave_before_cutoff(a);
end $$;

revoke all on function public.me_before_friend_asks(jsonb), public.leave_before_cutoff(jsonb) from public, anon, authenticated;
revoke all on function public.act_me(jsonb), public.act_leave(jsonb), public.act_say(jsonb), public.act_befriend(jsonb) from public, anon;
grant execute on function public.act_me(jsonb), public.act_leave(jsonb), public.act_say(jsonb), public.act_befriend(jsonb) to authenticated;
