-- Stickers and "where I am now" between food friends, and no more notifications on a phone
-- someone logged out of. Mirrors shared/core.ts.

alter table public.friend_messages
  add column kind text not null default 'text' check (kind in ('text', 'sticker', 'spot')),
  add column lat double precision,
  add column lng double precision;

alter function public.friend_message_json(public.friend_messages) rename to friend_message_json_before_kinds;
create function public.friend_message_json(x public.friend_messages) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select friend_message_json_before_kinds(x) || jsonb_build_object(
    'kind', x.kind,
    'spot', case when x.kind = 'spot' then jsonb_build_object('lat', x.lat, 'lng', x.lng) end
  )
$$;

drop function public.send_friend(uuid, uuid, text, uuid);
create function public.send_friend(me uuid, them uuid, words text, table_id uuid default null, what text default 'text', at_lat double precision default null, at_lng double precision default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into friend_messages (sender, receiver, text, invite, meal, kind, lat, lng) values (me, them, words, table_id is not null, table_id, what, at_lat, at_lng);
  -- The newest 300 of a pair are kept.
  delete from friend_messages
  where least(sender, receiver) = least(me, them) and greatest(sender, receiver) = greatest(me, them)
    and n <= (
      select n from friend_messages
      where least(sender, receiver) = least(me, them) and greatest(sender, receiver) = greatest(me, them)
      order by n desc offset 300 limit 1
    );
  perform ping(array[me, them]);
end $$;

create or replace function public.act_tell(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
  k text := case when a->>'kind' in ('sticker', 'spot') then a->>'kind' else 'text' end;
  words text := '';
  la numeric;
  ln numeric;
begin
  if k = 'sticker' then
    words := one_of(a->'text', choices('sticker') || choices('mascot') || choices('dish'));
  elsif k = 'spot' then
    if jsonb_typeof(a->'lat') is distinct from 'number' or jsonb_typeof(a->'lng') is distinct from 'number' then perform nope('bad-input'); end if;
    la := round((a->>'lat')::numeric, 5);
    ln := round((a->>'lng')::numeric, 5);
    if abs(la) > 90 or abs(ln) > 180 then perform nope('bad-input'); end if;
  else
    -- They've met, so contact details are fine here. Rude words still get stars.
    words := tidy_words(clean(a->'text', 1, 500));
  end if;
  if (select count(*) from friend_messages where sender = p.id and at > now() - interval '10 seconds') >= 6 then perform nope('too-fast'); end if;
  perform throttle(p.id);
  perform send_friend(p.id, f, words, null, k, la::double precision, ln::double precision);
  if k = 'sticker' then perform push_friend(f, p.id, p.name || ' gửi một sticker', p.name || ' sent a sticker', '');
  elsif k = 'spot' then perform push_friend(f, p.id, p.name || ' gửi vị trí của mình', p.name || ' sent their location', '');
  else perform push_friend(f, p.id, p.name, p.name, words);
  end if;
  return null;
end $$;

alter function public.act_push(jsonb) rename to push_before_off;
create function public.act_push(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if a->'off' = 'true'::jsonb then
    delete from push_tokens where token = a->>'token' and person = auth.uid();
    return null;
  end if;
  return push_before_off(a);
end $$;

revoke all on function public.friend_message_json_before_kinds(public.friend_messages), public.friend_message_json(public.friend_messages),
  public.send_friend(uuid, uuid, text, uuid, text, double precision, double precision), public.push_before_off(jsonb) from public, anon, authenticated;
revoke all on function public.act_tell(jsonb), public.act_push(jsonb) from public, anon;
grant execute on function public.act_tell(jsonb), public.act_push(jsonb) to authenticated;
