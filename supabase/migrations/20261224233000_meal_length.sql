-- The host says how long the meal will be. Mirrors shared/core.ts.

alter table public.meals add column mins int not null default 120 check (mins in (60, 90, 120, 180, 240));

-- Every rule about "after the meal" used a fixed two hours. Rewrite each function to use the table's own length.
do $$
declare
  f record;
  src text;
begin
  for f in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prosrc ~ 'interval ''(2|26) hours''' loop
    src := pg_get_functiondef(f.oid);
    src := replace(src, 'm.at + interval ''2 hours''', 'm.at + m.mins * interval ''1 minute''');
    -- A photo used to be fine until a day after the meal. Now it has to go up while the meal is on.
    src := replace(src, 'if now() < m.at or now() > m.at + interval ''26 hours'' then perform nope(''past''); end if;',
      'if now() < m.at then perform nope(''past''); end if; if now() >= m.at + m.mins * interval ''1 minute'' then perform nope(''meal-over''); end if;');
    src := replace(src, 'm.at < now() - interval ''2 hours''', 'm.at < now() - m.mins * interval ''1 minute''');
    src := replace(src, ' and at < now() - interval ''2 hours''', ' and at < now() - mins * interval ''1 minute''');
    src := replace(src, 'at = now() - interval ''2 hours''', 'at = now() - mins * interval ''1 minute''');
    execute src;
  end loop;
end $$;

alter function public.meal_json(uuid, public.meals, int) rename to meal_json_before_mins;
create function public.meal_json(who uuid, m public.meals, chat_last int default 300) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  return meal_json_before_mins(who, m, chat_last) || jsonb_build_object('mins', m.mins);
end $$;

-- A length the app offers, or an error.
create function public.meal_length(x jsonb) returns int language plpgsql immutable set search_path = public, pg_temp as $$
begin
  if x::text not in ('60', '90', '120', '180', '240') then perform nope('bad-input'); end if;
  return x::text::int;
end $$;

alter function public.act_host(jsonb) rename to host_before_mins;
create function public.act_host(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  n int := case when a ? 'mins' then meal_length(a->'mins') else 120 end;
  r jsonb := host_before_mins(a);
begin
  if n <> 120 then update meals set mins = n where id = (r->>'id')::uuid; end if;
  return r;
end $$;

-- Like the time, the length only moves while nobody else has a seat.
alter function public.act_edit(jsonb) rename to edit_before_mins;
create function public.act_edit(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r jsonb := edit_before_mins(a);
  m public.meals;
  n int;
begin
  if a ? 'mins' then
    n := meal_length(a->'mins');
    select * into m from meals where id = (a->>'id')::uuid;
    if n <> m.mins then
      if (select count(*) from seats where meal = m.id) > 1 then perform nope('bad-input'); end if;
      update meals set mins = n where id = m.id;
    end if;
  end if;
  return r;
end $$;

revoke all on function public.meal_json(uuid, public.meals, int), public.meal_json_before_mins(uuid, public.meals, int), public.meal_length(jsonb),
  public.host_before_mins(jsonb), public.edit_before_mins(jsonb), public.act_host(jsonb), public.act_edit(jsonb) from public, anon, authenticated;
grant execute on function public.act_host(jsonb), public.act_edit(jsonb) to authenticated;
