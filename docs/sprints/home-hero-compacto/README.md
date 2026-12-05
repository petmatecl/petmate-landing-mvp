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

## LCP medición local round 2 (post-fixes) — 2026-12-03

**Fixes aplicados tras round 1** (commit `fdd9ca1` capturó el baseline rojo; este commit los resuelve):

1. **Hero variant resuelto en el server** (`getServerSideProps` lee `?hero=` → prop al componente). Antes: `router.query.hero` leído client-side → mismatch SSR/hidratación → swap de hero post-hidratación → CLS 0.5-0.6. Ahora: HTML inicial tiene el hero correcto → cero swap → CLS 0.
2. **`min-h-[260px] lg:min-h-[180px]`** en hero A y **`min-h-[200px] lg:min-h-[80px]`** en hero B — reserva altura inicial para absorber variación de render.
3. **`priority={true}`** en la PRIMERA ServiceCard de la grilla cuando `heroVariant === 'b'` (sin foto hero) — mueve el LCP target a un elemento priorizado. En A y original, la foto del hero sigue con priority; la primera card sigue lazy.

### Tabla round 2 (build prod rama slider-stl + fixes round 2)

| Variante | Viewport | LCP | FCP | CLS | TBT | Perf | Vs baseline (r2) |
|---|---|---|---|---|---|---|---|
| Original | desktop | 1.1 s | 0.4 s | 0.001 | 0 ms | 97 | baseline |
| A compacto | desktop | 1.0 s | 0.4 s | 0.001 | 0 ms | 98 | **LCP ✓ · CLS ✓ · Perf ✓** |
| B franja | desktop | **0.6 s** | 0.4 s | 0.001 | 0 ms | 99 | **LCP mejora · CLS ✓ · Perf ✓** |
| Original | mobile | 4.8 s | 2.0 s | 0 | 140 ms | 79 | baseline |
| A compacto | mobile | 4.7 s | 2.0 s | 0 | 240 ms | 76 | **LCP ✓ · CLS ✓** |
| B franja | mobile | **3.6 s** | 2.0 s | 0 | 140 ms | 86 | **LCP mejora · CLS ✓ · Perf ✓** |

### Veredicto round 2

- **Ambas variantes cumplen el gate del PO**: LCP igual o mejor que original + CLS <0.1 (todos en 0 / 0.001).
- B mobile LCP mejoró de 6.0s (r1) → 3.6s (r2) tras el priority al primer card. El target del LCP es ahora la primera foto del grid, priorizada.
- B desktop LCP MEJORA baseline (0.6s vs 1.1s) porque sin foto hero, el primer elemento grande ya renderizado es más chico.
- CLS en todas es ≤0.001 (fix SSR resolvió el swap post-hidratación).

**El PO ya puede elegir A o B puramente por lo visual.** Los números técnicos no vetan a ninguna.

### Tabla round 1 (pre-fixes — preservada para auditoría)

<details>
<summary>Ver mediciones round 1 (baseline rojo, antes de SSR + priority)</summary>

| Variante | Viewport | LCP | CLS | Perf |
|---|---|---|---|---|
| Original | desktop | 1.0 s | 0.001 | 99 |
| A | desktop | 1.0 s | 0.168 | 92 |
| B | desktop | 1.0 s | 0.322 | 83 |
| Original | mobile | 3.6 s | 0.004 | 88 |
| A | mobile | 2.0 s | 0.593 | 74 |
| B | mobile | **6.0 s** | 0.643 | 53 |

Causas identificadas en r1 (todas resueltas en r2):
- CLS alto A/B: `router.query.hero` leído client-side post-hidratación → swap de hero de original al elegido → shift del contenedor. Fix: SSR del variant.
- LCP B mobile 6.0s: sin foto hero, el LCP element saltaba a la primera foto de card (lazy sin priority). Fix: priority a primera card cuando heroVariant='b'.

</details>

## LCP medición local round 1 (histórico, pre-fixes)

Lighthouse CLI + Chrome headless. Preset desktop + mobile default. Perf solo.

| Variante | Viewport | LCP | FCP | CLS | TBT | Perf | Veredicto vs baseline |
|---|---|---|---|---|---|---|---|
| Original | desktop | 1.0 s | 0.4 s | 0.001 | 0 ms | 99 | baseline |
| A compacto | desktop | 1.0 s | 0.2 s | 0.168 | 0 ms | 92 | LCP ✓ · CLS ✗ regresión |
| B franja | desktop | 1.0 s | 0.4 s | 0.322 | 0 ms | 83 | LCP ✓ · CLS ✗ regresión |
| Original | mobile | 3.6 s | 2.0 s | 0.004 | 110 ms | 88 | baseline |
| A compacto | mobile | 2.0 s | 2.0 s | 0.593 | 130 ms | 74 | LCP ✓ (mejor) · CLS ✗ |
| B franja | mobile | 6.0 s | 2.0 s | 0.643 | 120 ms | 53 | **LCP ✗ PEOR 2.4s** · CLS ✗ |

### Hallazgos críticos

1. **B mobile LCP 6.0 s vs baseline 3.6 s — viola la restricción PO "no puede empeorar"**. Causa raíz identificada (lcp-breakdown insight): el LCP element pasa de la foto hero del original (priority) a la primera foto de card (`img.object-cover` con `loading="lazy"`, Supabase Storage). En B no hay foto hero → el LCP salta al primer elemento grande que entra al fold, que es una foto card lazy no priorizada. B mobile confirmada con 3 runs (6.0 / 6.1 / 6.0 s — no es flake).
2. **CLS regresión en A y B** (0.168–0.643) vs original 0.001–0.004. Causa raíz (layout-shifts audit): el propio contenedor `<div class="flex-1 max-w-xl w-full">` (A) y `<div class="flex flex-col lg:flex-row...">` (B) emiten un shift grande (0.58–0.64) al hidratar — probable interacción entre altura inicial del hero reducido + el slider que entra abajo + el input combobox del SearchBar que recalcula al hidratar JS. Original no sufre esto porque la foto hero reserva altura fija.

### Para que B sea viable en mobile (si el PO aún quiere B)

Opciones de fix para subsiguientes sprints:
- **Añadir `priority + fetchpriority='high'` a la primera foto de card del grid** cuando `heroVariant === 'b'` (sin foto hero). Mueve el LCP target a un elemento priorizado.
- **Definir altura mínima fija del contenedor del hero** (ej. `min-h-[120px]`) para evitar el shift de layout al hidratar.
- **Pre-renderizar el slider SSR con `min-h-[80px]`** si aún no lo tiene.

### Para A: aceptable en LCP, requiere fix CLS pre-prod

- Fix CLS 0.593 mobile: mismo patrón que B (altura mínima del contenedor hero + SearchBar input con dimensiones initial-state). Sin el fix, A no cumple Core Web Vitals (CLS >0.1 falla).

### Decisión pendiente del PO

Con estos datos:
- **A es viable** con fix CLS (sprint de ~1h aparte). LCP mejora en mobile, empata en desktop.
- **B no es viable en mobile como está** (LCP + CLS ambos empeoran). Requiere rediseño o fix doble (priority a primer card + altura hero fijada).
- **Original sigue cumpliendo todas las métricas**. Si el PO decide quedarse con el diseño actual tras ver las variantes, cero fix necesario.

## Plan post-GO (cuando el PO elija A o B)

Pasos a aplicar en el PR final de merge a `main`, para dejar el hero elegido como **default estático** + regresar a la configuración de performance óptima:

1. **Hardcodear la variante elegida** en `pages/index.tsx`:
   - Reemplazar el bloque ternario `heroVariant === 'a' ? ... : heroVariant === 'b' ? ... : (original)` por solo el bloque A o B (el elegido). Elimina las otras 2 variantes del JSX.
   - Eliminar el estado `initialHeroVariant` y la prop `initialHeroVariant` del componente + de `HomePageProps`.
2. **Volver a `getStaticProps` + ISR**:
   - Reemplazar `export async function getServerSideProps(context)` por `export async function getStaticProps()`.
   - Remover la lectura de `context.query.hero` y el pass-through `initialHeroVariant` del return.
   - Restaurar `revalidate: 30` en el return.
3. **Preservar los fixes de perf**:
   - Mantener el `min-h-*` del hero elegido (reserva altura → CLS 0).
   - Si B es el elegido: mantener `priority={idx === 0}` en el primer ServiceCard del grid (sin el gate `heroVariant === 'b'` — siempre priority a la primera card cuando no hay foto hero).
   - Si A es el elegido: dejar primer ServiceCard sin priority (la foto hero mantiene priority, no competencia por LCP).
4. **Eliminar la prop `showCategoria` del SearchBar** si solo se usó desde este sprint (pero no si otro caller la necesita — grep antes de borrar).
5. **Nueva medición Lighthouse final**: ISR contra ISR (hero elegido vs baseline original), desktop + mobile. Mediana de 3 runs cada combinación. Tabla final en PR description. **Criterio de merge**: LCP ≤ baseline + CLS <0.1 en ambos viewports.
6. **Eliminar la sección "LCP round 2" de este README** (queda como commit history); el PR final cita la tabla ISR-vs-ISR como fuente de verdad del merge.

## Pendiente del PO

### Enlaces exactos del preview Vercel (requieren login Vercel del PO)

- **Hero original**: `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/`
- **Variante A compacto**: `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/?hero=a`
- **Variante B franja**: `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/?hero=b`

### Tareas del PO en el preview

1. **Elegir hero** entre A, B o mantener original. Con los datos LCP arriba: A es favorito técnico, B necesita fix o rediseño.
2. **Revisar colores del slider (variante B del estilo de colores — `bgSuave` + `textSuave`)** navegando a `/explorar`:
   - El slider de categorías en `/explorar` usa `variant='filtro'` que renderiza los pills con los colores suaves del mapa `SLUG_COLORS.bgSuave` + `textSuave`.
   - Confirmar legibilidad de los 2 borderline WCAG (`guarderia` sky-600 + `servicios-funerarios` indigo-500 con texto blanco) contra fotos reales — tabla en [docs/sprints/slider-stl-contraste-wcag-20261203.md](../slider-stl-contraste-wcag-20261203.md).
3. **Las dos variantes de etiqueta en las tarjetas**:
   - **Variante `vitrina` (fondo sólido, `SLUG_COLORS.bg` + `text`)**: visible en el **slider del home `/`** (tiles grandes con icono + nombre, fondo pleno color).
   - **Variante `filtro` (fondo suave, `SLUG_COLORS.bgSuave` + `textSuave`)**: visible en los **pills de categoría dentro de las ServiceCards** tanto del home como de `/explorar` (chip pequeño en la esquina superior izquierda de cada card, con fondo claro y texto oscuro de la familia del color). Ejemplo en captura [docs/sprints/slider-stl-capturas/02-explorar-desktop-fullpage-1280.png](../slider-stl-capturas/02-explorar-desktop-fullpage-1280.png): "Retratos de Mascotas" (orange-100 + orange-900), "Paseo de Perros" (pink-100 + pink-900), etc.
4. **Captura 12 casillas slider**: [docs/sprints/slider-stl-capturas/06-home-slider-12-casillas-1280.png](../slider-stl-capturas/06-home-slider-12-casillas-1280.png) + [07-home-slider-fin-scroll-1280.png](../slider-stl-capturas/07-home-slider-fin-scroll-1280.png) (scroll inicio + fin del slider cubren los 11 tiles canónicos — Etología ausente del home CATEGORIES_DISPONIBLES, issue aparte).
5. **Tabla de contraste WCAG**: en [docs/sprints/slider-stl-contraste-wcag-20261203.md](../slider-stl-contraste-wcag-20261203.md) — 12 slugs analíticos, 2 borderline a verificar empírico.
6. Al GO de un hero (A o B), se vuelve default + se elimina el switch `?hero` + se aplica el fix CLS correspondiente.
