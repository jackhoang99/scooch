-- A host can take a guest off their table before it starts, and has to say why.
-- The guest hears they lost the stool, never the reason. Every removal is kept for the Scooch team,
-- and a pattern goes to them as a report to look at. Nobody is punished automatically. Mirrors shared/core.ts.

create table public.removals (
  id uuid primary key default gen_random_uuid(),
  host uuid not null references public.profiles on delete cascade,
  guest uuid not null references public.profiles on delete cascade,
  meal uuid references public.meals on delete set null,
  meal_title text not null,
  why text not null check (why in ('no-answer', 'plans-changed', 'rude', 'unsafe', 'fake', 'other')),
  note text not null default '',
  at timestamptz not null default now()
);
create index on public.removals (host, at);
create index on public.removals (guest, at);
alter table public.removals enable row level security;
revoke all on public.removals from anon, authenticated;

alter table public.reports add column auto text check (auto in ('host', 'guest'));
alter table public.cancel_notices add column removed boolean not null default false;

-- A host who removes three guests in thirty days, or a guest three different hosts removed for how they behaved.
-- Once flagged, it takes three more to be flagged again.
create function public.flag_removals(who uuid, side text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  since timestamptz;
  n int;
  why text;
begin
  perform pg_advisory_xact_lock(hashtext('flag' || who::text));
  select greatest(max(at), now() - interval '30 days') into since from reports where about = who and auto = side;
  since := coalesce(since, now() - interval '30 days');
  select case when side = 'host' then count(*) else count(distinct r.host) end into n
  from removals r where r.at > since
    and case when side = 'host' then r.host = who else r.guest = who and r.why in ('rude', 'unsafe', 'fake') end;
  if n < 3 then return; end if;
  select string_agg(case when r.note = '' then r.why else r.why || ' (' || r.note || ')' end, '; ' order by r.at) into why
  from removals r where r.at > since
    and case when side = 'host' then r.host = who else r.guest = who and r.why in ('rude', 'unsafe', 'fake') end;
  -- A moment later than the removals, so they aren't counted twice.
  insert into reports (by, about, about_name, about_phone, why, auto, at)
  values (null, who, (select name from profiles where id = who), (select phone from auth.users where id = who),
    left(case when side = 'host' then 'Removed ' || n || ' guests in 30 days: ' else 'Removed by ' || n || ' hosts in 30 days: ' end || why, 900), side, now());
end $$;

create function public.act_remove(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals;
  them uuid := uuid_or_null(a->'person');
  why text;
  words text := '';
  tell boolean;
  table_people uuid[];
begin
  perform throttle(p.id);
  m := at_meal(p.id, a->'id', true);
  if m.host <> p.id then perform nope('not-yours'); end if;
  if now() >= m.at then perform nope('past'); end if;
  if them is null or them = p.id or not is_seated(m.id, them) then perform nope('bad-input'); end if;
  why := one_of(a->'reason', array['no-answer', 'plans-changed', 'rude', 'unsafe', 'fake', 'other']);
  if why = 'other' then words := clean(a->'note', 3, 300);
  elsif a->'note' is not null and a->>'note' <> '' then words := clean(a->'note', 1, 300);
  end if;
  tell := coalesce(a->'report' = 'true'::jsonb, false) and why in ('rude', 'unsafe', 'fake');
  table_people := everyone_at(m.id);
  perform take_off(m.id, them);
  -- They can't ask for the stool back, but the host can still invite them.
  insert into asks (meal, person, answer, state) values (m.id, them, '', 'declined');
  insert into cancel_notices (person, title, meal_at, host_name, reason, removed) values (them, m.title, m.at, p.name, 'other', true);
  insert into removals (host, guest, meal, meal_title, why, note) values (p.id, them, m.id, m.title, why, words);
  if tell then
    insert into reports (by, about, about_name, about_phone, meal, meal_title, why)
    values (p.id, them, (select name from profiles where id = them), (select phone from auth.users where id = them), m.id, m.title, case when words = '' then why else why || ': ' || words end);
    perform part_ways(p.id, them);
  end if;
  perform flag_removals(p.id, 'host');
  if why in ('rude', 'unsafe', 'fake') then perform flag_removals(them, 'guest'); end if;
  perform refill(m.id);
  perform ping(table_people || them);
  perform ping_everyone();
  perform push(them, 'Bạn không còn ghế ở bàn này', 'You no longer have a stool at this table', m.title, null);
  return null;
end $$;

-- A notice says whether the table was called off, or goes on without you.
alter function public.act_me(jsonb) rename to me_before_removals;
create function public.act_me(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r jsonb := me_before_removals(a);
begin
  if jsonb_typeof(r) is distinct from 'object' or coalesce(jsonb_array_length(r->'notices'), 0) = 0 then return r; end if;
  return r || jsonb_build_object('notices', (
    select jsonb_agg(x.n || jsonb_build_object('removed', coalesce((select c.removed from cancel_notices c where c.id = (x.n->>'id')::uuid), false)) order by x.i)
    from jsonb_array_elements(r->'notices') with ordinality x(n, i)
  ));
end $$;

create or replace function public.act_reports(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in_admin();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'at', ms(r.at), 'why', r.why, 'table', r.meal_title, 'auto', r.auto is not null,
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

select cron.schedule('scooch-tidy-removals', '37 3 * * *', $$delete from public.removals where at < now() - interval '90 days'$$);

revoke all on function public.flag_removals(uuid, text), public.me_before_removals(jsonb) from public, anon, authenticated;
revoke all on function public.act_remove(jsonb), public.act_me(jsonb) from public, anon;
grant execute on function public.act_remove(jsonb), public.act_me(jsonb) to authenticated;
