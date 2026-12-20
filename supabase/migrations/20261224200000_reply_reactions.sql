-- Reactions on comments. Mirrors shared/core.ts.

create table public.reply_reactions (
  reply uuid not null references public.story_replies on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  reaction text not null check (reaction = any (public.choices('reaction'))),
  primary key (reply, person)
);
create index on public.reply_reactions (person);
alter table public.reply_reactions enable row level security;
revoke all on public.reply_reactions from anon, authenticated;

create function public.act_react_reply(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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
    perform push(writer, p.name || ' thích bình luận của bạn', p.name || ' liked your comment', words, null);
  end if;
  return null;
end $$;

create or replace function public.act_thread(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := signed_in();
  s public.stories := find_story(p.id, a->'story');
begin
  if apart(p.id, s.author) then perform nope('gone'); end if;
  return jsonb_build_object(
    'story', story_json(p.id, s),
    'replies', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'text', r.text, 'at', ms(r.at), 'author', person_json(r.by), 'mine', r.by = p.id,
        'reactions', coalesce((select jsonb_object_agg(k.reaction, k.n) from (select reaction, count(*) n from reply_reactions where reply = r.id group by reaction) k), '{}'),
        'reacted', (select reaction from reply_reactions where reply = r.id and person = p.id)
      ) order by r.at)
      from story_replies r join profiles x on x.id = r.by
      where r.story = s.id and x.banned_at is null and not apart(p.id, r.by)
    ), '[]'),
    'people', coalesce((select jsonb_agg(person_json(x)) from unnest(thread_people(p.id, s)) x), '[]')
  );
end $$;

revoke all on function public.act_react_reply(jsonb), public.act_thread(jsonb) from public, anon;
grant execute on function public.act_react_reply(jsonb), public.act_thread(jsonb) to authenticated;
