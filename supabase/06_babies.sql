-- ============================================================
-- Buenas Migas · 06 · More than one child
--
-- A family could always hold several babies — `babies` never had a
-- ceiling, and meals, consumptions and reactions have carried a
-- `baby_id` since the first release. One thing stood in the way: the
-- introduction history lived on the food itself.
--
-- `foods.status` says «introduced / well tolerated / needs review», and
-- a food belongs to the family. With twins that breaks on day one: one
-- of them tolerates egg and the other reacts to it, and a single row
-- cannot hold both answers. So the history moves out of the food and
-- into `baby_foods`, one row per child and food.
--
-- What stays on the food is what is true about the food: its name,
-- category, picture, allergens, whether the family invented it.
--
-- Run this once in the SQL editor, after 05_recipes.sql.
-- ============================================================

-- ------------------------------------------------------------
-- 1. The history, now of each child
--
-- A missing row means «not introduced». Nobody writes 79 rows per
-- child at the start: a row appears the first time something is eaten
-- or a parent says something about it.
-- ------------------------------------------------------------

create table if not exists baby_foods (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  baby_id uuid not null references babies(id) on delete cascade,
  food_id uuid not null references foods(id) on delete cascade,
  status food_status not null default 'not_introduced',
  first_introduced_at date,
  last_consumed_at date,
  introduced_by uuid references profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (baby_id, food_id)
);

create index if not exists baby_foods_family_idx on baby_foods (family_id, baby_id);
create index if not exists baby_foods_food_idx on baby_foods (food_id);

alter table baby_foods enable row level security;

drop policy if exists baby_foods_all on baby_foods;
create policy baby_foods_all on baby_foods for all to authenticated
  using (family_id = public.my_family_id())
  with check (family_id = public.my_family_id());

do $$
begin
  begin
    alter publication supabase_realtime add table baby_foods;
  exception when duplicate_object then null;
           when undefined_object then null;
  end;
end $$;

-- ------------------------------------------------------------
-- 2. What is already written moves to the child who ate it
--
-- Until today every family had one baby, so every history is theirs:
-- the oldest baby of each family. Only foods that something was ever
-- said about are copied; the rest are «not introduced» by absence.
--
-- The old columns on `foods` are left exactly as they are. The app
-- stops reading them from this release, and they stay for one more as
-- a copy nobody has to trust. Section 6 says how to drop them later.
-- ------------------------------------------------------------

insert into baby_foods (family_id, baby_id, food_id, status,
                        first_introduced_at, last_consumed_at, introduced_by)
select f.family_id, b.id, f.id, f.status,
       f.first_introduced_at, f.last_consumed_at, f.introduced_by
from foods f
join lateral (
  select id from babies where family_id = f.family_id
  order by created_at, id limit 1
) b on true
where f.status <> 'not_introduced'
   or f.first_introduced_at is not null
   or f.last_consumed_at is not null
on conflict (baby_id, food_id) do nothing;

-- ------------------------------------------------------------
-- 3. Four children at most
--
-- Not a technical limit: a ceiling keeps a shared diary a diary. The
-- same reasoning as the six people per family.
-- ------------------------------------------------------------

create or replace function public.baby_limit()
returns int language sql immutable as $$ select 4 $$;

create or replace function public.check_baby_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from babies where family_id = new.family_id) >= baby_limit() then
    raise exception 'too_many_babies';
  end if;
  return new;
end $$;

drop trigger if exists babies_limit on babies;
create trigger babies_limit before insert on babies
  for each row execute function public.check_baby_limit();

-- ------------------------------------------------------------
-- 4. One meal, several children
--
-- A purée is cooked once and eaten by two. The old index allowed a
-- single consumption row per meal and food, which was right when a
-- family had one child and wrong now: each child's plate is their own
-- record, and their own history.
-- ------------------------------------------------------------

drop index if exists consumptions_meal_food_unique;
create unique index if not exists consumptions_meal_food_baby_unique
  on consumptions (meal_id, food_id, baby_id) where meal_id is not null;

-- ------------------------------------------------------------
-- 5. Counting children, for the screen that asks before deleting
-- ------------------------------------------------------------

-- One more column than before, and Postgres will not replace a function
-- whose result changes shape. It goes away and comes back instead.
drop function if exists public.family_contents();

create function public.family_contents()
returns table (meals int, recipes int, foods int, photos int, members int, babies int)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*)::int from meals where family_id = my_family_id()),
    (select count(*)::int from recipes where family_id = my_family_id()),
    (select count(*)::int from foods where family_id = my_family_id() and is_custom),
    (select count(*)::int from (
        select photo_url from meals where family_id = my_family_id() and photo_url is not null
        union all select photo_url from recipes where family_id = my_family_id() and photo_url is not null
        union all select photo_url from reactions where family_id = my_family_id() and photo_url is not null
        union all select image_url from foods where family_id = my_family_id() and image_url is not null
      ) p),
    (select count(*)::int from profiles where family_id = my_family_id()),
    (select count(*)::int from babies where family_id = my_family_id())
$$;

grant execute on function public.family_contents() to authenticated;

-- ------------------------------------------------------------
-- 6. Later, once this has lived a while
--
-- Deleting a child takes their history with them: every table that
-- names a baby does it `on delete cascade`, baby_foods included, so
-- there is nothing to clean up by hand.
--
-- When the columns below have been unread for a release, drop them:
--
--   alter table foods
--     drop column status,
--     drop column first_introduced_at,
--     drop column last_consumed_at,
--     drop column introduced_by;
--
-- Not today. A column that nobody reads costs nothing; a column that
-- somebody still reads and no longer exists costs an evening.
-- ------------------------------------------------------------
