-- Your list of tables carries each chat's last ten messages rather than one, so the app can say how many are new (up to 9+).
create or replace function public.act_tables(a jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  p public.profiles := signed_in();
  c text := one_of(a->'city', choices('city'));
  open boolean := exists (select 1 from open_cities where city = c);
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  return jsonb_build_object(
    'open', coalesce((
      select jsonb_agg(meal_json(p.id, m) order by m.at) from meals m where m.id in (
        select o.id from meals o
        where o.city = c and o.at > now()
          and (select count(*) from seats s where s.meal = o.id) < o.seats
          and not is_seated(o.id, p.id) and can_see(p.id, o)
        order by o.at limit 60
      )
    ), '[]'),
    'mine', coalesce((
      select jsonb_agg(meal_json(p.id, m, 10) order by m.at) from meals m
      where is_seated(m.id, p.id)
        or (m.at > now() and exists (select 1 from asks x where x.meal = m.id and (x.person = p.id or x.plus = p.id) and x.state <> 'declined') and can_see(p.id, m))
    ), '[]'),
    'tonight', (
      select jsonb_build_object('tables', count(*), 'people', coalesce(sum((select count(*) from seats s where s.meal = m.id)), 0))
      from meals m where m.city = c and (m.at at time zone 'Asia/Ho_Chi_Minh')::date = today and m.at + m.mins * interval '1 minute' > now() and can_see(p.id, m)
    ),
    'cityOpen', open,
    'waiting', case when open then 0 else (select count(*) from profiles where city = c and banned_at is null) end
  );
end $$;
