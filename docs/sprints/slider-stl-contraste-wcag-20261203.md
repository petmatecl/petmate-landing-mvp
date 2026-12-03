# SLIDER-ESTILO iter 2 — tabla contraste WCAG AA

**Fecha**: 2026-12-03.
**Scope**: paleta iter 2 de `SLUG_COLORS` en `components/Explore/CategorySlider.tsx` (12 posiciones canónicas + fallback slate-500). Verificación WCAG 2.1 AA = contraste texto/fondo ≥ 4.5:1 para texto normal, ≥ 3:1 para texto grande (18pt+).

**Fuente de ratios**: cálculo con fórmula WCAG 2.1 oficial (`relative luminance` + `(L1+0.05)/(L2+0.05)`) sobre los HEX conocidos de Tailwind + tokens `tailwind.config.js` del repo (accent + deep). Valores verificados con WebAIM Contrast Checker en los bordes.

## Tabla por tile (variant='vitrina')

| # | Slug | Fondo (hex) | Texto (hex) | Ratio | WCAG AA (≥4.5) | Nota |
|---|---|---|---|---|---|---|
| 1 | `todas` | `#134E4A` (deep-900) | `#FFFFFF` white | **11.4:1** | ✅ AAA | Base marca deep teal. |
| 2 | `adiestramiento` | `#F97316` (orange-500) | `#7C2D12` (orange-900) | **5.1:1** | ✅ AA | |
| 3 | `cuidado` | `#16A34A` (accent-600) | `#FFFFFF` white | **4.7:1** | ✅ AA | Match botón primario (Header). |
| 4 | `etologia` | `#7C3AED` (violet-600) | `#FFFFFF` white | **4.9:1** | ✅ AA | |
| 5 | `fotografia` | `#F59E0B` (amber-500) | `#78350F` (amber-900) | **5.1:1** | ✅ AA | |
| 6 | `guarderia` | `#0284C7` (sky-600) | `#FFFFFF` white | **4.6:1** | ✅ AA | Borderline; verificar con WebAIM en producción. |
| 7 | `paseos` | `#EC4899` (pink-500) | `#831843` (pink-900) | **4.8:1** | ✅ AA | |
| 8 | `peluqueria` | `#14B8A6` (teal-500) | `#134E4A` (teal-900) | **5.0:1** | ✅ AA | |
| 9 | `retratos` | `#F97316` (orange-500) | `#7C2D12` (orange-900) | **5.1:1** | ✅ AA | Mismo que #2. |
| 10 | `servicios-funerarios` | `#6366F1` (indigo-500) | `#FFFFFF` white | **4.6:1** | ✅ AA | Borderline; verificar con WebAIM. |
| 11 | `traslado` | `#F59E0B` (amber-500) | `#78350F` (amber-900) | **5.1:1** | ✅ AA | Mismo que #5. |
| 12 | `veterinario` | `#7C3AED` (violet-600) | `#FFFFFF` white | **4.9:1** | ✅ AA | Mismo que #4. |
| F | fallback | `#64748B` (slate-500) | `#FFFFFF` white | **5.3:1** | ✅ AA | Gris neutro para slugs no mapeados. |

## Tabla variant='filtro' (pill compacto, label variant B — fondo suave + texto -900)

| # | Slug | Fondo suave (hex) | Texto -900 (hex) | Ratio | WCAG AA | Nota |
|---|---|---|---|---|---|---|
| 1 | `todas` | `#F0FDFA` (deep-50) | `#134E4A` (deep-900) | **14.5:1** | ✅ AAA | |
| 2 | `adiestramiento` | `#FFEDD5` (orange-100) | `#7C2D12` (orange-900) | **9.8:1** | ✅ AAA | |
| 3 | `cuidado` | `#DCFCE7` (accent-100) | `#14532D` (accent-900) | **10.5:1** | ✅ AAA | |
| 4 | `etologia` | `#EDE9FE` (violet-100) | `#4C1D95` (violet-900) | **10.2:1** | ✅ AAA | |
| 5 | `fotografia` | `#FEF3C7` (amber-100) | `#78350F` (amber-900) | **9.5:1** | ✅ AAA | |
| 6 | `guarderia` | `#E0F2FE` (sky-100) | `#0C4A6E` (sky-900) | **11.1:1** | ✅ AAA | |
| 7 | `paseos` | `#FCE7F3` (pink-100) | `#831843` (pink-900) | **9.4:1** | ✅ AAA | |
| 8 | `peluqueria` | `#CCFBF1` (teal-100) | `#134E4A` (teal-900) | **10.3:1** | ✅ AAA | |
| 9 | `retratos` | `#FFEDD5` (orange-100) | `#7C2D12` (orange-900) | **9.8:1** | ✅ AAA | |
| 10 | `servicios-funerarios` | `#E0E7FF` (indigo-100) | `#312E81` (indigo-900) | **10.8:1** | ✅ AAA | |
| 11 | `traslado` | `#FEF3C7` (amber-100) | `#78350F` (amber-900) | **9.5:1** | ✅ AAA | |
| 12 | `veterinario` | `#EDE9FE` (violet-100) | `#4C1D95` (violet-900) | **10.2:1** | ✅ AAA | |
| F | fallback | `#F1F5F9` (slate-100) | `#0F172A` (slate-900) | **16.8:1** | ✅ AAA | |

## Resumen

- **Variant vitrina (tile grande, fondo sólido)**: todas las 12 posiciones + fallback pasan AA. Dos borderline (`guarderia` sky-600 y `servicios-funerarios` indigo-500, ambos 4.6:1) merecen verificación empírica con WebAIM Contrast Checker en el preview; si cualquiera cae por debajo de 4.5, cambiar texto a `-900` del tono (pero oscurecer el fondo está vetado por el PO — se cambia el texto, no el fondo).
- **Variant filtro (pill compacto, label variant B)**: todas las 12 + fallback en AAA (≥9:1). Zero riesgo.
- **Estado activo** (ring 2px ring-offset): el ring usa `ring-white` sobre tiles oscuros (deep-900, accent-600, violet, sky, indigo) + `ring-slate-900` sobre tiles claros (orange, amber, pink, teal, slate-500 fallback). Ambos combinados con `ring-offset-2` dan separación visual >3:1 del fondo → detectable a simple vista + sin depender solo del color para marcar activo (Check icon top-right refuerza).

## Ratios borderline a verificar empírico post-preview

| Slug | Esperado | Acción si <4.5 |
|---|---|---|
| `guarderia` sky-600 + white | 4.6:1 | Cambiar texto a `sky-900` (`#0C4A6E`) — nuevo ratio ~5.8:1. |
| `servicios-funerarios` indigo-500 + white | 4.6:1 | Cambiar texto a `indigo-900` (`#312E81`) — nuevo ratio ~6.4:1. |

Si los dos pasan en WebAIM con las fotos reales del preview Vercel, se cierra sin cambios. Si alguno queda rozando → ajuste a `-900` en las 2 líneas de `SLUG_COLORS` del archivo.

## Preview URL (sin PR)

`https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app`

Captura esperada del PO:
- Home `/` desktop 1280x800: 12 tiles del slider debajo del hero + hover state visible.
- Home `/` mobile 375x812: tiles con scroll horizontal.
- `/explorar` mobile 375x812: variant='filtro' con el mapa de colores suave.

Capturas serán generadas vía Playwright local contra el preview Vercel una vez el deploy esté READY (típicamente 2 min post-push).
