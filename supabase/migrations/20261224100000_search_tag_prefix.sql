-- Tag search matches the start of a tag, so typing #lau already finds #lẩuthái.
-- "#tag" finds posts with a hashtag starting so (#lau finds #lẩuthái), "@name" people by username and their posts,
-- anything else captions, table titles, names and usernames. With nothing typed: the top hashtags.
create or replace function public.act_search(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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
    where m.city = c and story_visible(s, p.id) and strpos(fold_vi(h), w) = 1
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
    where m.city = c and story_visible(s, p.id) and case
      when kind = '#' then exists (select 1 from unnest(hashtags(s.caption)) h where strpos(fold_vi(h), w) = 1)
      when kind = '@' then strpos(pr.username, w) = 1
      else strpos(fold_vi(s.caption), w) > 0 or strpos(fold_vi(m.title), w) > 0 or strpos(pr.username, w) > 0 or strpos(fold_vi(pr.name), w) > 0
    end
    order by s.at desc limit 60
  ) s;
  return jsonb_build_object('posts', posts, 'people', people, 'tags', tags);
end $$;
