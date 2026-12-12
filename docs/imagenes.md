# Imágenes que necesita LittleBites

**Todas hechas, diciembre de 2026.** Esta lista nació para ir tachando y ya está
tachada entera; se queda como índice de qué imagen corresponde a qué archivo, que es
lo que hace falta el día que añadáis un alimento nuevo. El prompt con el que se
pidieron está en `prompt-imagenes.md`, y el resumen de todo, en
`prompt-imagenes-restantes.md`.

Los archivos van en `src/assets/`, y basta con soltarlos ahí: la app los coge
sola. Ver `src/assets/README.md`.

## 1. Alimentos (79)

Una por alimento del catálogo. La app las encuentra por el nombre en inglés del
alimento; `foods.image_url` queda libre para las fotos que hagáis vosotros, que mandan
sobre éstas. Cuando no hay ninguna de las dos, sale el emoji de la categoría.

### Frutas (16)

- [x] Manzana — `foods/apple.webp`
- [x] Pera — `foods/pear.webp`
- [x] Plátano — `foods/banana.webp`
- [x] Aguacate — `foods/avocado.webp`
- [x] Melocotón — `foods/peach.webp`
- [x] Ciruela — `foods/plum.webp`
- [x] Melón — `foods/melon.webp`
- [x] Sandía — `foods/watermelon.webp`
- [x] Naranja — `foods/orange.webp`
- [x] Mandarina — `foods/mandarin.webp`
- [x] Fresa — `foods/strawberry.webp`
- [x] Arándano — `foods/blueberry.webp`
- [x] Uva — `foods/grape.webp`
- [x] Mango — `foods/mango.webp`
- [x] Kiwi — `foods/kiwi.webp`
- [x] Albaricoque — `foods/apricot.webp`

### Verduras (16)

- [x] Zanahoria — `foods/carrot.webp`
- [x] Patata — `foods/potato.webp`
- [x] Boniato — `foods/sweet-potato.webp`
- [x] Calabacín — `foods/zucchini.webp`
- [x] Calabaza — `foods/pumpkin.webp`
- [x] Judía verde — `foods/green-bean.webp`
- [x] Brócoli — `foods/broccoli.webp`
- [x] Coliflor — `foods/cauliflower.webp`
- [x] Espinaca — `foods/spinach.webp`
- [x] Puerro — `foods/leek.webp`
- [x] Cebolla — `foods/onion.webp`
- [x] Tomate — `foods/tomato.webp`
- [x] Guisante — `foods/pea.webp`
- [x] Remolacha — `foods/beetroot.webp`
- [x] Pepino — `foods/cucumber.webp`
- [x] Pimiento rojo — `foods/red-pepper.webp`

### Cereales (9)

- [x] Arroz — `foods/rice.webp`
- [x] Avena — `foods/oats.webp`
- [x] Pasta de trigo — `foods/wheat-pasta.webp`
- [x] Pan — `foods/bread.webp`
- [x] Maíz — `foods/corn.webp`
- [x] Quinoa — `foods/quinoa.webp`
- [x] Mijo — `foods/millet.webp`
- [x] Cuscús — `foods/couscous.webp`
- [x] Trigo sarraceno — `foods/buckwheat.webp`

### Carne (6)

- [x] Pollo — `foods/chicken.webp`
- [x] Pavo — `foods/turkey.webp`
- [x] Ternera — `foods/beef.webp`
- [x] Cordero — `foods/lamb.webp`
- [x] Conejo — `foods/rabbit.webp`
- [x] Cerdo — `foods/pork.webp`

### Pescado (6)

- [x] Merluza — `foods/hake.webp`
- [x] Bacalao — `foods/cod.webp`
- [x] Lenguado — `foods/sole.webp`
- [x] Salmón — `foods/salmon.webp`
- [x] Dorada — `foods/sea-bream.webp`
- [x] Sardina — `foods/sardine.webp`

### Huevos (2)

- [x] Yema de huevo — `foods/egg-yolk.webp`
- [x] Huevo entero — `foods/whole-egg.webp`

### Legumbres (6)

- [x] Lentejas — `foods/lentils.webp`
- [x] Garbanzos — `foods/chickpeas.webp`
- [x] Alubias blancas — `foods/white-beans.webp`
- [x] Lentejas verdes — `foods/green-lentils.webp`
- [x] Soja / tofu — `foods/soy-tofu.webp`
- [x] Cacahuete — `foods/peanut.webp`

### Lácteos (6)

- [x] Kéfir — `foods/kefir.webp`
- [x] Yogur natural — `foods/plain-yoghurt.webp`
- [x] Queso fresco — `foods/fresh-cheese.webp`
- [x] Queso curado — `foods/cured-cheese.webp`
- [x] Leche de vaca — `foods/cow-milk.webp`
- [x] Mantequilla — `foods/butter.webp`

### Otros (12)

- [x] Aceite de oliva — `foods/olive-oil.webp`
- [x] Tahini — `foods/tahini.webp`
- [x] Crema de almendra — `foods/almond-butter.webp`
- [x] Agua — `foods/water.webp`
- [x] Hierbas aromáticas — `foods/herbs.webp`
- [x] Canela — `foods/cinnamon.webp`
- [x] Almendra — `foods/almond.webp`
- [x] Nuez — `foods/walnut.webp`
- [x] Pipas de girasol — `foods/sunflower-seeds.webp`
- [x] Semillas de chía — `foods/chia-seeds.webp`
- [x] Semillas de lino — `foods/flax-seeds.webp`
- [x] Miel — `foods/honey.webp`

## 2. Tipos de comida (4)

Salen en la tarjeta de comida, en Inicio y en el planificador, a unos 23 píxeles: de
ahí que cada una sea un solo objeto de un color distinto.

- [x] Desayuno — `meals/breakfast.webp`
- [x] Comida — `meals/lunch.webp`
- [x] Merienda — `meals/snack.webp`
- [x] Cena — `meals/dinner.webp`

## 3. Categorías de receta (7)

La portada de cada receta, una por categoría del desplegable. Son archivos propios,
apaisados, aunque cuatro se llamen igual que los de arriba: la app recorta la cabecera
a una banda ancha y una imagen cuadrada no serviría. Una receta sin portada propia usa
la de «Otras».

- [x] Desayuno — `recipes/breakfast.webp`
- [x] Comida — `recipes/lunch.webp`
- [x] Cena — `recipes/dinner.webp`
- [x] Merienda — `recipes/snack.webp`
- [x] Puré — `recipes/puree.webp`
- [x] Para coger con la mano — `recipes/finger-food.webp`
- [x] Otra — `recipes/other.webp`

## 4. Categorías de alimento (9)

El respaldo para un alimento sin imagen propia. Hoy no se ven en ningún sitio, porque
los 79 del catálogo tienen la suya: aparecerán en los alimentos que añadáis vosotros.

- [x] Frutas — `cats/fruits.webp`
- [x] Verduras — `cats/vegetables.webp`
- [x] Cereales — `cats/grains.webp`
- [x] Carne — `cats/meat.webp`
- [x] Pescado — `cats/fish.webp`
- [x] Huevos — `cats/eggs.webp`
- [x] Legumbres — `cats/legumes.webp`
- [x] Lácteos — `cats/dairy.webp`
- [x] Otros — `cats/other.webp`

---

**Total: 79 + 4 + 7 + 9 = 99 imágenes. Ninguna pendiente.**
