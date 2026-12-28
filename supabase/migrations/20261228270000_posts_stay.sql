-- A post stays until its author takes it down; only a story is gone after a day.
-- Mirrors storyFor, stories and search in shared/core.ts. Each function is the newest version of itself.

-- No more end date a week after the meal.
create or replace function public.story_visible(s public.stories, who uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select (not s.is_story or now() <= s.at + interval '24 hours')
  and exists (
    select 1 from meals m where m.id = s.meal
      and (not m.women_only or (select gender from profiles where id = who) = 'woman' or is_seated(m.id, who))
  )
  and not exists (select 1 from story_hides where story = s.id)
  and (select count(*) from story_reports where story = s.id) < 3
  and not exists (select 1 from story_reports where story = s.id and person = who)
  and not apart(who, s.author)
  and not exists (select 1 from profiles where id = s.author and banned_at is not null)
$$;

-- Only old stories are cleared away.
create or replace function public.tidy() RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  delete from messages x using meals m where m.id = x.meal and m.at < now() - m.mins * interval '1 minute' - interval '7 days';
  delete from asks x using meals m where m.id = x.meal and m.at < now() - m.mins * interval '1 minute' - interval '7 days';
  update meals set address = '' where address <> '' and at < now() - mins * interval '1 minute' - interval '7 days';
  update meals set lat = null, lng = null where lat is not null and at < now() - mins * interval '1 minute' - interval '7 days';
  delete from spots x using meals m where m.id = x.meal and m.at < now() - m.mins * interval '1 minute';
  delete from stories where is_story and at < now() - interval '9 days';
  delete from usage where minute < now() - interval '10 minutes';
  delete from google_usage where day < (now() at time zone 'Asia/Ho_Chi_Minh')::date - 2;
$$;

-- Every story that's still up, and the newest posts.
create or replace function public.act_stories(a jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  p public.profiles := signed_in();
  c text := one_of(a->'city', choices('city'));
begin
  return coalesce((
    select jsonb_agg(story_json(p.id, s) order by s.at desc) from (
      (select s.* from stories s join meals m on m.id = s.meal
        where m.city = c and s.is_story and s.at > now() - interval '1 day' and story_visible(s, p.id))
      union all
      (select s.* from stories s join meals m on m.id = s.meal
        where m.city = c and not s.is_story and story_visible(s, p.id)
        order by s.at desc limit 60)
    ) s
  ), '[]');
end $$;

-- With nothing typed, the topics are this week's; a search looks through every post.
create or replace function public.act_search(a jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  p public.profiles := signed_in();
  c text := one_of(a->'city', choices('city'));
  q text := lower(left(btrim(coalesce(a->>'q', '')), 60));
  kind text := case when left(q, 1) in ('#', '@') then left(q, 1) else '' end;
  w text := fold_vi(regexp_replace(q, '^[#@]', ''));
  tags jsonb;
  posts jsonb;
  people jsonb;
begin
  perform throttle(p.id);
  select coalesce(jsonb_agg(jsonb_build_object('tag', tag, 'posts', n) order by n desc, tag), '[]') into tags from (
    select h as tag, count(*) as n
    from stories s join meals m on m.id = s.meal cross join lateral unnest(hashtags(s.caption)) h
    where m.city = c and not s.is_story and story_visible(s, p.id) and strpos(fold_vi(h), w) = 1
      and (w <> '' or s.at > now() - interval '7 days')
    group by h order by count(*) desc, h limit 10
  ) x;
  if w = '' then return jsonb_build_object('posts', '[]'::jsonb, 'people', '[]'::jsonb, 'tags', tags); end if;
  select coalesce(jsonb_agg(person_json(u.id) order by u.username), '[]') into people from (
    select pr.id, pr.username from profiles pr
    where kind <> '#' and pr.banned_at is null and (pr.id = p.id or not apart(p.id, pr.id))
      and case when kind = '@' then strpos(pr.username, w) = 1 else strpos(pr.username, w) > 0 or strpos(fold_vi(pr.name), w) > 0 end
    order by pr.username limit 30
  ) u;
  select coalesce(jsonb_agg(story_json(p.id, s) order by s.at desc), '[]') into posts from (
    select s.* from stories s join meals m on m.id = s.meal join profiles pr on pr.id = s.author
    where m.city = c and not s.is_story and story_visible(s, p.id) and case
      when kind = '#' then exists (select 1 from unnest(hashtags(s.caption)) h where strpos(fold_vi(h), w) = 1)
      when kind = '@' then strpos(pr.username, w) = 1
      else strpos(fold_vi(s.caption), w) > 0 or strpos(fold_vi(m.title), w) > 0 or strpos(pr.username, w) > 0 or strpos(fold_vi(pr.name), w) > 0
    end
    order by s.at desc limit 60
  ) s;
  return jsonb_build_object('posts', posts, 'people', people, 'tags', tags);
end $$;
