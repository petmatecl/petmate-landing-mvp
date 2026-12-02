# SLIDER-ESTILO — Plan (post slider v3 + Tiendas + PRIMER-SERVICIO)

**Fecha**: 2026-12-02. **Estado**: plan + especificación de assets. Implementación esperando los stickers del PO.

**Pedido PO 2026-12-02**: el slider v3 está aprobado visualmente pero PO lo encuentra "estéticamente plano". Siguiente paso = más color + stickers 2D con borde blanco. Aplicable después al componente "Tiendas" y a cards de categoría en otras páginas.

**Orden**: después de Tiendas (jueves 03-12 GO visual) y PRIMER-SERVICIO (Fix A + eventual Fix 2.b publicación mínima). NO desplaza prioridades.

---

## Specs de los stickers que el PO entrega

**Carpeta**: `public/stickers/categorias/` (la crea el PR al mergear). Nombres por slug exacto de categoría:

| Slug categoría | Archivo esperado |
|---|---|
| cuidado | `cuidado.png` |
| paseos | `paseos.png` |
| peluqueria | `peluqueria.png` |
| veterinario | `veterinario.png` |
| adiestramiento | `adiestramiento.png` |
| guarderia | `guarderia.png` |
| fotografia | `fotografia.png` |
| traslado | `traslado.png` |
| retratos | `retratos.png` |
| etologia | `etologia.png` |
| servicios-funerarios | `servicios-funerarios.png` |
| todas | `todas.png` (opcional — fallback LayoutGrid si no existe) |

**Formato**: PNG o WebP con transparencia (fondo transparente obligatorio). WebP es ~30% más liviano a misma calidad; aceptado por `next/image` sin config adicional.

**Dimensiones @2x (archivo que entregas)**:
- **128×128 px** (~90-130 px visible renderizado según variant filtro o vitrina, @2x es el tamaño del asset que entregas).

**Peso máximo por archivo**: **40 kB**. Más allá degrada LCP del home + CLS de Section 2 (slider). Si al exportar sobrepasa 40 kB:
- PNG → comprimir con tinypng.com o imagemin.
- WebP → `cwebp -q 85` (default) baja ~20% vs PNG a igual calidad percibida.

**Estilo visual** (guía para el ilustrador — PO decide quién lo hace):
- Sticker 2D plano.
- **Borde blanco grueso** (3-6 px @2x) todo alrededor del sticker. El borde blanco es el identificador visual del estilo.
- Sombra suave 2-4 px opacidad 15-25% para que "flote" sobre el tile.
- Paleta coherente entre stickers (misma saturación + rango de valor). PO decide paleta base.
- Sujeto claro por slug: cada categoría tiene 1 personaje/objeto principal centrado. Ejemplos sugeridos (PO decide final):
  - cuidado → casita con corazón.
  - paseos → correa + huella.
  - peluqueria → tijeras + mechón pelo.
  - veterinario → maletín médico + cruz.
  - etologia → cerebro + corazón.
  - fotografia → cámara retro.

**Entrega del PO al auditor**: los 11-12 archivos subidos al chat como adjuntos o vía carpeta compartida. El auditor los pone en `public/stickers/categorias/` y abre PR.

---

## Mapa de color por slug (auditor define, PO ajusta)

Un solo mapa en `components/Explore/CategorySlider.tsx` (export const `SLUG_COLORS: Record<string, { bgSuave: string; bgIntensa: string; text: string }>`). Cada color pasa contraste AA (4.5:1) para el texto blanco o slate-900 según bg.

| Slug | bg suave (estado inactivo) | bg intensa (activo) | Text |
|---|---|---|---|
| todas | `bg-slate-50` | `bg-slate-200` | `text-slate-900` |
| cuidado | `bg-amber-50` | `bg-amber-200` | `text-amber-900` |
| paseos | `bg-sky-50` | `bg-sky-200` | `text-sky-900` |
| peluqueria | `bg-pink-50` | `bg-pink-200` | `text-pink-900` |
| veterinario | `bg-emerald-50` | `bg-emerald-200` | `text-emerald-900` |
| adiestramiento | `bg-orange-50` | `bg-orange-200` | `text-orange-900` |
| guarderia | `bg-violet-50` | `bg-violet-200` | `text-violet-900` |
| fotografia | `bg-indigo-50` | `bg-indigo-200` | `text-indigo-900` |
| traslado | `bg-cyan-50` | `bg-cyan-200` | `text-cyan-900` |
| retratos | `bg-rose-50` | `bg-rose-200` | `text-rose-900` |
| etologia | `bg-lime-50` | `bg-lime-200` | `text-lime-900` |
| servicios-funerarios | `bg-stone-50` | `bg-stone-200` | `text-stone-900` |

Verificación contrast ratio (WebAIM): slate-900 sobre todos los `*-50` da > 15:1 (AAA). Sobre los `*-200` baja a ~7-10:1 según tono, todos > 4.5:1 (AA). Mantener ambos estados en el mismo PR.

---

## Cambios al componente CategorySlider

### Visual

- Tile cambia de `icon (Lucide) 28px` a `<Image src="/stickers/categorias/<slug>.png" width={90} height={90} alt="" />` en el centro-arriba del tile.
- Fallback cuando falta el PNG: el icono Lucide actual sigue presente como respaldo (se renderiza condicional `{ hasSticker ? <Image /> : <Icon /> }`). Detección: cargar imagen con `onError` → set state `hasSticker=false`.
- Sticker "sobresale levemente del tile": `translate-y-[-8px]` o `-mt-2` al top. Sombra suave `drop-shadow-md` o SVG filter custom si drop-shadow no da calidad.
- Color de fondo del tile: `SLUG_COLORS[slug].bgSuave` (inactivo), `SLUG_COLORS[slug].bgIntensa` + `ring-2 ring-offset-2 ring-accent-500` (activo).
- Texto label debajo del sticker, 2 líneas, centrado, `SLUG_COLORS[slug].text`.

### Interacción

- Hover desktop: `transform rotate-[-2deg]` + `scale-[1.03]` transition 200 ms.
- `@media (prefers-reduced-motion: reduce)`: cero transforma, solo cambia bg + ring.
- Tap mobile: ring activo + `transform scale-[0.98]` 100 ms.

### Performance

- Las 12 imágenes @2x se precargan con `next/image` + `priority={false}` (lazy) excepto la primera 3-4 visibles → `priority` para esas. CategorySlider recibe prop `prioritySlugs: string[]` que marca cuáles son first-visible.
- Formato automático WebP via Next Image si el browser lo soporta (default Next 15).
- LCP target: cero regresión (los stickers son 128×128 @2x = ~90 kB total si WebP, ~160 kB si PNG). El home-desktop actual tiene LCP ~1.8s; no debería degradar.

---

## Aplicabilidad a otras páginas

### Tiendas (post-merge Tiendas)
- La misma lógica de sticker + color aplica a las "categorías de tienda" (nuevas, definidas en migration Tiendas v2). PR separado tras merge Tiendas.

### Cards de categoría en /explorar + landings /[categoria]
- Los links de categoría en el Footer + sidebar /explorar actualmente son texto plano. Mismo pattern sticker + color aplica como refuerzo visual en esas superficies. PR separado tras aterrizar el slider con stickers.

---

## PR plan

**Rama**: `slider-stk` (10 chars). Crear tras:
1. Merge de Tiendas (jueves 03-12 estimado post GO visual PO).
2. Merge de PRIMER-SERVICIO Fix A (PR #273 cuando CI cierra).
3. Decisión PO sobre Fix 2.b publicación mínima.
4. **Entrega del PO** de los 11-12 stickers al auditor.

**Scope del PR**:
- Agrega los stickers a `public/stickers/categorias/`.
- Mapa `SLUG_COLORS` + reemplazo de icon-fallback-first → sticker-primary-icon-fallback en `CategorySlider.tsx`.
- Clases CSS del tile nuevo (bg color + ring activo + transform hover respetando prefers-reduced-motion).
- Smoke manual: captura desktop (1280×800) + mobile (360×640) del home y /explorar.

**Tests**:
- No se agregan tests e2e nuevos (visual regression cae en el baseline general).
- Lighthouse pre-merge para confirmar cero regresión LCP/CLS.

**Merge no autónomo**. Preview + capturas + sección "Pendiente del PO" en el status con "GO visual slider-stk".

**Fuera de scope en este PR**:
- Stickers de Tiendas (sprint propio).
- Stickers de cards categoría en /explorar + landings (sprint propio).
- Sistema de versionado de stickers (si hay que refrescar paleta trimestralmente — sprint post-launch si la señal lo justifica).

---

## Lo que el PO tiene que hacer

1. **Decidir origen de los stickers**. La regla que hoy existe en CLAUDE.md sobre imágenes NO prohíbe explícitamente IA fuera del blog — aplica solo a `lib/blogData.ts` (field `coverImage`) y a los `<img>` dentro del `content` de posts. Cita literal:

   > "**Imágenes del blog deben ser reales**: fotos de bancos gratuitos (Unsplash, Pexels, Pixabay), capturas reales de la plataforma, o fotos propias con autorización escrita. **Prohibidas**: imágenes generadas con IA, logos o marcas de agua visibles, personas con cara frontal reconocible, perros o gatos con rasgos artificiales. Regla aterrizada 2026-11-19 (sprint `blog-img-fix`) y actualizada 2026-11-20 PM (sprint `blog-img-unsplash`) cuando el PO decidió permitir Unsplash/Pexels/Pixabay tras la auditoría inicial que encontró 4/7 covers eran IA + 3/7 eran stock. [...] Aplica a `lib/blogData.ts` (field `coverImage`) y a cualquier `<img>` dentro del `content` HTML/Markdown del post."
   >
   > — CLAUDE.md § convenciones de código, línea 126. Fecha aterrizaje: 2026-11-19 (ampliada 2026-11-20). Motivo original: audit `docs/auditorias/blog-imagenes-ia-20261119.md` encontró 4 de 7 covers de blog eran IA + 3 de 7 eran stock sin autorización.

   **Implicación para stickers del slider**: la regla NO cubre superficies fuera del blog hoy. El PO decide si los stickers del slider:
   - (a) Ilustración propia / freelance humano (fuera del alcance de la regla original, totalmente permitido).
   - (b) Ilustración generada con IA (estrictamente la regla del blog no la prohíbe para esta superficie, pero el PO puede extenderla si quiere coherencia).
   - (c) Stock libre con estilo coherente (Freepik / Flaticon / etc., atribuyendo si corresponde).

   El auditor NO decide esto. El PO responde antes de arrancar el PR.

2. **Entregar los 11-12 stickers** según specs (PNG/WebP transparente, 128×128 @2x, borde blanco, sombra suave, < 40 kB c/u).
3. **Ajustar el mapa `SLUG_COLORS`** si quiere paletas distintas (auditor propone default arriba, PO modifica si tiene preferencias).
4. **GO visual** post-preview Vercel.
