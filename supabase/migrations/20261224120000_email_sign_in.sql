-- Signing in with an emailed code proves the address, so the profile starts with it
-- confirmed (no "Confirm your email" card), and the welcome goes out once.

create function public.fill_email() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  addr text;
begin
  if new.email is null then
    select lower(u.email) into addr from auth.users u where u.id = new.id and u.email is not null and u.email_confirmed_at is not null;
    if addr is not null and not exists (select 1 from profiles where email = addr) then
      new.email := addr;
      new.email_verified_at := now();
    end if;
  end if;
  return new;
end $$;
create trigger fill_email before insert on public.profiles for each row execute function public.fill_email();

-- The welcome email, once: for the email function to call after a profile is made.
create function public.email_welcome_due(who uuid) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles;
begin
  update profiles set welcomed_at = now()
  where id = who and email is not null and email_verified_at is not null and welcomed_at is null
  returning * into p;
  if p.id is null then return null; end if;
  return jsonb_build_object('email', p.email, 'name', p.name, 'username', p.username, 'city', p.city);
end $$;

revoke all on function public.fill_email(), public.email_welcome_due(uuid) from public, anon, authenticated;
grant execute on function public.email_welcome_due(uuid) to service_role;
