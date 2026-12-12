# Prompt para las imágenes que faltan

Ya están los 79 alimentos, las 7 portadas de receta y los 4 tipos de comida. Quedan
**9 imágenes, las de categoría**, y son las menos urgentes de todas: esa imagen solo
aparece cuando un alimento **no** tiene foto propia, y como los 79 del catálogo ya la
tienen, hoy no se vería ninguna. Solo saldría en los alimentos que creéis vosotros a
mano y dejéis sin foto. Se dibujan a 36 píxeles.

Pídele que escriba debajo de cada imagen a qué corresponde.

---

## Las 9 categorías

> Necesito 9 bodegones pequeños para los grupos de alimentos de una app infantil.
> Escribe debajo de cada uno a qué grupo corresponde.
>
> - Fotografía realista, cenital, cuadrada 1:1, 1024 × 1024 px.
> - Fondo liso crema **#FAF8F3**, luz suave, sin texto ni manos.
> - **Tres o cuatro piezas** del grupo, agrupadas en el centro, nada más.
>
> 1. **Frutas** — manzana, plátano y fresas.
> 2. **Verduras** — zanahoria, brócoli y calabacín.
> 3. **Cereales y granos** — un cuenco de arroz, otro de avena y una rebanada de pan.
> 4. **Carne** — un filete, una pechuga y una chuleta, crudos.
> 5. **Pescado** — dos lomos de pescado blanco y uno de salmón, crudos.
> 6. **Huevos** — dos huevos enteros y uno abierto en su cáscara.
> 7. **Legumbres** — tres montoncitos: lentejas, garbanzos y alubias blancas.
> 8. **Lácteos** — un vaso de leche, un cuenco de yogur y una cuña de queso.
> 9. **Otros alimentos** — una aceitera, unas ramas de canela y un cuenco de crema de
>    frutos secos.

---

## Dónde van los archivos

Se sueltan en `src/assets/` y la app los recoge sola, sin tocar código:

| Imagen | Carpeta | Nombre |
| --- | --- | --- |
| Portada de receta | `src/assets/recipes/` | `breakfast.webp`, `lunch.webp`, `dinner.webp`, `snack.webp`, `puree.webp`, `finger-food.webp`, `other.webp` — **hechas** |
| Tipo de comida | `src/assets/meals/` | `breakfast.webp`, `lunch.webp`, `snack.webp`, `dinner.webp` — **hechas** |
| Categoría | `src/assets/cats/` | `fruits.webp`, `vegetables.webp`, `grains.webp`, `meat.webp`, `fish.webp`, `eggs.webp`, `legumes.webp`, `dairy.webp`, `other.webp` |
| Alimento | `src/assets/foods/` | el nombre **en inglés** del catálogo, en minúsculas y con guiones |

Las fotos llegan en JPG y se convierten a WebP antes de entrar al repositorio: 800 ×
800 las cuadradas, 1600 × 900 las portadas. Ver `docs/prompt-imagenes.md` para el
detalle de la conversión y de por qué viven en `src/assets` y no en `public/`.
