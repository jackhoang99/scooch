-- The username check answers while you're still making your profile, not only after,
-- so a taken name shows as you type instead of failing when you press save.
-- Same signature, so the grants from 20261224090000 stay.
create or replace function public.act_name_free(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  who uuid := auth.uid();
  u text := lower(coalesce(a->>'username', ''));
begin
  if who is null then perform nope('sign-in'); end if;
  perform throttle(who);
  return jsonb_build_object('free', u ~ '^[a-z0-9._]{2,20}$' and not exists (select 1 from profiles where username = u and id <> who));
end $$;
