# Las imágenes de la app

Ya no falta ninguna. Son **99**, todas hechas con Gemini y convertidas a WebP:

| Grupo | Cuántas | Dónde sale |
| --- | --- | --- |
| Alimentos | 79 | Lista de alimentos, fichas, recetas, planificador |
| Portadas de receta | 7 | Cabecera de cada receta, una por categoría |
| Tipos de comida | 4 | Junto a «Desayuno», «Comida», «Merienda» y «Cena» |
| Categorías | 9 | Solo de recambio, en un alimento sin foto propia |

Las de categoría no se ven hoy en ningún sitio: la app las usa cuando un alimento no
tiene foto, y los 79 del catálogo la tienen. Aparecerán en los alimentos que añadáis
vosotros a mano.

## Si añadís un alimento nuevo

La app encuentra la imagen sola, por el nombre, sin tocar código. Basta con dejar el
archivo donde toca y con el nombre que toca:

| Imagen | Carpeta | Nombre |
| --- | --- | --- |
| Alimento | `src/assets/foods/` | el nombre **en inglés** del catálogo, en minúsculas y con guiones: `Olive oil` → `olive-oil.webp`, `Soy / tofu` → `soy-tofu.webp` |
| Portada de receta | `src/assets/recipes/` | `breakfast`, `lunch`, `dinner`, `snack`, `puree`, `finger-food`, `other` |
| Tipo de comida | `src/assets/meals/` | `breakfast`, `lunch`, `snack`, `dinner` |
| Categoría | `src/assets/cats/` | `fruits`, `vegetables`, `grains`, `meat`, `fish`, `eggs`, `legumes`, `dairy`, `other` |

Si el nombre no cuadra, no se rompe nada: sale el emoji de siempre.

## Cómo se piden y se preparan

El prompt que funcionó, con el estilo (fondo crema **#FAF8F3**, cenital, sin manos ni
texto) y la razón de cada medida, está en `prompt-imagenes.md`. Dos cosas aprendidas
por el camino:

- **Pídele que escriba debajo de cada imagen a qué corresponde.** Sin eso, cuatro
  pescados blancos o dos aves son indistinguibles y hay que adivinar.
- **Di que se distingan entre sí** cuando varias imágenes de un mismo bloque puedan
  parecerse. Los cuatro tipos de comida salen a 23 píxeles: ahí solo sobrevive el
  color, así que cada uno lleva el suyo.

Las fotos llegan en JPG y se convierten antes de entrar al repositorio: 800 × 800 las
cuadradas, 1600 × 900 las portadas, WebP de calidad 80. Pesan entre 6 y 40 KB y viven
en `src/assets`, no en `public/`, para que Vite las versione y queden fuera de la
caché del service worker.
