-- A note about you now says which meal it's from, so tapping it opens that table.
-- Only when at least two other people sat there: whoever writes one is told you'll
-- never know who it was, and at a table of two the table alone would give it away.
create or replace function public.act_got_feedback(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.profiles := signed_in();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('notes', to_jsonb(f.notes), 'text', f.text, 'at', ms(f.at))
      || case when (select count(*) from seats s where s.meal = f.meal and s.person <> p.id) >= 2 then jsonb_build_object('meal', f.meal) else '{}' end
      order by f.at desc)
    from (select * from feedback where about = p.id and not apart(p.id, by) order by at desc limit 30) f
  ), '[]');
end $$;
