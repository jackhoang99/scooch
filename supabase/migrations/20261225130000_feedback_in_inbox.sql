-- What people say about you after a meal moves off the profile and into the inbox, where Scooch passes each note along.
-- Still anonymous: not who wrote it, and not which meal either (at a table of two that would say who).

create function public.push_note(who uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', token, 'sound', 'default',
    'title', 'Scooch',
    'body', case when lang = 'en' then 'Someone you ate with left you a note' else 'Một người ăn cùng bạn vừa gửi lời nhắn' end,
    'data', jsonb_build_object('stickers', true)
  )) into msgs from push_tokens where person = who;
  if msgs is null then return; end if;
  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := msgs,
    headers := '{"content-type": "application/json", "accept": "application/json"}'::jsonb
  );
exception when others then
  null;
end $$;
revoke all on function public.push_note(uuid) from public, anon, authenticated;

alter function public.act_feedback(jsonb) rename to feedback_before_push;
create function public.act_feedback(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r jsonb := feedback_before_push(a);
begin
  perform push_note(uuid_or_null(a->'person'));
  perform ping(array[uuid_or_null(a->'person')]);
  return r;
end $$;
revoke all on function public.feedback_before_push(jsonb) from public, anon, authenticated;

-- Notes about you, newest first: what was ticked, the line if any, and when. Never who, never where.
create function public.act_got_feedback(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('notes', to_jsonb(f.notes), 'text', f.text, 'at', ms(f.at)) order by f.at desc)
    from (select * from feedback where about = p.id and not apart(p.id, by) order by at desc limit 30) f
  ), '[]');
end $$;

do $$
declare f text;
begin
  foreach f in array array['feedback', 'got_feedback'] loop
    execute format('revoke all on function public.act_%s(jsonb) from public, anon', f);
    execute format('grant execute on function public.act_%s(jsonb) to authenticated', f);
  end loop;
end $$;
