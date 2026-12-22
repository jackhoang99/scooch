-- Answering someone tells them so, as Messenger and Instagram do: the person whose message you
-- quoted gets "X replied to you", everyone else the usual message. Mirrors shared/core.ts.

create or replace function public.act_say(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  k text := case when a->>'kind' in ('card', 'sticker', 'spot') then a->>'kind' else 'text' end;
  raw text;
  body text;
  f text;
  u uuid;
  answered uuid;
  answering uuid;
begin
  if k = 'sticker' then
    body := one_of(a->'text', choices('sticker') || choices('mascot') || choices('dish'));
  elsif k = 'spot' then
    -- "Here's where I am" only goes out while you're really sharing.
    if not exists (select 1 from spots where meal = m.id and person = p.id) then perform nope('bad-input'); end if;
    body := 'live';
  else
    raw := clean(a->'text', 1, 500);
    body := case when k = 'card' then raw else tidy_words(raw) end;
    -- Contact details before people have met are how scams start. After, swapping Zalo is the point.
    f := case when k = 'text' and now() < m.at and looks_like_contact(raw) then 'contact' end;
  end if;
  -- An answer quotes a message from the same chat; anything else is just a message.
  if k <> 'spot' then
    select x.id, x.sender into answered, answering from messages x where x.id = uuid_or_null(a->'reply') and x.meal = m.id;
  end if;
  if (select count(*) from messages where meal = m.id and sender = p.id and at > now() - interval '10 seconds') >= 6 then perform nope('too-fast'); end if;
  perform throttle(p.id);
  insert into messages (meal, sender, text, kind, flag, reply_to) values (m.id, p.id, body, k, f, answered);
  delete from messages where meal = m.id and n <= (select n from messages where meal = m.id order by n desc offset 300 limit 1);
  perform ping(everyone_at(m.id));
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    if u = answering then
      perform push(u, p.name || ' đã trả lời bạn · ' || m.title, p.name || ' replied to you · ' || m.title,
        case when k = 'sticker' then 'Sticker' else body end, m.id);
    elsif k = 'sticker' then perform push(u, p.name || ' gửi một sticker', p.name || ' sent a sticker', m.title, m.id);
    elsif k = 'spot' then perform push(u, p.name || ' đang chia sẻ vị trí', p.name || ' is sharing their location', m.title, m.id);
    else perform push(u, p.name || ' · ' || m.title, p.name || ' · ' || m.title, body, m.id);
    end if;
  end loop;
  return null;
end $$;

create or replace function public.act_tell(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  f uuid := friend_or_gone(p.id, a->'person');
  k text := case when a->>'kind' in ('sticker', 'spot') then a->>'kind' else 'text' end;
  words text := '';
  la numeric;
  ln numeric;
  answered uuid;
  answering uuid;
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
  select x.id, x.sender into answered, answering from friend_messages x
  where x.id = uuid_or_null(a->'reply') and least(x.sender, x.receiver) = least(p.id, f) and greatest(x.sender, x.receiver) = greatest(p.id, f);
  if (select count(*) from friend_messages where sender = p.id and at > now() - interval '10 seconds') >= 6 then perform nope('too-fast'); end if;
  perform throttle(p.id);
  perform send_friend(p.id, f, words, null, k, la::double precision, ln::double precision);
  if answered is not null then
    update friend_messages set reply_to = answered
    where id = (select id from friend_messages where sender = p.id and receiver = f order by n desc limit 1) and id <> answered;
  end if;
  if answering = f then perform push_friend(f, p.id, p.name || ' đã trả lời bạn', p.name || ' replied to you', case when k = 'sticker' then 'Sticker' when k = 'spot' then '' else words end);
  elsif k = 'sticker' then perform push_friend(f, p.id, p.name || ' gửi một sticker', p.name || ' sent a sticker', '');
  elsif k = 'spot' then perform push_friend(f, p.id, p.name || ' gửi vị trí của mình', p.name || ' sent their location', '');
  else perform push_friend(f, p.id, p.name, p.name, words);
  end if;
  return null;
end $$;

-- Replying is built in now; the wrappers from before are no longer called.
drop function public.say_before_reply(jsonb);
drop function public.tell_before_reply(jsonb);
