-- ============================================================
-- Buenas Migas — schema
-- Run this in the Supabase SQL editor (Project -> SQL -> New query).
-- Safe to re-run.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- enums ----------
do $$ begin
  create type food_category as enum
    ('fruits','vegetables','grains','meat','fish','eggs','legumes','dairy','other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type food_status as enum
    ('not_introduced','introduced','well_tolerated','needs_review');
exception when duplicate_object then null; end $$;

do $$ begin
  create type meal_type as enum ('breakfast','lunch','snack','dinner');
exception when duplicate_object then null; end $$;

do $$ begin
  create type meal_status as enum ('planned','completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type item_kind as enum ('planned','actual');
exception when duplicate_object then null; end $$;

-- ---------- core ----------
create table if not exists families (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Family',
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid references families(id) on delete cascade,
  display_name text not null default '',
  email text,
  locale text not null default 'es',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists babies (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  name text not null default 'Baby',
  birth_date date,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists foods (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  name_en text not null,
  name_es text not null,
  category food_category not null default 'other',
  -- One note per language, like the name. `description` is the old single
  -- column, kept only so an older copy of the app on a phone still works.
  description text,
  description_en text,
  description_es text,
  tags text[] not null default '{}',
  image_url text,
  status food_status not null default 'not_introduced',
  first_introduced_at date,
  last_consumed_at date,
  is_custom boolean not null default false,
  created_by uuid references profiles(id) on delete set null,
  introduced_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists foods_family_name_unique
  on foods (family_id, lower(name_en));
create index if not exists foods_family_idx on foods (family_id, category);

create table if not exists recipes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  name text not null,
  description text,
  instructions text,
  prep_minutes int,
  category text not null default 'other',
  notes text,
  photo_url text,
  is_favorite boolean not null default false,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists recipes_family_idx on recipes (family_id);

create table if not exists recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  food_id uuid not null references foods(id) on delete cascade,
  quantity text,
  position int not null default 0,
  unique (recipe_id, food_id)
);

create table if not exists meals (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  baby_id uuid references babies(id) on delete cascade,
  date date not null,
  meal_type meal_type not null,
  name text not null default '',
  status meal_status not null default 'planned',
  recipe_id uuid references recipes(id) on delete set null,
  notes text,
  photo_url text,
  observations text,
  rating smallint check (rating between 1 and 5),
  completed_at timestamptz,
  created_by uuid references profiles(id) on delete set null,
  completed_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists meals_family_date_idx on meals (family_id, date);

create table if not exists meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references meals(id) on delete cascade,
  food_id uuid not null references foods(id) on delete cascade,
  kind item_kind not null default 'planned',
  quantity text,
  unique (meal_id, food_id, kind)
);
create index if not exists meal_items_meal_idx on meal_items (meal_id);

create table if not exists consumptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  food_id uuid not null references foods(id) on delete cascade,
  baby_id uuid references babies(id) on delete cascade,
  meal_id uuid references meals(id) on delete cascade,
  date date not null default current_date,
  preparation text,
  texture text,
  notes text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists consumptions_food_idx on consumptions (food_id, date desc);
create unique index if not exists consumptions_meal_food_unique
  on consumptions (meal_id, food_id) where meal_id is not null;

create table if not exists reactions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  food_id uuid not null references foods(id) on delete cascade,
  baby_id uuid references babies(id) on delete cascade,
  occurred_at timestamptz not null default now(),
  symptoms text[] not null default '{}',
  severity text,
  notes text,
  photo_url text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists reactions_food_idx on reactions (food_id, occurred_at desc);

create table if not exists shopping_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  label text not null,
  food_id uuid references foods(id) on delete set null,
  quantity text,
  checked boolean not null default false,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists shopping_family_idx on shopping_items (family_id, checked);

-- ---------- helper ----------
create or replace function public.my_family_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$ select family_id from profiles where id = auth.uid() $$;

grant execute on function public.my_family_id() to authenticated;

-- ---------- row level security ----------
alter table families        enable row level security;
alter table profiles        enable row level security;
alter table babies          enable row level security;
alter table foods           enable row level security;
alter table recipes         enable row level security;
alter table recipe_ingredients enable row level security;
alter table meals           enable row level security;
alter table meal_items      enable row level security;
alter table consumptions    enable row level security;
alter table reactions       enable row level security;
alter table shopping_items  enable row level security;

-- families: members can read / update their own family
drop policy if exists families_select on families;
create policy families_select on families for select to authenticated
  using (id = public.my_family_id());
drop policy if exists families_update on families;
create policy families_update on families for update to authenticated
  using (id = public.my_family_id()) with check (id = public.my_family_id());

-- profiles: see family members, edit yourself
drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select to authenticated
  using (id = auth.uid() or family_id = public.my_family_id());
drop policy if exists profiles_update on profiles;
create policy profiles_update on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- generic family-scoped policies
do $$
declare t text;
begin
  foreach t in array array['babies','foods','recipes','meals','consumptions','reactions','shopping_items']
  loop
    execute format('drop policy if exists %I_all on %I', t, t);
    execute format(
      'create policy %I_all on %I for all to authenticated
         using (family_id = public.my_family_id())
         with check (family_id = public.my_family_id())', t, t);
  end loop;
end $$;

-- child tables are scoped through their parent
drop policy if exists recipe_ingredients_all on recipe_ingredients;
create policy recipe_ingredients_all on recipe_ingredients for all to authenticated
  using (exists (select 1 from recipes r where r.id = recipe_id and r.family_id = public.my_family_id()))
  with check (exists (select 1 from recipes r where r.id = recipe_id and r.family_id = public.my_family_id()));

drop policy if exists meal_items_all on meal_items;
create policy meal_items_all on meal_items for all to authenticated
  using (exists (select 1 from meals m where m.id = meal_id and m.family_id = public.my_family_id()))
  with check (exists (select 1 from meals m where m.id = meal_id and m.family_id = public.my_family_id()));

-- ---------- columns added after the first release ----------
-- `create table if not exists` leaves an existing table alone, so anything added
-- later needs its own idempotent alter for databases that already exist.
alter table meals add column if not exists rating smallint;
do $$
begin
  alter table meals add constraint meals_rating_check check (rating between 1 and 5);
exception when duplicate_object then null;
end $$;

-- ---------- API privileges ----------
-- PostgREST talks to the database as `authenticated`; row level security above
-- still decides which rows that role may touch. `anon` gets nothing.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

-- ---------- realtime ----------
do $$
declare t text;
begin
  foreach t in array array['foods','recipes','recipe_ingredients','meals','meal_items',
                           'consumptions','reactions','shopping_items','babies','profiles']
  loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null;
             when undefined_object then null;
    end;
  end loop;
end $$;
