-- Not giving someone a sticker, on purpose: you aren't asked about them again. Kept apart from thanks, so it counts for
-- nothing: no sticker, no no-show, and they're never told. Mirrors skipThank in shared/core.ts.
create table public.thank_skips (
  meal uuid not null references public.meals on delete cascade,
  by uuid not null references public.profiles on delete cascade,
  whom uuid not null references public.profiles on delete cascade,
  primary key (meal, by, whom)
);
create index on public.thank_skips (by);
create index on public.thank_skips (whom);
alter table public.thank_skips enable row level security;
revoke all on public.thank_skips from anon, authenticated;

create function public.act_skip_thank(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m uuid := uuid_or_null(a->'id');
  them uuid := uuid_or_null(a->'person');
begin
  perform throttle(p.id);
  -- Only someone this table is still asking you about.
  if m is null or them is null or not exists (
    select 1 from meals x where x.id = m and meal_json_before_album(p.id, x, 0)->'toThank' ? them::text
  ) then perform nope('bad-input'); end if;
  insert into thank_skips (meal, by, whom) values (m, p.id, them) on conflict do nothing;
  return null;
end $$;
revoke all on function public.act_skip_thank(jsonb) from public, anon;
grant execute on function public.act_skip_thank(jsonb) to authenticated;

-- The newest version of itself, leaving out people you've skipped.
create or replace function public.meal_json_before_album(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare base jsonb := meal_json_before_follows(who, m, chat_last);
begin
  return base || jsonb_build_object(
    'toThank', coalesce((select jsonb_agg(v) from jsonb_array_elements(base->'toThank') v where not apart(who, (v #>> '{}')::uuid)
      and not exists (select 1 from thank_skips s where s.meal = m.id and s.by = who and s.whom = (v #>> '{}')::uuid)), '[]')
  );
end $$;
