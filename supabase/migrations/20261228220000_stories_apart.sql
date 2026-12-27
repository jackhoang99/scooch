-- A photo from a meal is now either a post (in the feed for a week, one per person per meal) or
-- a story (in the row of faces for 24 hours, up to ten per person per meal). Everything already
-- up, and everything sent by an app that doesn't say, is a post. Mirrors shared/core.ts.

alter table public.stories add column is_story boolean not null default false;
alter table public.stories drop constraint stories_meal_author_key;
create unique index stories_one_post on public.stories (meal, author) where not is_story;
create index stories_meal_author on public.stories (meal, author);

create or replace function public.story_visible(s public.stories, who uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select (not s.is_story or now() <= s.at + interval '24 hours')
  and exists (
    select 1 from meals m where m.id = s.meal
      and now() <= m.at + interval '7 days'
      and (not m.women_only or (select gender from profiles where id = who) = 'woman' or is_seated(m.id, who))
  )
  and not exists (select 1 from story_hides where story = s.id)
  and (select count(*) from story_reports where story = s.id) < 3
  and not exists (select 1 from story_reports where story = s.id and person = who)
  and not apart(who, s.author)
  and not exists (select 1 from profiles where id = s.author and banned_at is not null)
$$;

create or replace function public.story_json(who uuid, s public.stories) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select story_json_before_replies(who, s) || jsonb_build_object('replies', reply_count(who, s.id), 'kind', case when s.is_story then 'story' else 'post' end)
$$;

create or replace function public.act_post(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  m public.meals := at_meal(p.id, a->'id');
  photo text := clean(a->'photo', 1, 400);
  caption text := '';
  story boolean := coalesce(a->>'kind', 'post') = 'story';
  had int;
  new_id uuid;
  st public.stories;
  u uuid;
begin
  perform throttle(p.id);
  if coalesce(a->>'kind', 'post') not in ('post', 'story') then perform nope('bad-input'); end if;
  if now() < m.at then perform nope('past'); end if;
  if now() >= m.at + m.mins * interval '1 minute' then perform nope('meal-over'); end if;
  if split_part(photo, '/', 1) <> p.id::text then perform nope('bad-input'); end if;
  select count(*) into had from stories where meal = m.id and author = p.id and is_story = story;
  if had >= (case when story then 10 else 1 end) then perform nope('bad-input'); end if;
  if a->'caption' is not null and a->>'caption' <> '' then caption := tidy_words(clean(a->'caption', 0, 200)); end if;
  insert into stories (meal, author, photo, caption, is_story) values (m.id, p.id, photo, caption, story) returning id into new_id;
  -- People hear about your first story from a meal, not every one after it.
  if had > 0 then return jsonb_build_object('id', new_id); end if;
  select * into st from stories where id = new_id;
  foreach u in array array(select person from seats where meal = m.id and person <> p.id) loop
    if story then perform push(u, p.name || ' vừa đăng tin từ bữa ăn', p.name || ' added a story from your meal', m.title, m.id);
    else perform push(u, p.name || ' vừa đăng ảnh bữa ăn', p.name || ' posted your meal', m.title, m.id); end if;
  end loop;
  -- Food friends who weren't at the table, and can see it.
  for u in
    select distinct g.whom from again g
    where g.by = p.id and are_friends(p.id, g.whom) and not apart(p.id, g.whom)
      and not exists (select 1 from seats x where x.meal = m.id and x.person = g.whom)
  loop
    continue when not story_visible(st, u);
    if story then perform push_story(u, p.name || ' vừa đăng tin mới', p.name || ' added to their story', coalesce(nullif(caption, ''), m.title), new_id);
    else perform push_story(u, p.name || ' vừa đăng bài mới', p.name || ' posted a meal', coalesce(nullif(caption, ''), m.title), new_id); end if;
  end loop;
  return jsonb_build_object('id', new_id);
end $$;

-- Search and its hashtags are about posts.
do $$
declare
  src text := pg_get_functiondef('public.act_search(jsonb)'::regprocedure);
  was text := src;
begin
  src := replace(src, 'story_visible(s, p.id)', 'not s.is_story and story_visible(s, p.id)');
  if src = was then raise exception 'act_search has changed: nothing to replace'; end if;
  execute src;
end $$;
