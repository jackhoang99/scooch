-- "absent" was joined to the sticker list as text, not as one more item.
create or replace function public.act_thank(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  them uuid := uuid_or_null(a->'person');
begin
  perform throttle(p.id);
  if now() < m.at + interval '2 hours' or them = p.id or not is_seated(m.id, them) then perform nope('bad-input'); end if;
  if exists (select 1 from thanks where meal = m.id and by = p.id and thanks.whom = them) then perform nope('bad-input'); end if;
  insert into thanks (meal, by, whom, sticker) values (m.id, p.id, them, one_of(a->'sticker', choices('sticker') || array['absent']));
  perform ping(array[them]);
  return null;
end $$;
