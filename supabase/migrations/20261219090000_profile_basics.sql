-- Deeper, Hinge-style profiles: a basics strip (hometown, star sign, MBTI,
-- chilli, drinks), "this or that" picks, and 24 prompts to choose from instead
-- of 12. The same rules are in shared/core.ts and must change together.

alter table public.profiles
  add column home text not null default '',
  add column sign text not null default '',
  add column mbti text not null default '',
  add column spice int not null default 0 check (spice between 0 and 3),
  add column drinks int not null default 0 check (drinks between 0 and 3),
  add column picks jsonb not null default '[]';

create or replace function public.person_json(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with done as (
    select s.meal,
      (select count(*) from seats x where x.meal = s.meal) as n,
      (select count(*) from thanks t where t.meal = s.meal and t.whom = p and t.sticker = 'absent') as missed
    from seats s join meals m on m.id = s.meal
    where s.person = p and now() >= m.at + interval '2 hours'
  ), counted as (
    select *, (missed >= least(2, n - 1) and missed * 2 >= n - 1) as no_show from done where n >= 2
  )
  select
    case when pr.id is null then
      jsonb_build_object('id', coalesce(p::text, ''), 'name', '…', 'mascot', 'koala', 'color', 'blue', 'birthYear', 2000,
        'foods', '[]'::jsonb, 'diets', '[]'::jsonb, 'talk', 2, 'languages', '[]'::jsonb, 'prompts', '[]'::jsonb, 'work', '', 'lateCancels', 0,
        'home', '', 'sign', '', 'mbti', '', 'spice', 0, 'drinks', 0, 'picks', '[]'::jsonb)
    else
      jsonb_build_object('id', pr.id, 'name', pr.name, 'mascot', pr.mascot, 'color', pr.color, 'birthYear', pr.birth_year,
        'foods', to_jsonb(pr.foods), 'diets', to_jsonb(pr.diets), 'talk', pr.talk,
        'languages', to_jsonb(pr.languages), 'prompts', pr.prompts, 'work', pr.work, 'lateCancels', pr.cancels,
        'home', pr.home, 'sign', pr.sign, 'mbti', pr.mbti, 'spice', pr.spice, 'drinks', pr.drinks, 'picks', pr.picks)
    end || jsonb_build_object(
      'meals', (select count(*) from counted where not no_show),
      'absent', (select count(*) from counted where no_show),
      'stickers', coalesce((
        select jsonb_object_agg(sticker, c) from (
          select t.sticker, count(*) as c from thanks t join counted on counted.meal = t.meal
          where t.whom = p and t.sticker <> 'absent' group by t.sticker
        ) x
      ), '{}'::jsonb)
    )
  from (select 1) as one left join profiles pr on pr.id = p
$$;

create or replace function public.act_save(a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  old public.profiles;
  year int := extract(year from now() at time zone 'Asia/Ho_Chi_Minh');
  born int;
  g text;
  c text;
  langs text[];
  prompts jsonb := '[]';
  picks jsonb := '[]';
  x jsonb;
  w text := '';
  h text := '';
  zs text := '';
  mb text := '';
  sp int := 0;
  dr int := 0;
begin
  if me is null then perform nope('sign-in'); end if;
  if exists (select 1 from banned_phones b join auth.users u on u.phone = b.phone where u.id = me) then perform nope('banned'); end if;
  select * into old from profiles where id = me;
  if old.banned_at is not null then perform nope('banned'); end if;
  perform throttle(me);
  born := whole(a->'birthYear', 1930, year);
  -- Only the year is asked, so wait until the birthday has surely passed.
  if year - born < 19 then perform nope('too-young'); end if;
  if jsonb_typeof(a->'prompts') is distinct from 'array' or jsonb_array_length(a->'prompts') > 3 then perform nope('bad-input'); end if;
  for x in select * from jsonb_array_elements(a->'prompts') loop
    prompts := prompts || jsonb_build_object('q', whole(x->'q', 0, 23), 'a', tidy_words(clean(x->'a', 1, 120)));
  end loop;
  if (select count(distinct e->>'q') from jsonb_array_elements(prompts) e) <> jsonb_array_length(prompts) then perform nope('bad-input'); end if;
  langs := some_of(a->'languages', choices('language'));
  if cardinality(langs) = 0 then perform nope('bad-input'); end if;
  if a->'work' is not null and a->>'work' <> '' then w := tidy_words(clean(a->'work', 0, 40)); end if;
  -- The basics. Apps from before them leave them out, which keeps them empty.
  if a->'home' is not null and a->>'home' <> '' then h := tidy_words(clean(a->'home', 1, 30)); end if;
  if a->'sign' is not null and a->>'sign' <> '' then
    zs := one_of(a->'sign', array['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces']);
  end if;
  if a->'mbti' is not null and a->>'mbti' <> '' then
    mb := one_of(a->'mbti', array['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP']);
  end if;
  if a->'spice' is not null then sp := whole(a->'spice', 0, 3); end if;
  if a->'drinks' is not null then dr := whole(a->'drinks', 0, 3); end if;
  if a->'picks' is not null then
    if jsonb_typeof(a->'picks') <> 'array' or jsonb_array_length(a->'picks') > 8 then perform nope('bad-input'); end if;
    for x in select * from jsonb_array_elements(a->'picks') loop
      picks := picks || jsonb_build_object('q', whole(x->'q', 0, 7), 'a', whole(x->'a', 0, 1));
    end loop;
    if (select count(distinct e->>'q') from jsonb_array_elements(picks) e) <> jsonb_array_length(picks) then perform nope('bad-input'); end if;
  end if;
  g := one_of(a->'gender', choices('gender'));
  -- Women-only tables rely on this answer, so it can't be switched later.
  if old.id is not null and old.gender <> g then perform nope('bad-input'); end if;
  if old.id is null and a->'agreed' is distinct from 'true'::jsonb then perform nope('agree-first'); end if;
  c := one_of(a->'city', choices('city'));
  if jsonb_typeof(a->'talk') is distinct from 'number' or not (a->>'talk') in ('1', '2', '3') then perform nope('bad-input'); end if;
  insert into profiles (id, name, mascot, color, birth_year, gender, city, foods, diets, talk, languages, prompts, work,
    home, sign, mbti, spice, drinks, picks, agreed_at)
  values (me, clean(a->'name', 1, 20), one_of(a->'mascot', choices('mascot')), one_of(a->'color', choices('color')),
    born, g, c, some_of(a->'foods', choices('dish')), some_of(a->'diets', choices('diet')), (a->>'talk')::int, langs, prompts, w,
    h, zs, mb, sp, dr, picks, now())
  on conflict (id) do update set
    name = excluded.name, mascot = excluded.mascot, color = excluded.color, birth_year = excluded.birth_year,
    city = excluded.city, foods = excluded.foods, diets = excluded.diets, talk = excluded.talk,
    languages = excluded.languages, prompts = excluded.prompts, work = excluded.work,
    home = excluded.home, sign = excluded.sign, mbti = excluded.mbti, spice = excluded.spice, drinks = excluded.drinks, picks = excluded.picks,
    updated_at = now();
  perform ping(array(select distinct s2.person from seats s1 join seats s2 on s2.meal = s1.meal where s1.person = me and s2.person <> me));
  return null;
end $$;
