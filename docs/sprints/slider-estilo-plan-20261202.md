# SLIDER-ESTILO — Plan (variante B: color sólido + Lucide + texto)

**Fecha**: 2026-12-02. **Estado**: plan actualizado con ajustes de paleta del PO (2026-12-02 tarde, iteración 2). Implementación entra en cola después del slider v3 (#261), antes de Tiendas.

**Decisión PO 2026-12-02 (tarde)**: no habrá stickers ni imágenes. Cada tile con color sólido + ícono Lucide de línea (los actuales del slider v3) + nombre. El mismo mapa aplica a las etiquetas de categoría en service cards.

**Ajuste PO 2026-12-02 iter 2**: shades vivos (500/600) preferidos. Donde el blanco no cumpla AA, cambiar texto/ícono a `*-900` de la misma familia, nunca oscurecer el fondo. Cero grises en las 12 posiciones del slider; funerarios en un tono sobrio **con color** (índigo). Tokens de marca reales del proyecto (`accent-600` verde, `deep-900` azul oscuro del logo), no aproximaciones.

**Rama propuesta**: `slider-stl` (10 chars, dentro del presupuesto P12).

---

## Tokens de marca del proyecto (origen auditado)

Del `tailwind.config.js > theme.extend.colors`:

- **Verde marca**: `accent.*`, base `accent-500` = `#22C55E`. **Filled con texto blanco usa `accent-600` = `#16A34A`** (WCAG AA 4.74:1 estimado). Es el color literal del botón "Soy proveedor" del [Header.tsx:268](components/Header.tsx#L268) + de los pills activos del nav + de los CTAs primarios. Hover = `accent-700` = `#15803D`.
- **Azul oscuro del logo**: `deep.*`, base `deep-900` = `#134E4A`. Es `teal-900` del catálogo oficial Tailwind con prefix semántico `deep`. El token está explícito en el config como "base — footer, textos peso, superficies dark".

En el PR body del slider se documenta: "'Todas' usa `deep-900` (azul oscuro del logo); 'Cuidado' usa `accent-600` (verde de los botones primary)".

---

## Specs del tile

- **Fondo**: color sólido por categoría, shade vivo (`*-500` o `*-600` preferidos).
- **Ícono Lucide de línea** (los mismos del slider v3), centrado o arriba del tile, tamaño actual.
- **Nombre** de la categoría debajo, 1-2 líneas, centrado.
- **Color de ícono y texto**: blanco O el tono más oscuro de la misma familia (`*-900`), según cuál cumpla contraste AA 4.5:1. Nunca oscurecer el fondo para forzar texto blanco — mantener el shade vivo y cambiar el texto a `*-900`.
- Esquinas redondeadas generosas (`rounded-2xl` = 1 rem).
- Sin gradientes. Sin sombras pesadas.

---

## Mapa `SLUG_COLORS`

Un solo mapa en `components/Explore/CategorySlider.tsx`, exportado como `SLUG_COLORS: Record<string, { bg: string; text: string; bgSuave: string; textSuave: string }>`. Los suffixes `bgSuave` + `textSuave` quedan listos para la variante B del label en card.

**Fallback para slug no mapeado** (categoría futura que entre al catálogo sin tocar este archivo): `{ bg: 'bg-slate-500', text: 'text-white', bgSuave: 'bg-slate-100', textSuave: 'text-slate-900' }` — neutro, cumple AA con margen, nunca se confunde con marca ni funerarios. **Es el único gris del sistema**, y solo aparece para slugs que el mapa no cubre.

### Paleta base (9 colores vivos, cero grises en el slider)

| # | Color | hex base | Texto en shade vivo | Fuente |
|---|---|---|---|---|
| 1 | `accent-600` (verde marca) | `#16A34A` | `white` | Token proyecto, botón "Soy proveedor" |
| 2 | `deep-900` (azul oscuro logo) | `#134E4A` | `white` | Token proyecto, footer/logo |
| 3 | `amber-500` | `#F59E0B` | `amber-900` | Ámbar vivo |
| 4 | `orange-500` | `#F97316` | `orange-900` | Coral vivo |
| 5 | `sky-600` | `#0284C7` | `white` | Azul vivo |
| 6 | `violet-600` | `#7C3AED` | `white` | Violeta vivo |
| 7 | `teal-500` | `#14B8A6` | `teal-900` | Turquesa vivo |
| 8 | `pink-500` | `#EC4899` | `pink-900` | Rosa vivo |
| 9 | `indigo-500` | `#6366F1` | `white` | Índigo — sobrio pero con color (funerarios) |

### Asignación por slug (12 posiciones, orden de render del carrusel)

| Pos | Slug | Fondo | Texto | Ratio estimado | Nota |
|---|---|---|---|---|---|
| 1 | todas | `bg-deep-900` | `text-white` | ~9:1 | azul oscuro marca (logo) |
| 2 | adiestramiento | `bg-orange-500` | `text-orange-900` | ~6.5:1 | coral vivo |
| 3 | cuidado | `bg-accent-600` | `text-white` | ~4.7:1 | verde marca (botones) |
| 4 | etologia | `bg-violet-600` | `text-white` | ~5.2:1 | |
| 5 | fotografia | `bg-amber-500` | `text-amber-900` | ~8:1 | ámbar vivo |
| 6 | guarderia | `bg-sky-600` | `text-white` | ~4.9:1 | |
| 7 | paseos | `bg-pink-500` | `text-pink-900` | ~7:1 | rosa vivo |
| 8 | peluqueria | `bg-teal-500` | `text-teal-900` | ~7:1 | turquesa vivo |
| 9 | retratos | `bg-orange-500` | `text-orange-900` | ~6.5:1 | repetido pos 2, sep 7 |
| 10 | servicios-funerarios | `bg-indigo-500` | `text-white` | ~5.2:1 | **índigo sobrio con color**, zero gris |
| 11 | traslado | `bg-amber-500` | `text-amber-900` | ~8:1 | repetido pos 5, sep 6 |
| 12 | veterinario | `bg-violet-600` | `text-white` | ~5.2:1 | repetido pos 4, sep 8 |

**Verificación de contraste WebAIM (pre-commit obligatorio)**: correr cada par `bg`/`text` contra [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) con los hex exactos. Si algún par no llega a 4.5:1, ajustar el shade del texto (ej. probar `*-950` si existe, o cambiar a white si el fondo lo aguanta), **nunca** oscurecer el fondo a `*-700` para forzar white. Tabla final con ratios reales en el body del PR.

### Verificación circular de vecindad (1→2→...→12→1)

| Par | Colores | ¿OK? |
|---|---|---|
| 1-2 | deep-900 ↔ orange-500 | ✓ (teal-dark vs coral, muy distintos) |
| 2-3 | orange-500 ↔ accent-600 | ✓ (coral vs verde, opuestos) |
| 3-4 | accent-600 ↔ violet-600 | ✓ (verde vs violeta) |
| 4-5 | violet-600 ↔ amber-500 | ✓ (opuestos cálido/frío) |
| 5-6 | amber-500 ↔ sky-600 | ✓ (opuestos) |
| 6-7 | sky-600 ↔ pink-500 | ✓ |
| 7-8 | pink-500 ↔ teal-500 | ✓ (magenta vs turquesa) |
| 8-9 | teal-500 ↔ orange-500 | ✓ (opuestos) |
| 9-10 | orange-500 ↔ indigo-500 | ✓ (coral vs púrpura azul) |
| 10-11 | indigo-500 ↔ amber-500 | ✓ (púrpura vs amarillo, opuestos) |
| 11-12 | amber-500 ↔ violet-600 | ✓ |
| 12-1 (loop) | violet-600 ↔ deep-900 | ✓ (violeta vs teal-dark) |

Cero vecinos con el mismo color, cero familias cercanas pegadas. Distancias mínimas entre repeticiones: orange (2↔9) = 7, amber (5↔11) = 6, violet (4↔12) = 8.

### Criterios del pedido PO (iter 2) — checklist

- ✓ Shades vivos preferidos (500/600). Único shade oscuro = `deep-900` para "Todas" (porque es el logo literal) y `accent-600` (shade específico de botón primary, decisión del design system).
- ✓ Donde blanco no cumple AA, cambia el texto a `*-900` de la familia — NO oscurece el fondo. Aplica a amber, orange, teal, pink.
- ✓ Tokens de marca reales (`accent.*` + `deep.*`), no aproximaciones (`emerald-700` / `slate-700` eliminados).
- ✓ Cero grises en las 12 posiciones. `slate-500` queda solo como fallback para slug no mapeado.
- ✓ Funerarios con color (índigo `#6366F1`, sobrio pero vivo).
- ✓ "Todas" en azul oscuro de marca (`deep-900`).
- ✓ Un solo mapa con fallback para categorías futuras.

---

## Estado elegido (no depende solo del color)

Tres señales combinadas para que el estado activo se note sin requerir lectura de color:

- **Anillo exterior**: `ring-2 ring-offset-2 ring-slate-900`. Si el fondo del tile es oscuro (`deep-900`, `accent-600`, `violet-600`, `sky-600`, `indigo-500`), el anillo pasa a `ring-white` para preservar contraste del anillo mismo — decisión por tile en el commit.
- **Aumento leve de tamaño**: `scale-[1.04]` transition 180 ms ease-out.
- **Marca de selección**: ícono Lucide `Check` 18-20 px en esquina top-right del tile, color inverso al bg (`text-white` sobre fondos oscuros, `text-slate-900` sobre amber/orange/teal/pink).

**No elegidos**: mantienen color sólido tal cual, sin apagar ni overlay.

**Hover (no seleccionado)**: `scale-[1.02]` transition 150 ms ease-out. `@media (prefers-reduced-motion: reduce)` → cero transform, solo cambio sutil de `ring-opacity` o shade del borde.

**Foco teclado visible**: `focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-accent-500` (verde marca, distinto del anillo "seleccionado" `slate-900`/`white` para que teclado-focus no se confunda con state activo).

---

## Aplicabilidad al label de categoría en service cards

El mismo `SLUG_COLORS` aplica a la pill de categoría dentro de `components/Explore/ServiceCard.tsx`. **Dos variantes** entregadas en el PR como capturas separadas:

- **Variante A — shade fuerte (igual al slider)**: la pill usa `SLUG_COLORS[slug].bg` + `.text`. Máxima consistencia visual con el slider, pero compite con la foto del servicio y densa visualmente la card.
- **Variante B — shade suave**: la pill usa `SLUG_COLORS[slug].bgSuave` (`*-50` o `*-100`) + `.textSuave` (`*-900`). Mismo mapa, visualmente más calmo sobre la card.

**Recomendación previa del auditor: variante B (suave)** — no compite con la foto, mantiene el mapa coherente pero cede la jerarquía visual a la foto del servicio, que es lo que atrae el click. El slider sigue con la variante fuerte para destacar.

PO confirma A o B tras preview.

---

## Preview + capturas

- `/` home (slider visible arriba de todo).
- `/explorar` (slider arriba + cards con label).
- Desktop **1280×800** + mobile **360×640**.
- Capturas con y sin categoría activa seleccionada, para mostrar el estado.
- Capturas de ambas variantes del label (A fuerte y B suave) sobre la misma card.
- **Captura adicional con las 12 casillas visibles a la vez** — composición desktop ancho o grid 3×4 fuera del carrusel, para que el PO juzgue el conjunto completo (vecindades, repeticiones, equilibrio cromático) sin tener que hacer scroll del slider.

---

## PR plan

**Rama**: `slider-stl`.

**Scope**:
- `components/Explore/CategorySlider.tsx`: export `SLUG_COLORS`, aplicar `bg` sólido + texto correcto por tile + estado activo con ring/scale/Check icon. Zero cambio al componente wrapper, zero cambio a los íconos Lucide del v3.
- `components/Explore/ServiceCard.tsx`: aplicar `SLUG_COLORS[slug].bgSuave` + `.textSuave` a la pill (variante B default, recomendación auditor; variante A queda disponible cambiando 2 clases si el PO la prefiere tras preview).

**Tests**:
- Unit mapa: `SLUG_COLORS` tiene las 11 categorías + "todas" + fallback accesible.
- Visual regression: regen baseline `/` y `/explorar` dentro del mismo PR (regla PO "regenerar baseline solo en el PR que cambia la página" se cumple).
- Zero e2e específicos nuevos.

**Lighthouse pre-merge**: capturas desktop + mobile para confirmar cero regresión LCP/CLS.

**Merge no autónomo**. Entrega en "Pendiente del PO" con:
- Preview Vercel URL.
- Capturas 1280×800 + 360×640, con/sin selección, variantes A y B del label.
- **Captura 12 casillas a la vez** (vista de conjunto).
- Tabla contraste WebAIM con ratios reales verificados.
- Resumen Lighthouse pre-merge preview vs baseline prod.

---

## Orden actualizado en la cola

```
#275 home-mask → #274 gastos-upd → #272 nudge-skips → #273 prim-serv-a
→ #264 cb-mob-3 → #265 resend-split → #261 slider-cat → #271 cron-health
→ #267 sitemap-cat → slider-stl → Tiendas → prim-serv-b
```

`slider-stl` adelanta a Tiendas para que el PO vea el estilo pronto; Tiendas hereda el mismo `SLUG_COLORS` al aterrizar (zero código extra para Tiendas, solo importar el mapa).

---

## Lo que el PO decide después del preview

1. **Variante del label en card** (A shade fuerte / B shade suave — recomendación previa del auditor = B).
2. **Swaps de color** si alguna repetición le molesta (orange en 2 y 9, amber en 5 y 11, violet en 4 y 12) o si quiere ajustar algún shade puntual.
3. **GO visual** para merge.

El mapa `SLUG_COLORS` es un archivo chico; cualquier ajuste de shade o reasignación es un commit chico sobre la misma rama antes del merge.
