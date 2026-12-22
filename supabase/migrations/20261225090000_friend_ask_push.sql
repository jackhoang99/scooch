-- A food-friend request now says what to do and opens the Food friends list
-- when tapped, and a new friendship opens your chat with them.

create function public.push_ask(who uuid, vi text, en text, body_vi text, body_en text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', token, 'sound', 'default',
    'title', case when lang = 'en' then en else vi end,
    'body', case when lang = 'en' then body_en else body_vi end,
    'data', jsonb_build_object('asks', true)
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
revoke all on function public.push_ask(uuid, text, text, text, text) from public, anon, authenticated;

create or replace function public.act_befriend(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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
    perform push_friend(them, p.id, 'Bạn có một bạn ăn mới: ' || p.name, 'New food friend: ' || p.name, 'Hai bạn đều muốn ăn cùng nhau lần nữa');
  else
    insert into friend_asks (by, whom) values (p.id, them);
    if not asked then
      perform push_ask(them, p.name || ' muốn làm bạn ăn với bạn', p.name || ' wants to be food friends',
        'Bấm để đồng ý hoặc bỏ qua', 'Tap to accept or ignore');
    end if;
  end if;
  perform ping(array[p.id, them]);
  return null;
end $$;
