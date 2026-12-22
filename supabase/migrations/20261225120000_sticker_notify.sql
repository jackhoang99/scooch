-- Getting a sticker is news: a push when someone hands you one, and a short list of the ones you got lately for the inbox.
-- Who gave it stays unsaid, like the notes beside it: you hear which sticker and which table.

-- Stickers given before today count from when their meal ended, so they don't all look brand new.
alter table public.thanks add column at timestamptz;
update public.thanks x set at = m.at + make_interval(mins => m.mins) from public.meals m where m.id = x.meal;
alter table public.thanks alter column at set default now(), alter column at set not null;

create function public.push_sticker(who uuid, sticker text, title text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  msgs jsonb;
  vi text := case sticker when 'joy' then 'Vui xỉu' when 'clock' then 'Đúng giờ' when 'yum' then 'Sành ăn' when 'ear' then 'Biết lắng nghe' when 'fire' then 'Chuyện hay' when 'heart' then 'Muốn ăn cùng nữa' else sticker end;
  en text := case sticker when 'joy' then 'So funny' when 'clock' then 'On time' when 'yum' then 'Knows food' when 'ear' then 'Good listener' when 'fire' then 'Great stories' when 'heart' then 'Again please' else sticker end;
begin
  select jsonb_agg(jsonb_build_object(
    'to', token, 'sound', 'default',
    'title', case when lang = 'en' then 'You got a “' || en || '” sticker' else 'Bạn nhận được sticker “' || vi || '”' end,
    'body', case when lang = 'en' then 'From someone at ' || title else 'Từ một người ở bàn ' || title end,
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
revoke all on function public.push_sticker(uuid, text, text) from public, anon, authenticated;

alter function public.act_thank(jsonb) rename to thank_before_push;
create function public.act_thank(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r jsonb := thank_before_push(a);
  m public.meals;
  whom uuid := uuid_or_null(a->'person');
begin
  if a->>'sticker' <> 'absent' then
    select * into m from meals where id = uuid_or_null(a->'id');
    perform push_sticker(whom, a->>'sticker', m.title);
  end if;
  return r;
end $$;
revoke all on function public.thank_before_push(jsonb) from public, anon, authenticated;

-- Stickers you got in the last two weeks, newest first, without who gave them.
create function public.act_got_stickers(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('meal', m.id, 'title', m.title, 'dish', m.dish, 'sticker', x.sticker, 'at', ms(x.at)) order by x.at desc)
    from thanks x join meals m on m.id = x.meal
    where x.whom = p.id and x.sticker <> 'absent' and x.at > now() - interval '14 days'
  ), '[]');
end $$;

do $$
declare f text;
begin
  foreach f in array array['thank', 'got_stickers'] loop
    execute format('revoke all on function public.act_%s(jsonb) from public, anon', f);
    execute format('grant execute on function public.act_%s(jsonb) to authenticated', f);
  end loop;
end $$;
