-- Following hosts is gone: no more follows, and no more "just opened a table" pushes because of one.

drop trigger tell_followers on public.meals;
drop function public.tell_followers();
drop trigger unfollow_on_block on public.blocks;
drop function public.unfollow_on_block();

-- The layer that added "followed" to a table keeps its other job: nobody is asked to thank someone they've blocked.
create or replace function public.meal_json_before_album(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare base jsonb := meal_json_before_follows(who, m, chat_last);
begin
  return base || jsonb_build_object(
    'toThank', coalesce((select jsonb_agg(v) from jsonb_array_elements(base->'toThank') v where not apart(who, (v #>> '{}')::uuid)), '[]')
  );
end $$;

-- App builds up to 7 read these two and call act_follow, so they get empty answers rather than a crash.
create or replace function public.me_before_rules(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return me_before_follows(a) || '{"following": [], "followers": 0}'::jsonb;
end $$;
create or replace function public.act_follow(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform signed_in();
  return null;
end $$;

drop table public.follows;
