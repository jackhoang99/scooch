-- A table nobody has joined an hour before the meal closes by itself, and being tagged in a table's chat says so.
-- Mirrors tidy, BY_ITSELF and quick in shared/core.ts, and src/tags.ts.

-- Planned with less than an hour to go: only friends the host invites can come, so it never closes for being empty.
alter table public.meals add column quick boolean not null default false;
update public.meals set quick = true where at - created_at < interval '1 hour' or (at > now() and at - now() < interval '1 hour');

create function public.mark_quick() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' or new.at is distinct from old.at then new.quick := new.at - now() < interval '1 hour'; end if;
  return new;
end $$;
create trigger mark_quick before insert or update of at on public.meals for each row execute function public.mark_quick();

create function public.close_empty_tables() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  m public.meals;
  them uuid[];
  closed boolean := false;
begin
  for m in
    select * from meals x
    where not x.quick and x.at > now() and x.at - now() <= interval '1 hour'
      and (select count(*) from seats s where s.meal = x.id) <= 1
    for update skip locked
  loop
    -- Someone may have been let in while this waited for the row.
    if (select count(*) from seats where meal = m.id) > 1 then continue; end if;
    them := everyone_at(m.id);
    -- 'Scooch' as the name is how the app knows nobody called it off.
    perform call_off(m, 'Scooch', 'too-few', '');
    if m.host is not null then
      insert into cancel_notices (person, title, meal_at, host_name, reason) values (m.host, m.title, m.at, 'Scooch', 'too-few');
      perform push(m.host, 'Chưa ai vào nên bàn đã tự huỷ', 'Nobody joined, so your table was called off', m.title, null);
    end if;
    perform ping(them);
    closed := true;
  end loop;
  if closed then perform ping_everyone(); end if;
end $$;
select cron.schedule('scooch-close-empty', '* * * * *', 'select public.close_empty_tables()');

-- The newest version of itself. Being tagged beats being answered: one push a message.
create or replace function public.act_say(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  m public.meals := at_meal(p.id, a->'id');
  k text := case when a->>'kind' in ('card', 'sticker', 'spot') then a->>'kind' else 'text' end;
  raw text;
  body text;
  shown text;
  f text;
  u uuid;
  answered uuid;
  answering uuid;
  tagged uuid[] := '{}';
  q record;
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
  -- "@username" for someone at the table tags them, and the push reads it as their name.
  shown := body;
  if k = 'text' then
    for q in select s.person, x.name, '(^|[^[:alnum:]_])@' || replace(x.username, '.', '\.') || '(?![a-z0-9_]|\.+[a-z0-9_])' as tag
      from seats s join profiles x on x.id = s.person where s.meal = m.id and x.username is not null loop
      if body ~* q.tag then
        tagged := tagged || q.person;
        shown := regexp_replace(shown, q.tag, '\1@' || replace(q.name, '\', '\\'), 'gi');
      end if;
    end loop;
  end if;
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    if u = any(tagged) then
      perform push(u, p.name || ' nhắc tới bạn · ' || m.title, p.name || ' tagged you · ' || m.title, shown, m.id);
    elsif u = answering then
      perform push(u, p.name || ' đã trả lời bạn · ' || m.title, p.name || ' replied to you · ' || m.title,
        case when k = 'sticker' then 'Sticker' else shown end, m.id);
    elsif k = 'sticker' then perform push(u, p.name || ' gửi một sticker', p.name || ' sent a sticker', m.title, m.id);
    elsif k = 'spot' then perform push(u, p.name || ' đang chia sẻ vị trí', p.name || ' is sharing their location', m.title, m.id);
    else perform push(u, p.name || ' · ' || m.title, p.name || ' · ' || m.title, shown, m.id);
    end if;
  end loop;
  return null;
end $$;

revoke all on function public.mark_quick(), public.close_empty_tables() from public, anon, authenticated;
revoke all on function public.act_say(jsonb) from public, anon;
grant execute on function public.act_say(jsonb) to authenticated;
