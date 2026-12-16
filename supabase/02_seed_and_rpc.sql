-- ============================================================
-- Buenas Migas — starter food catalog + bootstrap RPC
-- Run AFTER 01_schema.sql. Safe to re-run.
-- ============================================================

create or replace function public.seed_foods(p_family uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into foods (family_id, name_en, name_es, category, description_en, description_es, tags)
  values
  -- fruits
  (p_family,'Apple','Manzana','fruits','Steamed or grated, a gentle first fruit.','Al vapor o rallada, una primera fruta suave.','{fiber,vitamin_c}'),
  (p_family,'Pear','Pera','fruits','Soft and naturally sweet when ripe.','Blanda y dulce de por sí cuando está madura.','{fiber}'),
  (p_family,'Banana','Plátano','fruits','Mashes easily, no cooking needed.','Se chafa solo, no hace falta cocinarlo.','{fiber,potassium}'),
  (p_family,'Avocado','Aguacate','fruits','Creamy texture, rich in healthy fats.','Textura cremosa, rico en grasas buenas.','{healthy_fats,fiber}'),
  (p_family,'Peach','Melocotón','fruits','Peel before serving when very ripe.','Pélalo y dáselo bien maduro.','{vitamin_c}'),
  (p_family,'Plum','Ciruela','fruits','Often helps with digestion.','Suele ayudar a ir al baño.','{fiber}'),
  (p_family,'Melon','Melón','fruits','Very hydrating, serve well ripened.','Hidrata mucho; dáselo bien maduro.','{vitamin_c}'),
  (p_family,'Watermelon','Sandía','fruits','Remove seeds and rind.','Quítale las pepitas y la corteza.','{vitamin_c}'),
  (p_family,'Orange','Naranja','fruits','Citrus; offer in small segments without membrane.','Cítrico; en gajos pequeños y sin la telilla.','{vitamin_c}'),
  (p_family,'Mandarin','Mandarina','fruits','Easy to peel, remove seeds.','Fácil de pelar; quítale las pepitas.','{vitamin_c}'),
  (p_family,'Strawberry','Fresa','fruits','Cut lengthwise for small mouths.','Córtala a lo largo para una boca pequeña.','{vitamin_c}'),
  (p_family,'Blueberry','Arándano','fruits','Halve or squash before serving.','Pártelo por la mitad o cháfalo.','{vitamin_c,fiber}'),
  (p_family,'Grape','Uva','fruits','Always quarter lengthwise.','Siempre en cuartos y a lo largo.','{choking_risk}'),
  (p_family,'Mango','Mango','fruits','Very soft when ripe.','Muy blando cuando está maduro.','{vitamin_a,vitamin_c}'),
  (p_family,'Kiwi','Kiwi','fruits','Slightly acidic, peel first.','Un poco ácido; pélalo antes.','{vitamin_c}'),
  (p_family,'Apricot','Albaricoque','fruits','Peel and remove the stone.','Pélalo y quítale el hueso.','{vitamin_a}'),
  -- vegetables
  (p_family,'Carrot','Zanahoria','vegetables','Cook until very soft.','Cocínala hasta que esté muy blanda.','{vitamin_a,fiber}'),
  (p_family,'Potato','Patata','vegetables','Neutral base for purees.','Base neutra para los purés.','{}'),
  (p_family,'Sweet potato','Boniato','vegetables','Naturally sweet, soft when roasted.','Dulce de por sí, y blando al horno.','{vitamin_a,fiber}'),
  (p_family,'Zucchini','Calabacín','vegetables','Mild and easy to digest.','Suave y fácil de digerir.','{fiber}'),
  (p_family,'Pumpkin','Calabaza','vegetables','Sweet, blends smoothly.','Dulce, y tritura muy fino.','{vitamin_a}'),
  (p_family,'Green bean','Judía verde','vegetables','Cook until tender, chop small.','Cocínala tierna y pícala pequeña.','{fiber}'),
  (p_family,'Broccoli','Brócoli','vegetables','Steam the florets until soft.','Los ramilletes al vapor, hasta que estén blandos.','{vitamin_c,fiber}'),
  (p_family,'Cauliflower','Coliflor','vegetables','Mild once steamed.','Suave una vez hecha al vapor.','{vitamin_c}'),
  (p_family,'Spinach','Espinaca','vegetables','Offer in moderation, cooked.','Cocinada y sin pasarse de cantidad.','{iron,vitamin_a}'),
  (p_family,'Leek','Puerro','vegetables','Use the white part for broths.','La parte blanca, para los caldos.','{fiber}'),
  (p_family,'Onion','Cebolla','vegetables','Cook well to soften the flavour.','Bien cocinada, así el sabor se suaviza.','{}'),
  (p_family,'Tomato','Tomate','vegetables','Peel and deseed.','Pélalo y quítale las pepitas.','{vitamin_c}'),
  (p_family,'Pea','Guisante','vegetables','Squash each pea before serving.','Chafa cada guisante antes de dárselo.','{protein,fiber}'),
  (p_family,'Beetroot','Remolacha','vegetables','Can colour the nappy, that is normal.','Puede teñir el pañal, y es normal.','{fiber}'),
  (p_family,'Cucumber','Pepino','vegetables','Peel and serve in soft sticks.','Pelado y en bastones blandos.','{}'),
  (p_family,'Red pepper','Pimiento rojo','vegetables','Roast and peel for softness.','Asado y pelado queda blando.','{vitamin_c}'),
  -- grains
  (p_family,'Rice','Arroz','grains','Cook soft, a classic first grain.','Bien blando; el primer cereal de siempre.','{}'),
  (p_family,'Oats','Avena','grains','Great for porridge.','Va muy bien para las papillas.','{fiber,iron}'),
  (p_family,'Wheat pasta','Pasta de trigo','grains','Contains gluten.','Lleva gluten.','{gluten}'),
  (p_family,'Bread','Pan','grains','Contains gluten; offer in soft strips.','Lleva gluten; en tiras blandas.','{gluten}'),
  (p_family,'Corn','Maíz','grains','Serve as polenta or well squashed.','En polenta o bien chafado.','{fiber}'),
  (p_family,'Quinoa','Quinoa','grains','Complete plant protein.','Proteína vegetal completa.','{protein,iron}'),
  (p_family,'Millet','Mijo','grains','Soft and gluten free.','Blando y sin gluten.','{iron}'),
  (p_family,'Couscous','Cuscús','grains','Contains gluten; fluff with broth.','Lleva gluten; suéltalo con caldo.','{gluten}'),
  (p_family,'Buckwheat','Trigo sarraceno','grains','Gluten free despite the name.','Sin gluten, aunque se llame trigo.','{iron}'),
  -- meat
  (p_family,'Chicken','Pollo','meat','Shred finely or blend with broth.','Desmenuzado fino o triturado con caldo.','{protein,iron}'),
  (p_family,'Turkey','Pavo','meat','Lean and mild.','Magro y de sabor suave.','{protein,iron}'),
  (p_family,'Beef','Ternera','meat','A strong source of iron.','Buena fuente de hierro.','{protein,iron}'),
  (p_family,'Lamb','Cordero','meat','Stronger flavour, cook until tender.','Sabor más fuerte; cocínalo tierno.','{protein,iron}'),
  (p_family,'Rabbit','Conejo','meat','Very lean, check for bones.','Muy magro; revisa que no queden huesos.','{protein}'),
  (p_family,'Pork','Cerdo','meat','Choose lean cuts, cook through.','Partes magras y bien hecho.','{protein}'),
  -- fish
  (p_family,'Hake','Merluza','fish','Low mercury white fish.','Pescado blanco, bajo en mercurio.','{protein,omega3,common_allergen}'),
  (p_family,'Cod','Bacalao','fish','Use fresh or well desalted.','Fresco, o bien desalado.','{protein,common_allergen}'),
  (p_family,'Sole','Lenguado','fish','Delicate, check carefully for bones.','Delicado; revisa bien las espinas.','{protein,common_allergen}'),
  (p_family,'Salmon','Salmón','fish','Rich in omega 3.','Rico en omega 3.','{protein,omega3,common_allergen}'),
  (p_family,'Sea bream','Dorada','fish','Mild white fish.','Pescado blanco de sabor suave.','{protein,common_allergen}'),
  (p_family,'Sardine','Sardina','fish','High in calcium and omega 3.','Mucho calcio y omega 3.','{calcium,omega3,common_allergen}'),
  -- eggs
  (p_family,'Egg yolk','Yema de huevo','eggs','Often introduced before the white.','Se suele empezar por ella antes que por la clara.','{protein,iron,common_allergen}'),
  (p_family,'Whole egg','Huevo entero','eggs','Always fully cooked.','Siempre bien cuajado.','{protein,common_allergen}'),
  -- legumes
  (p_family,'Lentils','Lentejas','legumes','Blend or squash well.','Trituradas o bien chafadas.','{protein,iron,fiber}'),
  (p_family,'Chickpeas','Garbanzos','legumes','Peel the skins for younger babies.','Quítales la piel cuando son muy peques.','{protein,iron,fiber}'),
  (p_family,'White beans','Alubias blancas','legumes','Cook until creamy.','Cocínalas hasta que queden cremosas.','{protein,fiber}'),
  (p_family,'Green lentils','Lentejas verdes','legumes','Pairs well with rice.','Combinan bien con arroz.','{protein,iron}'),
  (p_family,'Soy / tofu','Soja / tofu','legumes','Soft tofu is easy to hold.','El tofu blando se agarra bien.','{protein,calcium,common_allergen}'),
  (p_family,'Peanut','Cacahuete','legumes','Only as smooth thinned butter, never whole.','Solo en crema fina y aligerada, nunca entero.','{protein,common_allergen,choking_risk}'),
  -- dairy
  (p_family,'Plain yoghurt','Yogur natural','dairy','Unsweetened, whole milk.','Sin azúcar y entero.','{calcium,protein,common_allergen}'),
  (p_family,'Fresh cheese','Queso fresco','dairy','Choose a low salt option.','Busca uno bajo en sal.','{calcium,protein,common_allergen}'),
  (p_family,'Cured cheese','Queso curado','dairy','Usually high in salt, small amounts.','Suele llevar mucha sal; en poca cantidad.','{calcium,common_allergen}'),
  (p_family,'Cow milk','Leche de vaca','dairy','As an ingredient before 12 months.','Antes del año, solo como ingrediente.','{calcium,protein,common_allergen}'),
  (p_family,'Butter','Mantequilla','dairy','A little for cooking.','Un poco, para cocinar.','{healthy_fats,common_allergen}'),
  (p_family,'Kefir','Kéfir','dairy','Plain and unsweetened.','Natural y sin azúcar.','{calcium,protein,common_allergen}'),
  -- other
  (p_family,'Olive oil','Aceite de oliva','other','A drizzle adds energy to purees.','Un chorrito da energía al puré.','{healthy_fats}'),
  (p_family,'Tahini','Tahini','other','Thin it well before serving.','Aligéralo bien antes de dárselo.','{healthy_fats,calcium,common_allergen}'),
  (p_family,'Almond butter','Crema de almendra','other','Smooth and thinned only.','Solo fina y aligerada.','{healthy_fats,common_allergen}'),
  (p_family,'Water','Agua','other','Offer in an open cup with meals.','En vaso abierto, con las comidas.','{}'),
  (p_family,'Herbs','Hierbas aromáticas','other','Flavour without salt.','Dan sabor sin sal.','{}'),
  (p_family,'Cinnamon','Canela','other','A pinch for porridge or fruit.','Una pizca en la papilla o la fruta.','{}'),
  -- nuts and seeds: all of them ground or as a thinned cream
  (p_family,'Almond','Almendra','other','Ground or as thinned cream, never whole.','Molida o en crema aligerada, nunca entera.','{healthy_fats,common_allergen,choking_risk}'),
  (p_family,'Walnut','Nuez','other','Ground into porridge, never whole.','Molida en la papilla, nunca entera.','{healthy_fats,omega3,common_allergen,choking_risk}'),
  (p_family,'Sunflower seeds','Pipas de girasol','other','Ground, never whole.','Molidas, nunca enteras.','{healthy_fats,choking_risk}'),
  (p_family,'Chia seeds','Semillas de chía','other','Soak them until they swell.','Déjalas en remojo hasta que se hinchen.','{fiber,omega3}'),
  (p_family,'Flax seeds','Semillas de lino','other','Ground, so the seed is of any use.','Molidas, si no la semilla no sirve de nada.','{fiber,omega3}'),
  (p_family,'Honey','Miel','other','Not before 12 months.','Nada de miel antes del año.','{}')
  on conflict (family_id, lower(name_en)) do nothing;
end $$;

grant execute on function public.seed_foods(uuid) to authenticated;

-- ------------------------------------------------------------
-- family_is_full / ensure_profile: called by the app right after
-- sign in. Creates the profile, and on the first ever run creates
-- the family, the baby profile and the starter food catalog.
-- Both parents land in the same family (single family app).
--
-- The family takes exactly two accounts. From the third sign-up on
-- the call is refused with `family_closed`, so a public address
-- cannot be used by a stranger to walk into the family.
-- ------------------------------------------------------------

create or replace function public.family_is_full()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select count(*) >= 2 from profiles $$;

grant execute on function public.family_is_full() to authenticated;
create or replace function public.ensure_profile(
  p_display_name text default null,
  p_locale text default 'es'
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
  v_email text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select * into v_profile from profiles where id = v_uid;
  if found then
    if p_display_name is not null and p_display_name <> '' and v_profile.display_name = '' then
      update profiles set display_name = p_display_name
        where id = v_uid returning * into v_profile;
    end if;
    return v_profile;
  end if;

  -- a new account: only the first two may ever join
  if public.family_is_full() then
    raise exception 'family_closed';
  end if;

  select email into v_email from auth.users where id = v_uid;

  -- join the existing family, or create the first one
  select id into v_family from families order by created_at asc limit 1;
  if v_family is null then
    insert into families (name) values ('Buenas Migas') returning id into v_family;
    insert into babies (family_id, name) values (v_family, 'Baby');
    perform seed_foods(v_family);
  end if;

  insert into profiles (id, family_id, display_name, email, locale)
  values (v_uid, v_family,
          coalesce(nullif(p_display_name,''), split_part(coalesce(v_email,'parent'),'@',1)),
          v_email, coalesce(p_locale,'es'))
  returning * into v_profile;

  return v_profile;
end $$;

grant execute on function public.ensure_profile(text, text) to authenticated;

-- ------------------------------------------------------------
-- Storage bucket for meal / food / reaction photos
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do nothing;

-- The bucket's own rules are NOT here: they live in 04_sharing.sql, which is
-- where "mine" starts to mean something, and which makes the bucket private.
--
-- They used to be here too, in the loose shape of the days when there was one
-- family and the bucket was public: read allowed for anyone, write for anyone
-- signed in. 04 then replaced them. Which was fine once, and a trap ever
-- after: this file says it is safe to run again, and running it again put the
-- loose rules back, handing every family's photos to anybody holding the
-- publishable key — and that key ships inside the app. So this file no longer
-- has an opinion about them, and running it again cannot loosen anything.
