# SLIDER-ESTILO — Plan (variante B: color sólido + Lucide + texto)

**Fecha**: 2026-12-02. **Estado**: plan actualizado post-decisión PO (reemplaza la variante de stickers del plan anterior). Implementación entra en cola después del slider v3 (#261), antes de Tiendas.

**Decisión PO 2026-12-02 (tarde)**: no habrá stickers ni imágenes. Cada tile es color sólido por categoría + ícono Lucide de línea (los actuales del slider v3) + nombre. El mismo mapa de color aplica además a las etiquetas de categoría en service cards.

**Rama propuesta**: `slider-stl` (10 chars, dentro del presupuesto P12).

**Lo que se elimina del plan previo**:
- Carpeta `public/stickers/categorias/` y todas las especificaciones de assets PNG/WebP.
- Peso máximo 40 kB por sticker.
- Dependencia de entrega de assets por parte del PO.
- La cita literal de CLAUDE.md sobre imágenes IA queda archivada en la bitácora del día — ya no bloquea ni aplica, porque este sprint no introduce imágenes.

---

## Specs del tile

- **Fondo**: color sólido por categoría (shade intenso de Tailwind, `*-500` a `*-700` según contraste).
- **Ícono Lucide de línea** (los mismos que hay hoy en el slider v3), centrado o arriba del tile, tamaño actual.
- **Nombre** de la categoría debajo, 1-2 líneas, centrado.
- **Color de ícono y texto**: blanco O el tono más oscuro de la misma familia (`*-900`), según cuál cumpla contraste AA 4.5:1. Elección por color documentada en la tabla.
- Esquinas redondeadas generosas (`rounded-2xl` = 1 rem).
- Sin gradientes. Sin sombras pesadas.

---

## Mapa `SLUG_COLORS`

Un solo mapa en `components/Explore/CategorySlider.tsx`, exportado como `SLUG_COLORS: Record<string, { bg: string; text: string }>`.

**Valor por defecto para slug no mapeado** (categoría futura que entre al catálogo sin tocar este archivo): `{ bg: 'bg-slate-500', text: 'text-white' }` — neutro, cumple AA con margen, nunca festivo, nunca se confunde con marca ni funerarios.

**Paleta base**: verde (marca) + azul oscuro (marca) + ámbar + coral + azul + violeta + turquesa + rosa + gris sobrio para funerarios. 9 colores distintos distribuidos en 12 posiciones (11 categorías + "Todas"). Repeticiones separadas por ≥4 posiciones. Cero vecinos con el mismo color ni con familia perceptualmente cercana (emerald/teal nunca pegados, amber/orange nunca pegados, slate-700/slate-600 nunca pegados).

### Asignación propuesta (orden alfabético del carrusel, "Todas" al inicio)

| Pos | Slug | Fondo (Tailwind) | Texto | Ratio AA estimado | Verificación |
|---|---|---|---|---|---|
| 1 | todas | `bg-slate-700` (azul oscuro marca) | `text-white` | ~10:1 | ✓ AA/AAA estimado |
| 2 | adiestramiento | `bg-orange-600` | `text-white` | ~4.7:1 | verificar WebAIM pre-commit |
| 3 | cuidado | `bg-emerald-700` (verde marca) | `text-white` | ~5.5:1 | verificar |
| 4 | etologia | `bg-sky-700` | `text-white` | ~6:1 | verificar |
| 5 | fotografia | `bg-amber-500` | `text-amber-900` | ~8:1 | verificar — amber no cumple AA con white, usa text-amber-900 |
| 6 | guarderia | `bg-violet-600` | `text-white` | ~5.2:1 | verificar |
| 7 | paseos | `bg-teal-700` | `text-white` | ~5.5:1 | verificar |
| 8 | peluqueria | `bg-pink-600` | `text-white` | ~4.6:1 | verificar — puede necesitar `pink-700` para cumplir con margen |
| 9 | retratos | `bg-amber-500` | `text-amber-900` | ~8:1 | repetido (separado 4 pos de #5) |
| 10 | servicios-funerarios | `bg-slate-600` | `text-white` | ~7:1 | tono sobrio pedido por PO (gris azulado, no festivo) |
| 11 | traslado | `bg-emerald-700` | `text-white` | ~5.5:1 | repetido (separado 8 pos de #3) |
| 12 | veterinario | `bg-violet-600` | `text-white` | ~5.2:1 | repetido (separado 6 pos de #6) |

**Fallback catchall**: `bg-slate-500` + `text-white` para cualquier slug nuevo que entre al catálogo sin aparecer en el mapa.

### Verificación circular de vecindad (1→2→...→12→1)

| Par | Colores | ¿OK? |
|---|---|---|
| 1-2 | slate-700 ↔ orange-600 | ✓ (muy distintos) |
| 2-3 | orange-600 ↔ emerald-700 | ✓ |
| 3-4 | emerald-700 ↔ sky-700 | ✓ (verde vs azul claro) |
| 4-5 | sky-700 ↔ amber-500 | ✓ (opuestos) |
| 5-6 | amber-500 ↔ violet-600 | ✓ |
| 6-7 | violet-600 ↔ teal-700 | ✓ |
| 7-8 | teal-700 ↔ pink-600 | ✓ |
| 8-9 | pink-600 ↔ amber-500 | ✓ (rosa vs amarillo) |
| 9-10 | amber-500 ↔ slate-600 | ✓ |
| 10-11 | slate-600 ↔ emerald-700 | ✓ |
| 11-12 | emerald-700 ↔ violet-600 | ✓ |
| 12-1 (loop) | violet-600 ↔ slate-700 | ✓ |

Cero vecinos repetidos, cero familias cercanas pegadas.

### Verificación de contraste WebAIM (pre-commit obligatorio)

Antes del commit del PR, correr cada par `bg` / `text` contra [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) con los hex exactos de Tailwind:

- `slate-700` = `#334155`, `slate-600` = `#475569`, `slate-500` = `#64748B`, `white` = `#FFFFFF`.
- `emerald-700` = `#047857`, `emerald-900` = `#064E3B`.
- `orange-600` = `#EA580C`, `orange-900` = `#7C2D12`.
- `sky-700` = `#0369A1`, `sky-900` = `#0C4A6E`.
- `amber-500` = `#F59E0B`, `amber-900` = `#78350F`.
- `violet-600` = `#7C3AED`, `violet-900` = `#4C1D95`.
- `teal-700` = `#0F766E`, `teal-900` = `#134E4A`.
- `pink-600` = `#DB2777`, `pink-900` = `#831843`.

Si algún par no cumple 4.5:1, ajustar shade (bajar/subir una notch, o cambiar el texto a la variante `*-900` de la familia). **Tabla final con los ratios reales + decisión por color documentada en el body del PR**.

**Criterios del pedido PO — verificación**:
- ✓ Base marca presente (emerald-700 cuidado, slate-700 todas).
- ✓ Complementos armonizados (ámbar, coral=orange, azul=sky, violeta, turquesa=teal, rosa=pink).
- ✓ "Todas" con azul oscuro de marca para distinguirla del resto.
- ✓ Funerarios sobrio (`slate-600` gris azulado, no festivo).
- ✓ Repeticiones no vecinas.
- ✓ Un solo mapa con fallback para categorías futuras.
- ✓ Un sticker/color por slug — slug nuevo sin tocar el mapa cae al fallback neutro.

---

## Estado elegido (no depende solo del color)

Tres señales combinadas para que el estado activo se note sin requerir lectura de color:

- **Anillo exterior**: `ring-2 ring-offset-2 ring-slate-900` (o `ring-white` si el fondo del tile es oscuro — por par decidir en commit, para contraste del anillo mismo).
- **Aumento leve de tamaño**: `scale-[1.04]` transition 180 ms ease-out.
- **Marca de selección**: ícono Lucide `Check` 18-20 px en esquina top-right del tile, color inverso al bg (`text-white` sobre fondos oscuros, `text-slate-900` sobre amber).

**No elegidos**: mantienen color sólido tal cual, sin apagar ni overlay.

**Hover (no seleccionado)**: `scale-[1.02]` transition 150 ms ease-out. `@media (prefers-reduced-motion: reduce)` → cero transform, solo cambio sutil de `ring-opacity` o shade del borde.

**Foco teclado visible**: `focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-accent-500` separado del anillo "seleccionado" (distinto color o grosor) para que teclado-focus no se confunda con state activo.

---

## Aplicabilidad al label de categoría en service cards

El mismo `SLUG_COLORS` aplica a la pill de categoría dentro de `components/Explore/ServiceCard.tsx`. Implementación: la pill actual `<span class="bg-accent-100 text-accent-800">` pasa a consumir el mapa.

**Dos variantes** para el PR, PO decide tras preview:

- **Variante A — shade fuerte (igual al slider)**: la pill usa el mismo `bg` + `text` del mapa. Máxima consistencia visual con el slider, pero compite con la foto del servicio.
- **Variante B — shade suave**: el mismo mapa expone `bgSuave` (`*-100`) + `textSuave` (`*-900`) y la pill los consume. Mismo mapa, visualmente más calmo sobre la card.

Capturas separadas para ambas en el PR. PO decide cuál queda tras verlas.

---

## Preview + capturas

- `/` home (slider visible).
- `/explorar` (slider arriba + cards con label).
- Desktop **1280×800** + mobile **360×640**.
- Capturas con y sin categoría activa seleccionada, para mostrar el estado.
- Capturas de ambas variantes del label (A fuerte y B suave).

---

## PR plan

**Rama**: `slider-stl`.

**Scope**:
- `components/Explore/CategorySlider.tsx`: export `SLUG_COLORS`, aplicar `bg` sólido + texto inverso + estado activo con ring/scale/Check icon. Zero cambio al componente wrapper, zero cambio a los íconos Lucide del v3.
- `components/Explore/ServiceCard.tsx`: aplicar `SLUG_COLORS[slug]` a la pill (default variante A — shade fuerte; variante B queda listo para intercambiar cambiando 2 clases si el PO la prefiere).

**Tests**:
- Unit mapa: `SLUG_COLORS` tiene las 11 categorías + "todas" + fallback accesible.
- Visual regression: regen baseline `/` y `/explorar` dentro del mismo PR (es el PR que cambia esas páginas a propósito — regla PO "regenerar baseline solo en el PR que cambia la página" se cumple).
- Zero e2e específicos nuevos.

**Lighthouse pre-merge**: capturas desktop + mobile para confirmar cero regresión LCP/CLS (regla operativa P-perf: todo fix o cambio de estilo se mide en preview antes del merge).

**Merge no autónomo**. Entrega en "Pendiente del PO" con:
- Preview Vercel URL.
- Capturas 1280×800 y 360×640, con/sin selección, variantes A y B del label.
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

1. **Variante del label en card** (A shade fuerte / B shade suave).
2. **Swaps de color** si alguna repetición le molesta (emerald en 3 y 11, amber en 5 y 9, violet en 6 y 12) o si quiere ajustar el shade de alguna categoría puntual.
3. **GO visual** para merge.

El mapa `SLUG_COLORS` es un archivo chico (12 líneas efectivas); cualquier ajuste de shade o reasignación es un commit chico sobre la misma rama antes del merge.
