-- Having a seat already means you're coming, so the app no longer asks. The day before is a reminder, not a question.
create or replace function public.remind_before_after() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  m public.meals;
  u uuid;
begin
  for m in select * from meals where not reminded_day and at <= now() + interval '24 hours' and at > now() + interval '2 hours' loop
    update meals set reminded_day = true where id = m.id;
    foreach u in array array(select person from seats where meal = m.id and confirmed_at is null) loop
      perform push(u, 'Mai ăn nha!', 'Your meal is tomorrow', m.title, m.id);
    end loop;
  end loop;
  for m in select * from meals where not reminded_soon and at <= now() + interval '2 hours' and at > now() loop
    update meals set reminded_soon = true, reminded_day = true where id = m.id;
    foreach u in array array(select person from seats where meal = m.id) loop
      perform push(u, '2 tiếng nữa là ăn rồi', 'Two hours to go', m.title || ' · ' || m.place, m.id);
    end loop;
  end loop;
end $$;
