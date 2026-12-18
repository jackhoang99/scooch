-- Checking in at the table, and a photo album each table keeps. The same rules as shared/core.ts.

-- ── Checking in ─────────────────────────────────────────────────────────────

alter table public.seats add column arrived_at timestamptz;

-- "I'm here", from half an hour before until the meal ends. The host can check in someone whose phone died.
create function public.act_here(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  who uuid := coalesce(uuid_or_null(a->'person'), p.id);
begin
  perform throttle(p.id);
  if who <> p.id and m.host <> p.id then perform nope('not-yours'); end if;
  if not is_seated(m.id, who) then perform nope('bad-input'); end if;
  if now() < m.at - interval '1 hour' or now() >= m.at + interval '2 hours' then perform nope('past'); end if;
  update seats set arrived_at = coalesce(arrived_at, now()), confirmed_at = coalesce(confirmed_at, now()) where meal = m.id and person = who;
  perform ping(everyone_at(m.id));
  return null;
end $$;

-- Nobody who checked in can be marked as a no-show.
alter function public.act_thank(jsonb) rename to thank_before_here;
create function public.act_thank(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
begin
  if a->>'sticker' = 'absent' and exists (select 1 from seats where meal = m.id and person = uuid_or_null(a->'person') and arrived_at is not null) then
    perform nope('bad-input');
  end if;
  return thank_before_here(a);
end $$;

-- ── The table's album ───────────────────────────────────────────────────────

create table public.album (
  id uuid primary key default gen_random_uuid(),
  meal uuid not null references public.meals on delete cascade,
  author uuid not null references public.profiles on delete cascade,
  photo text not null unique check (length(photo) between 1 and 400),
  at timestamptz not null default now(),
  -- Keeps photos added together in the order they were chosen.
  n bigint generated always as identity
);
create index on public.album (meal, n);
alter table public.album enable row level security;
revoke all on public.album from anon, authenticated;

-- From the start of the meal until a week after it ends, up to 12 photos each.
create function public.act_add_photos(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := at_meal(p.id, a->'id', true);
  photos jsonb := a->'photos';
  x jsonb;
  ids jsonb := '[]';
  new_id uuid;
  path text;
begin
  perform throttle(p.id);
  if now() < m.at or now() > m.at + interval '2 hours' + interval '7 days' then perform nope('past'); end if;
  if jsonb_typeof(photos) is distinct from 'array' or jsonb_array_length(photos) not between 1 and 12 then perform nope('bad-input'); end if;
  if (select count(*) from album where meal = m.id and author = p.id) + jsonb_array_length(photos) > 12 then perform nope('too-many'); end if;
  for x in select * from jsonb_array_elements(photos) loop
    path := clean(x, 1, 400);
    if split_part(path, '/', 1) <> p.id::text then perform nope('bad-input'); end if;
    insert into album (meal, author, photo) values (m.id, p.id, path) returning id into new_id;
    ids := ids || to_jsonb(new_id);
  end loop;
  perform ping(everyone_at(m.id));
  return jsonb_build_object('ids', ids);
end $$;

-- Your own photo, or any of them if you're the host.
create function public.act_unphoto(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  x public.album;
begin
  perform throttle(p.id);
  select * into x from album where id = uuid_or_null(a->'photo') and meal = m.id;
  if not found then perform nope('gone'); end if;
  if x.author <> p.id and m.host <> p.id then perform nope('not-yours'); end if;
  delete from album where id = x.id;
  perform ping(everyone_at(m.id));
  return null;
end $$;

-- People at the table can open the album's photos.
create or replace function public.can_see_photo(path text) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select split_part(path, '/', 1) = auth.uid()::text
    or exists (select 1 from stories s where s.photo = path and story_visible(s, auth.uid()))
    or exists (select 1 from album x where x.photo = path and is_seated(x.meal, auth.uid()))
$$;

-- Tables say who checked in and show the album, to people at the table.
alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_album;
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare inside boolean := is_seated(m.id, who);
begin
  return meal_json_before_album(who, m, chat_last) || jsonb_build_object(
    'arrived', case when inside then coalesce((select jsonb_agg(person order by arrived_at) from seats where meal = m.id and arrived_at is not null), '[]') else '[]' end,
    'album', case when inside then coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'by', x.author, 'photo', x.photo, 'at', ms(x.at)) order by x.n)
      from album x where x.meal = m.id and is_seated(m.id, x.author)
    ), '[]') else '[]' end
  );
end $$;

revoke all on function public.thank_before_here(jsonb), public.meal_json_before_album(uuid, public.meals, int), public.meal_json(uuid, public.meals, int) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['here', 'thank', 'add_photos', 'unphoto'] loop
    execute format('revoke all on function public.act_%s(jsonb) from public, anon', f);
    execute format('grant execute on function public.act_%s(jsonb) to authenticated', f);
  end loop;
end $$;
