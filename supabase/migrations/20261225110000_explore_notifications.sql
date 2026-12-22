-- Explore notifications: likes, replies, mentions and comment likes now open the
-- post they're about; food friends hear when you post; comments can be reported.

-- A push that opens a post's thread when tapped.
create function public.push_story(who uuid, vi text, en text, body text, story uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', token, 'sound', 'default',
    'title', case when lang = 'en' then en else vi end,
    'body', body,
    'data', jsonb_build_object('story', story)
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
revoke all on function public.push_story(uuid, text, text, text, uuid) from public, anon, authenticated;

-- Posting: the table hears as before, and now food friends who can see it do too.
create or replace function public.act_post(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := at_meal(p.id, a->'id');
  photo text := clean(a->'photo', 1, 400);
  caption text := '';
  new_id uuid;
  st public.stories;
  u uuid;
begin
  perform throttle(p.id);
  if now() < m.at or now() > m.at + interval '26 hours' then perform nope('past'); end if;
  if split_part(photo, '/', 1) <> p.id::text then perform nope('bad-input'); end if;
  if exists (select 1 from stories where meal = m.id and author = p.id) then perform nope('bad-input'); end if;
  if a->'caption' is not null and a->>'caption' <> '' then caption := tidy_words(clean(a->'caption', 0, 200)); end if;
  insert into stories (meal, author, photo, caption) values (m.id, p.id, photo, caption) returning id into new_id;
  select * into st from stories where id = new_id;
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    perform push(u, p.name || ' vừa đăng ảnh bữa ăn', p.name || ' posted your meal', m.title, m.id);
  end loop;
  -- Food friends who weren't at the table, and can see the post.
  for u in
    select distinct g.whom from again g
    where g.by = p.id and are_friends(p.id, g.whom) and not apart(p.id, g.whom)
      and not exists (select 1 from seats x where x.meal = m.id and x.person = g.whom)
  loop
    continue when not story_visible(st, u);
    perform push_story(u, p.name || ' vừa đăng tin mới', p.name || ' posted a story', coalesce(nullif(caption, ''), m.title), new_id);
  end loop;
  return jsonb_build_object('id', new_id);
end $$;

create or replace function public.act_react(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
  is_first boolean := not exists (select 1 from story_reactions where story = s.id);
begin
  perform throttle(p.id);
  if a->'reaction' is null or a->'reaction' = 'null'::jsonb then
    delete from story_reactions where story = s.id and person = p.id;
    return null;
  end if;
  insert into story_reactions (story, person, reaction) values (s.id, p.id, one_of(a->'reaction', choices('reaction')))
  on conflict (story, person) do update set reaction = excluded.reaction;
  -- The first reaction is worth a nudge; the rest wait for the next visit.
  if is_first and s.author <> p.id then
    perform push_story(s.author, p.name || ' thích ảnh bữa ăn của bạn', p.name || ' liked your meal photo', '', s.id);
  end if;
  return null;
end $$;

create or replace function public.act_reply(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  s public.stories := find_story(p.id, a->'story');
  body text;
  new_id uuid;
  u uuid;
  told uuid[] := '{}';
begin
  perform throttle(p.id);
  if apart(p.id, s.author) then perform nope('gone'); end if;
  body := tidy_words(clean(a->'text', 1, 300));
  if (select count(*) from story_replies where story = s.id and by = p.id and at > now() - interval '10 seconds') >= 3 then perform nope('too-fast'); end if;
  if (select count(*) from story_replies where story = s.id) >= 200 then perform nope('too-many'); end if;
  insert into story_replies (story, by, text) values (s.id, p.id, body) returning id into new_id;
  if jsonb_typeof(a->'mentions') = 'array' then
    for u in select uuid_or_null(x) from jsonb_array_elements(a->'mentions') x loop
      continue when u is null or u = any (told) or not (u = any (thread_people(p.id, s))) or not story_visible(s, u);
      told := told || u;
      perform push_story(u, p.name || ' nhắc đến bạn', p.name || ' mentioned you', body, s.id);
    end loop;
  end if;
  if s.author <> p.id and not (s.author = any (told)) then
    perform push_story(s.author, p.name || ' trả lời ảnh của bạn', p.name || ' replied to your post', body, s.id);
  end if;
  return jsonb_build_object('id', new_id);
end $$;

create or replace function public.act_react_reply(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
  rid uuid;
  writer uuid;
  words text;
  is_first boolean;
begin
  if apart(p.id, s.author) then perform nope('gone'); end if;
  perform throttle(p.id);
  select x.id, x.by, x.text into rid, writer, words from story_replies x where x.id = uuid_or_null(a->'reply') and x.story = s.id;
  if not found or apart(p.id, writer) then perform nope('gone'); end if;
  if a->'reaction' is null or a->'reaction' = 'null'::jsonb then
    delete from reply_reactions where reply = rid and person = p.id;
    return null;
  end if;
  is_first := not exists (select 1 from reply_reactions where reply = rid);
  insert into reply_reactions (reply, person, reaction) values (rid, p.id, one_of(a->'reaction', choices('reaction')))
  on conflict (reply, person) do update set reaction = excluded.reaction;
  -- Only the first is worth a nudge, as on a post.
  if is_first and writer <> p.id then
    perform push_story(writer, p.name || ' thích bình luận của bạn', p.name || ' liked your comment', words, s.id);
  end if;
  return null;
end $$;

-- Reporting someone else's comment: it goes to the moderators' reports with the words that were said.
create function public.act_report_reply(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
  m public.meals;
  writer uuid;
  words text;
begin
  perform throttle(p.id);
  select x.by, x.text into writer, words from story_replies x where x.id = uuid_or_null(a->'reply') and x.story = s.id;
  if not found then perform nope('gone'); end if;
  if writer = p.id then perform nope('bad-input'); end if;
  select * into m from meals where id = s.meal;
  insert into reports (by, about, about_name, about_phone, meal, meal_title, why, story)
  values (p.id, writer, (select name from profiles where id = writer), (select phone from auth.users where id = writer), m.id, m.title,
    'Comment: “' || words || '” · ' || clean(a->'why', 1, 500), s.id);
  return null;
end $$;
revoke all on function public.act_report_reply(jsonb) from public, anon;
grant execute on function public.act_report_reply(jsonb) to authenticated;
