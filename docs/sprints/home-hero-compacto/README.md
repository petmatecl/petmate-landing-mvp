# HOME-HERO-COMPACTO — 2 variantes para GO visual

**Sprint**: HOME-HERO-COMPACTO (parte de rama `slider-stl`).
**Fecha**: 2026-12-03.
**Pedido PO**: hero actual quedó sobredimensionado tras incorporar el slider de categorías; el selector de categoría del buscador duplica al slider. Proponer 2 variantes alternables por URL para elegir.

## Objetivo (los 3 deben cumplirse)

En **1280×800**, **1366×768** y **360×640**, sin scroll deben verse:
1. El banner (hero) completo.
2. El slider de categorías completo.
3. Al menos el **inicio** de la primera fila de tarjetas.

## Variantes

Alternables por URL en el mismo preview:

| URL | Variante | Descripción |
|---|---|---|
| `/?hero=a` | **A — Compacto** | Alto ~1/3 del original. H1 izquierda (2 líneas), campo comuna, link proveedores; foto apaisada 16:9 a la derecha. **Mobile oculta la foto** (obj ≤1/3 pantalla). |
| `/?hero=b` | **B — Franja** | Franja baja de una sola fila. H1 inline + comuna + link; sin foto (fondo slate-50 sutil). |
| `/` (default) | Original | Mientras no haya GO, el home sigue mostrando el hero histórico para no cambiar sin aprobación. |

## Capturas (contra `npm run dev` local, rama slider-stl + hero sprint)

| Variante | Resolución | Archivo |
|---|---|---|
| A | 1280×800 | [a-1280x800.png](a-1280x800.png) |
| A | 1366×768 | [a-1366x768.png](a-1366x768.png) |
| A | 360×640 | [a-360x640.png](a-360x640.png) |
| B | 1280×800 | [b-1280x800.png](b-1280x800.png) |
| B | 1366×768 | [b-1366x768.png](b-1366x768.png) |
| B | 360×640 | [b-360x640.png](b-360x640.png) |

## Checklist técnico

- [x] H1 único por página (sigue el `<h1>` del hero, cualquier variante).
- [x] Texto de apoyo: eliminado en A y B (los 3 siguen manteniendo "Encuentra..." en la variante original).
- [x] Link proveedores presente en ambas.
- [x] Imagen hero (A) usa misma URL Unsplash + mismo `fetchpriority="high"`; aspect ratio cambia a 16:9 (`aspect-[16/9]`) para apaisado — mismo asset, menos píxeles visibles.
- [x] SearchBar: sin selector de categoría (`showCategoria={false}`) — queda solo comuna + Buscar.
- [x] SearchBar: `onSubmitInline` → filtro in-place por comuna (no navega a /explorar).
- [x] Grilla del home: combina filtro comuna + categoría del slider.
- [x] "Ver todos" lleva a `/explorar` con ambos query params (`categoria` + `comuna`) si están activos.
- [x] Mobile (A + B): foto oculta (A solo tiene foto desde `lg:`, B no tiene).
- [ ] **LCP measure antes vs después**: pendiente de medición en preview Vercel con Lighthouse (bypass del PO). Expected: igual o mejor (mismo asset de foto en A, variante B sin foto reduce hero footprint sin afectar LCP del fold visible porque el slider y las cards estaban detrás del fold en el original).

## Mecánica de implementación

1. `components/Home/SearchBar.tsx`: nuevas props `showCategoria?: boolean` + `onSubmitInline?: (comuna: string) => void`.
2. `pages/index.tsx`: lee `router.query.hero`, estado `selectedComuna`, renderiza 1 de 3 heros según `heroVariant`, pasa `setSelectedComuna` al SearchBar inline. Pre-filtra la grilla por comuna antes del slider filter.
3. "Chip de filtro activo" aparece bajo el hero cuando `selectedComuna` ≠ ''. Permite "Quitar filtro" con 1 click.

## Pendiente del PO

1. Abrir preview Vercel una vez pusheado (requiere login Vercel):
   - `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/?hero=a`
   - `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/?hero=b`
   - `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/` (original)
2. Elegir A, B, o pedir ajuste. Al GO, se vuelve default el elegido (eliminar el switch `?hero`).
3. Medir LCP preview antes/después con Lighthouse. Si una variante empeora LCP, revertir.
