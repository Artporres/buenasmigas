-- ============================================================
-- Buenas Migas · 05 · Six recipes to open with
--
-- The recipes page used to greet a new family with nothing at all. These
-- six fill it, one per category, so the grid shows six different covers
-- (a recipe's picture comes from its category, not from a photo).
--
-- They are ordinary recipes: the family can edit them, rename them or
-- throw them away. They are not suggestions for anybody's baby, and
-- nothing in the app ever adds to them — the list is fixed, written by
-- hand, the same six for everyone.
--
-- Every ingredient is looked up in the family's own catalogue by its
-- English name, so each one links to its food card. A food that is not
-- there is skipped rather than invented.
--
-- Run this once in the SQL editor, after 04_sharing.sql.
-- ============================================================

-- ------------------------------------------------------------
-- 1. One recipe, with its ingredients
--
-- Internal: create_family calls it. It refuses to write a recipe whose
-- name the family already has, so running this file twice changes
-- nothing, and a family that renamed one keeps their version.
-- ------------------------------------------------------------

create or replace function public.seed_recipe(
  p_family uuid,
  p_name text,
  p_description text,
  p_instructions text,
  p_notes text,
  p_category text,
  p_minutes int,
  p_foods text[],
  p_quantities text[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recipe uuid;
  v_food uuid;
  i int;
begin
  if exists (
    select 1 from recipes
    where family_id = p_family and lower(name) = lower(p_name)
  ) then
    return;
  end if;

  -- created_by stays null on purpose: nobody in the family wrote these,
  -- and the recipe card says so by showing no author at all.
  insert into recipes (family_id, name, description, instructions, notes,
                       category, prep_minutes, created_by)
  values (p_family, p_name, p_description, p_instructions, p_notes,
          p_category, p_minutes, null)
  returning id into v_recipe;

  for i in 1 .. coalesce(array_length(p_foods, 1), 0) loop
    select id into v_food from foods
      where family_id = p_family and lower(name_en) = lower(p_foods[i])
      limit 1;
    if v_food is not null then
      insert into recipe_ingredients (recipe_id, food_id, quantity, position)
      values (v_recipe, v_food, p_quantities[i], i)
      on conflict (recipe_id, food_id) do nothing;
    end if;
  end loop;
end $$;

revoke execute on function public.seed_recipe(uuid, text, text, text, text, text, int, text[], text[]) from public;

-- ------------------------------------------------------------
-- 2. The six
--
-- Written in the language the person is using when they create the
-- family. Recipes have one name, not one per language, so this is a
-- choice made once: changing the app's language later leaves these as
-- they were written, like any recipe typed by hand.
-- ------------------------------------------------------------

create or replace function public.seed_recipes(p_family uuid, p_lang text default 'es')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_es boolean := lower(coalesce(p_lang, 'es')) not like 'en%';
begin
  -- 1 · puree
  perform seed_recipe(
    p_family,
    case when v_es then 'Puré de calabacín, patata y pollo'
         else 'Zucchini, potato and chicken purée' end,
    case when v_es then 'El primer plato completo: verdura suave, patata que espesa y pollo bien triturado.'
         else 'The first full meal: mild vegetables, potato to thicken, chicken blended smooth.' end,
    case when v_es then
'1. Pela la patata y el calabacín y córtalos en dados.
2. Cuécelos con el pollo en agua sin sal, unos 15 minutos, hasta que la patata se deshaga.
3. Tritura con un poco del caldo hasta que quede fino, sin grumos.
4. Añade un chorrito de aceite de oliva al servir.'
    else
'1. Peel the potato and zucchini and cut them into cubes.
2. Simmer with the chicken in unsalted water for about 15 minutes, until the potato falls apart.
3. Blend with a little of the cooking water until smooth, with no lumps.
4. Add a drizzle of olive oil before serving.' end,
    case when v_es then 'Puré fino. Sin sal: la patata y el pollo ya dan sabor.'
         else 'Smooth purée. No salt: the potato and chicken carry the flavour.' end,
    'puree', 20,
    array['Zucchini', 'Potato', 'Chicken', 'Olive oil'],
    case when v_es then array['1 pequeño', '1 mediana', '1 filete pequeño (60 g)', '1 cucharadita']
         else array['1 small', '1 medium', '1 small fillet (60 g)', '1 teaspoon'] end
  );

  -- 2 · breakfast
  perform seed_recipe(
    p_family,
    case when v_es then 'Papilla de avena con pera y canela'
         else 'Oat porridge with pear and cinnamon' end,
    case when v_es then 'Dulce sin azúcar: una pera madura es todo lo que hace falta.'
         else 'Sweet with no sugar: a ripe pear is all it takes.' end,
    case when v_es then
'1. Pela la pera y rállala o córtala muy pequeña.
2. Cuece los copos de avena con la leche a fuego suave, 5 minutos, removiendo.
3. Añade la pera y una pizca de canela y deja un minuto más.
4. Deja que temple antes de ofrecerla.'
    else
'1. Peel the pear and grate it or chop it very small.
2. Cook the oats in the milk over a low heat for 5 minutes, stirring.
3. Add the pear and a pinch of cinnamon and give it one more minute.
4. Let it cool down before offering it.' end,
    case when v_es then 'Papilla espesa. Con agua o leche materna sale igual de bien.'
         else 'Thick porridge. Water or breast milk works just as well.' end,
    'breakfast', 10,
    array['Oats', 'Pear', 'Cow milk', 'Cinnamon'],
    case when v_es then array['3 cucharadas', '1 madura', '150 ml', 'una pizca']
         else array['3 tablespoons', '1 ripe', '150 ml', 'a pinch'] end
  );

  -- 3 · dinner
  perform seed_recipe(
    p_family,
    case when v_es then 'Merluza con boniato y guisantes'
         else 'Hake with sweet potato and peas' end,
    case when v_es then 'Pescado blanco suave con el dulce del boniato.'
         else 'Mild white fish with the sweetness of sweet potato.' end,
    case when v_es then
'1. Cuece el boniato en dados hasta que esté muy blando, unos 15 minutos.
2. Añade los guisantes en los últimos 5 minutos.
3. Haz la merluza al vapor 5 minutos y repásala con los dedos: no debe quedar ni una espina.
4. Aplasta todo con un tenedor y añade el aceite.'
    else
'1. Boil the diced sweet potato until very soft, about 15 minutes.
2. Add the peas for the last 5 minutes.
3. Steam the hake for 5 minutes and go over it with your fingers: not one bone should be left.
4. Mash everything with a fork and add the oil.' end,
    case when v_es then 'Aplastado con tenedor, no triturado. Repasa las espinas dos veces.'
         else 'Mashed with a fork, not blended. Check for bones twice.' end,
    'dinner', 20,
    array['Hake', 'Sweet potato', 'Pea', 'Olive oil'],
    case when v_es then array['1 lomo (70 g)', '1 pequeño', '2 cucharadas', '1 cucharadita']
         else array['1 fillet (70 g)', '1 small', '2 tablespoons', '1 teaspoon'] end
  );

  -- 4 · lunch
  perform seed_recipe(
    p_family,
    case when v_es then 'Lentejas con arroz y zanahoria'
         else 'Lentils with rice and carrot' end,
    case when v_es then 'Legumbre y cereal juntos, como en casa de siempre.'
         else 'Pulse and grain together, the way it has always been made.' end,
    case when v_es then
'1. Lava las lentejas y cuécelas con la zanahoria en dados, unos 25 minutos, hasta que se deshagan.
2. Cuece el arroz aparte hasta que esté muy blando.
3. Mézclalo todo y aplasta con el tenedor, o tritura si lo quieres más fino.
4. Termina con el aceite de oliva.'
    else
'1. Rinse the lentils and cook them with the diced carrot for about 25 minutes, until they fall apart.
2. Cook the rice separately until very soft.
3. Mix it all and mash with a fork, or blend it if you want it finer.
4. Finish with the olive oil.' end,
    case when v_es then 'Para los más pequeños, pasa las lentejas por el pasapurés y quítales la piel.'
         else 'For younger babies, pass the lentils through a food mill to take the skins off.' end,
    'lunch', 35,
    array['Lentils', 'Rice', 'Carrot', 'Olive oil'],
    case when v_es then array['4 cucharadas', '2 cucharadas', '1 pequeña', '1 cucharadita']
         else array['4 tablespoons', '2 tablespoons', '1 small', '1 teaspoon'] end
  );

  -- 5 · finger food
  perform seed_recipe(
    p_family,
    case when v_es then 'Tortilla de calabacín en tiras'
         else 'Zucchini omelette in strips' end,
    case when v_es then 'Se corta en tiras que caben en una mano pequeña.'
         else 'Cut into strips that fit in a small hand.' end,
    case when v_es then
'1. Ralla el calabacín y escúrrelo apretándolo con las manos.
2. Bate el huevo y mézclalo con el calabacín.
3. Cuájala a fuego bajo en una sartén pequeña, bien hecha por los dos lados.
4. Déjala enfriar y córtala en tiras del largo de un dedo.'
    else
'1. Grate the zucchini and squeeze the water out with your hands.
2. Beat the egg and mix it with the zucchini.
3. Set it over a low heat in a small pan, well cooked on both sides.
4. Let it cool and cut it into finger-length strips.' end,
    case when v_es then 'El huevo siempre bien cuajado, nunca baboso.'
         else 'The egg always fully set, never runny.' end,
    'finger_food', 15,
    array['Whole egg', 'Zucchini', 'Olive oil'],
    case when v_es then array['1', '1/2', '1 cucharadita']
         else array['1', '1/2', '1 teaspoon'] end
  );

  -- 6 · snack
  perform seed_recipe(
    p_family,
    case when v_es then 'Yogur con fresa y crema de almendra'
         else 'Yoghurt with strawberry and almond butter' end,
    case when v_es then 'Para el día en que no da tiempo a nada.'
         else 'For the day there is no time for anything.' end,
    case when v_es then
'1. Corta las fresas a lo largo y aplástalas con el tenedor.
2. Mézclalas con el yogur natural.
3. Añade media cucharadita de crema de almendra y remueve hasta que no queden hilos.'
    else
'1. Cut the strawberries lengthwise and mash them with a fork.
2. Stir them into the plain yoghurt.
3. Add half a teaspoon of almond butter and stir until no threads are left.' end,
    case when v_es then 'Yogur natural, sin azúcar. La crema de almendra, siempre bien diluida y removida.'
         else 'Plain yoghurt, unsweetened. The almond butter always well thinned and stirred in.' end,
    'snack', 2,
    array['Plain yoghurt', 'Strawberry', 'Almond butter'],
    case when v_es then array['1 (125 g)', '3', '1/2 cucharadita']
         else array['1 (125 g)', '3', '1/2 teaspoon'] end
  );
end $$;

revoke execute on function public.seed_recipes(uuid, text) from public;

-- ------------------------------------------------------------
-- 3. A new family starts with them
--
-- Same signature as before, so an app that has not been updated yet
-- keeps working: the language is read from the profile, which the app
-- writes just before asking for the family.
-- ------------------------------------------------------------

create or replace function public.create_family(
  p_family_name text,
  p_baby_name text,
  p_birth_date date default null,
  p_privacy_version text default null
)
returns profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile profiles;
  v_family uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if coalesce(trim(p_family_name), '') = '' then raise exception 'family_name_required'; end if;
  if coalesce(trim(p_baby_name), '') = '' then raise exception 'baby_name_required'; end if;

  select * into v_profile from profiles where id = v_uid;
  if not found then raise exception 'no_profile'; end if;
  if v_profile.family_id is not null then raise exception 'already_in_family'; end if;

  insert into families (name, owner_id) values (trim(p_family_name), v_uid) returning id into v_family;
  insert into babies (family_id, name, birth_date)
    values (v_family, trim(p_baby_name), p_birth_date);
  perform seed_foods(v_family);
  perform seed_recipes(v_family, coalesce(v_profile.locale, 'es'));

  update profiles
    set family_id = v_family,
        privacy_accepted_at = coalesce(privacy_accepted_at, now()),
        privacy_version = coalesce(p_privacy_version, privacy_version)
    where id = v_uid
    returning * into v_profile;

  return v_profile;
end $$;

grant execute on function public.create_family(text, text, date, text) to authenticated;

-- ------------------------------------------------------------
-- 4. And so do the families that already exist
--
-- In the language of whoever created each one. A family that already
-- has a recipe by one of these names keeps theirs untouched.
-- ------------------------------------------------------------

do $$
declare r record;
begin
  for r in
    select f.id, coalesce(p.locale, 'es') as locale
    from families f
    left join profiles p on p.id = f.owner_id
  loop
    perform seed_recipes(r.id, r.locale);
  end loop;
end $$;
