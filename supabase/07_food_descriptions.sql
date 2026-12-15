-- 07_food_descriptions.sql
--
-- The food notes ("Cook until very soft", "Always quarter lengthwise") lived
-- in a single column, written in English, while the names already had one
-- column per language. So a family reading the app in Spanish got the name in
-- Spanish and the note in English, right underneath it.
--
-- This gives the note the same shape as the name: one column per language.
-- Run it once in the Supabase SQL editor. It can be run again safely.

-- 1. The two columns ------------------------------------------------------

alter table public.foods add column if not exists description_en text;
alter table public.foods add column if not exists description_es text;

-- 2. What is already written ----------------------------------------------
--
-- Everything the families have now is in `description`: the starter catalog in
-- English, and whatever they wrote themselves for their own foods, in their own
-- language. It goes into both columns, so nothing disappears while the Spanish
-- text of the catalog is filled in below. A food they wrote themselves then
-- reads the same in either language, which is the honest answer: nobody
-- translated it.

update public.foods
   set description_en = coalesce(description_en, description),
       description_es = coalesce(description_es, description)
 where description is not null
   and (description_en is null or description_es is null);

-- 3. The starter catalog in Spanish ---------------------------------------
--
-- Matched by the English name, which is what the catalog is keyed on, and only
-- where the English note is still word for word the one the catalog shipped.
-- If a family rewrote the note on a food of the catalog, step 2 put their words
-- in both columns, and this leaves them alone: their note is not the catalog's.

update public.foods f
   set description_es = v.es
  from (values
  ('apple','Steamed or grated, a gentle first fruit.','Al vapor o rallada, una primera fruta suave.'),
  ('pear','Soft and naturally sweet when ripe.','Blanda y dulce de por sí cuando está madura.'),
  ('banana','Mashes easily, no cooking needed.','Se chafa solo, no hace falta cocinarlo.'),
  ('avocado','Creamy texture, rich in healthy fats.','Textura cremosa, rico en grasas buenas.'),
  ('peach','Peel before serving when very ripe.','Pélalo y dáselo bien maduro.'),
  ('plum','Often helps with digestion.','Suele ayudar a ir al baño.'),
  ('melon','Very hydrating, serve well ripened.','Hidrata mucho; dáselo bien maduro.'),
  ('watermelon','Remove seeds and rind.','Quítale las pepitas y la corteza.'),
  ('orange','Citrus; offer in small segments without membrane.','Cítrico; en gajos pequeños y sin la telilla.'),
  ('mandarin','Easy to peel, remove seeds.','Fácil de pelar; quítale las pepitas.'),
  ('strawberry','Cut lengthwise for small mouths.','Córtala a lo largo para una boca pequeña.'),
  ('blueberry','Halve or squash before serving.','Pártelo por la mitad o cháfalo.'),
  ('grape','Always quarter lengthwise.','Siempre en cuartos y a lo largo.'),
  ('mango','Very soft when ripe.','Muy blando cuando está maduro.'),
  ('kiwi','Slightly acidic, peel first.','Un poco ácido; pélalo antes.'),
  ('apricot','Peel and remove the stone.','Pélalo y quítale el hueso.'),
  ('carrot','Cook until very soft.','Cocínala hasta que esté muy blanda.'),
  ('potato','Neutral base for purees.','Base neutra para los purés.'),
  ('sweet potato','Naturally sweet, soft when roasted.','Dulce de por sí, y blando al horno.'),
  ('zucchini','Mild and easy to digest.','Suave y fácil de digerir.'),
  ('pumpkin','Sweet, blends smoothly.','Dulce, y tritura muy fino.'),
  ('green bean','Cook until tender, chop small.','Cocínala tierna y pícala pequeña.'),
  ('broccoli','Steam the florets until soft.','Los ramilletes al vapor, hasta que estén blandos.'),
  ('cauliflower','Mild once steamed.','Suave una vez hecha al vapor.'),
  ('spinach','Offer in moderation, cooked.','Cocinada y sin pasarse de cantidad.'),
  ('leek','Use the white part for broths.','La parte blanca, para los caldos.'),
  ('onion','Cook well to soften the flavour.','Bien cocinada, así el sabor se suaviza.'),
  ('tomato','Peel and deseed.','Pélalo y quítale las pepitas.'),
  ('pea','Squash each pea before serving.','Chafa cada guisante antes de dárselo.'),
  ('beetroot','Can colour the nappy, that is normal.','Puede teñir el pañal, y es normal.'),
  ('cucumber','Peel and serve in soft sticks.','Pelado y en bastones blandos.'),
  ('red pepper','Roast and peel for softness.','Asado y pelado queda blando.'),
  ('rice','Cook soft, a classic first grain.','Bien blando; el primer cereal de siempre.'),
  ('oats','Great for porridge.','Va muy bien para las papillas.'),
  ('wheat pasta','Contains gluten.','Lleva gluten.'),
  ('bread','Contains gluten; offer in soft strips.','Lleva gluten; en tiras blandas.'),
  ('corn','Serve as polenta or well squashed.','En polenta o bien chafado.'),
  ('quinoa','Complete plant protein.','Proteína vegetal completa.'),
  ('millet','Soft and gluten free.','Blando y sin gluten.'),
  ('couscous','Contains gluten; fluff with broth.','Lleva gluten; suéltalo con caldo.'),
  ('buckwheat','Gluten free despite the name.','Sin gluten, aunque se llame trigo.'),
  ('chicken','Shred finely or blend with broth.','Desmenuzado fino o triturado con caldo.'),
  ('turkey','Lean and mild.','Magro y de sabor suave.'),
  ('beef','A strong source of iron.','Buena fuente de hierro.'),
  ('lamb','Stronger flavour, cook until tender.','Sabor más fuerte; cocínalo tierno.'),
  ('rabbit','Very lean, check for bones.','Muy magro; revisa que no queden huesos.'),
  ('pork','Choose lean cuts, cook through.','Partes magras y bien hecho.'),
  ('hake','Low mercury white fish.','Pescado blanco, bajo en mercurio.'),
  ('cod','Use fresh or well desalted.','Fresco, o bien desalado.'),
  ('sole','Delicate, check carefully for bones.','Delicado; revisa bien las espinas.'),
  ('salmon','Rich in omega 3.','Rico en omega 3.'),
  ('sea bream','Mild white fish.','Pescado blanco de sabor suave.'),
  ('sardine','High in calcium and omega 3.','Mucho calcio y omega 3.'),
  ('egg yolk','Often introduced before the white.','Se suele empezar por ella antes que por la clara.'),
  ('whole egg','Always fully cooked.','Siempre bien cuajado.'),
  ('lentils','Blend or squash well.','Trituradas o bien chafadas.'),
  ('chickpeas','Peel the skins for younger babies.','Quítales la piel cuando son muy peques.'),
  ('white beans','Cook until creamy.','Cocínalas hasta que queden cremosas.'),
  ('green lentils','Pairs well with rice.','Combinan bien con arroz.'),
  ('soy / tofu','Soft tofu is easy to hold.','El tofu blando se agarra bien.'),
  ('peanut','Only as smooth thinned butter, never whole.','Solo en crema fina y aligerada, nunca entero.'),
  ('plain yoghurt','Unsweetened, whole milk.','Sin azúcar y entero.'),
  ('fresh cheese','Choose a low salt option.','Busca uno bajo en sal.'),
  ('cured cheese','Usually high in salt, small amounts.','Suele llevar mucha sal; en poca cantidad.'),
  ('cow milk','As an ingredient before 12 months.','Antes del año, solo como ingrediente.'),
  ('butter','A little for cooking.','Un poco, para cocinar.'),
  ('kefir','Plain and unsweetened.','Natural y sin azúcar.'),
  ('olive oil','A drizzle adds energy to purees.','Un chorrito da energía al puré.'),
  ('tahini','Thin it well before serving.','Aligéralo bien antes de dárselo.'),
  ('almond butter','Smooth and thinned only.','Solo fina y aligerada.'),
  ('water','Offer in an open cup with meals.','En vaso abierto, con las comidas.'),
  ('herbs','Flavour without salt.','Dan sabor sin sal.'),
  ('cinnamon','A pinch for porridge or fruit.','Una pizca en la papilla o la fruta.'),
  ('almond','Ground or as thinned cream, never whole.','Molida o en crema aligerada, nunca entera.'),
  ('walnut','Ground into porridge, never whole.','Molida en la papilla, nunca entera.'),
  ('sunflower seeds','Ground, never whole.','Molidas, nunca enteras.'),
  ('chia seeds','Soak them until they swell.','Déjalas en remojo hasta que se hinchen.'),
  ('flax seeds','Ground, so the seed is of any use.','Molidas, si no la semilla no sirve de nada.'),
  ('honey','Not before 12 months.','Nada de miel antes del año.')
  ) as v(name_en, en, es)
 where lower(f.name_en) = v.name_en
   and f.is_custom = false
   and f.description_en is not distinct from v.en;

-- 4. The old column --------------------------------------------------------
--
-- `description` is no longer read by the app. It stays because a phone with an
-- older copy of the app still asks for it, and because a column nobody reads
-- costs nothing. Once every phone has updated, it can go:
--
--   alter table public.foods drop column description;
