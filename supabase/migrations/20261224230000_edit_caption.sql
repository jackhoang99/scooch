-- Change the words on your own post. Mirrors shared/core.ts.

create function public.act_caption(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  p public.profiles := active();
  s public.stories := find_story(p.id, a->'story');
  words text := '';
begin
  if s.author <> p.id then perform nope('not-yours'); end if;
  perform throttle(p.id);
  if a->'caption' is distinct from '""'::jsonb then words := tidy_words(clean(a->'caption', 0, 200)); end if;
  update stories set caption = words where id = s.id;
  return null;
end $$;

revoke all on function public.act_caption(jsonb) from public, anon;
grant execute on function public.act_caption(jsonb) to authenticated;
