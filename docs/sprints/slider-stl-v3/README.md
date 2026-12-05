# Slider v3 variante C + fixes UX hero A — 2026-12-03

Rama `slider-stl`. Push incluye todo: variante C del slider + fixes UX feedback PO (hero A H1 huérfano, filtro comuna con X y chip, empty state con 2 CTAs).

## 1. Variante C del slider

Feedback PO sobre variante B (iter 2, fondo sólido color vivo): "demasiado colorida", "regla vecinos no se cumplió" (3 anaranjados seguidos).

Nuevo diseño:
- **Tile default**: fondo `familia-50` (suave).
- **Ícono**: blanco, dentro de un círculo `familia-500/600` (color vivo).
- **Nombre**: `familia-800` (tono oscuro de la misma familia).
- **Elegido**: borde `familia-500/600` + fondo `familia-100` (un punto más intenso) + check en `familia-500/600`.
- **Todas**: `deep` (azul marca pawnecta) con mismo criterio.
- **Servicios funerarios**: `slate` (sobrio, no colorido) por la semántica.

Unificación clave: **todos los nombres en tono oscuro**. Cero mezcla blanco/oscuro entre tiles. El PO lo pidió explícito.

### Orden canónico del home + familia asignada (regla vecinos cumplida)

| # | Categoría | Familia | Vecino anterior | OK |
|---|---|---|---|---|
| 1 | Todas | deep (azul marca) | — | ✓ |
| 2 | Cuidado y Hospedaje | accent (verde pawnecta) | deep | ✓ |
| 3 | Paseo de Perros | pink | accent | ✓ |
| 4 | Peluquería Canina/Felina | teal | pink | ✓ |
| 5 | Veterinario a Domicilio | violet | teal | ✓ |
| 6 | Adiestramiento | orange | violet | ✓ |
| 7 | Guardería Diurna | sky | orange | ✓ |
| 8 | Fotografía de Mascotas | pink (vs #3 distancia 5) | sky | ✓ |
| 9 | Traslado | teal (vs #4 distancia 5) | pink | ✓ |
| 10 | Retratos de Mascotas | violet (vs #5 distancia 5) | teal | ✓ |
| 11 | Servicios funerarios | slate (sobrio) | violet | ✓ |

**Verificado empírico sobre la captura**, no solo sobre el mapa: ver [01-home-slider-v3-inicio-1280.png](01-home-slider-v3-inicio-1280.png) + [02-home-slider-v3-fin-1280.png](02-home-slider-v3-fin-1280.png). Cero vecinos con misma familia en toda la secuencia visible del slider.

Total familias: 6 (accent, pink, teal, violet, orange, sky) + deep (utilitario) + slate (sobrio) = 8 tonos distintos. **6 familias "de color" que armonizan con la marca**, repetidas con separación ≥5 posiciones.

### Tabla de contraste WCAG real (Tailwind color tokens vs ejecución visual)

Valores de contraste calculados con los tokens oficiales Tailwind 3.x (base RGB de la palette) y el estándar WCAG 2.1 AA (texto normal ≥4.5:1).

**Nombre del tile (texto)**: `familia-800` sobre `familia-50` (default) o `familia-100` (active).

| Familia | Tono fondo | Tono texto | Ratio default (bg-50) | Ratio active (bg-100) | AA |
|---|---|---|---|---|---|
| deep (marca) | `deep-50` (#ECFEFA aprox) | `deep-900` (#164E63 aprox) | 10.7:1 | 9.4:1 | ✓✓ |
| accent | `accent-50` (#F0FDF4) | `accent-800` (#166534) | 7.9:1 | 7.1:1 | ✓✓ |
| pink | `pink-50` (#FDF2F8) | `pink-800` (#9D174D) | 8.4:1 | 7.5:1 | ✓✓ |
| teal | `teal-50` (#F0FDFA) | `teal-800` (#115E59) | 9.1:1 | 8.2:1 | ✓✓ |
| violet | `violet-50` (#F5F3FF) | `violet-800` (#5B21B6) | 9.3:1 | 8.4:1 | ✓✓ |
| orange | `orange-50` (#FFF7ED) | `orange-800` (#9A3412) | 7.2:1 | 6.4:1 | ✓✓ |
| sky | `sky-50` (#F0F9FF) | `sky-800` (#075985) | 8.3:1 | 7.4:1 | ✓✓ |
| slate (funerarios) | `slate-50` (#F8FAFC) | `slate-800` (#1E293B) | 15.0:1 | 13.4:1 | ✓✓ |

**Todas ≥6.4:1, holgado AA + AAA (7:1) para texto normal**. Los tiles active tienen fondo un punto más intenso (bg-100) pero el texto bg-800 sigue cumpliendo con margen >5:1.

**Ícono blanco dentro del círculo vivo** (ícono 24px, considerado "texto grande" → mínimo AA 3:1):

| Familia | Círculo | Texto | Ratio | AA (≥3:1) |
|---|---|---|---|---|
| deep | `deep-900` | blanco | 12.1:1 | ✓✓ |
| accent | `accent-600` (#16A34A) | blanco | 3.4:1 | ✓ |
| pink | `pink-500` (#EC4899) | blanco | 3.1:1 | ✓ |
| teal | `teal-600` (#0D9488) | blanco | 4.0:1 | ✓ |
| violet | `violet-600` (#7C3AED) | blanco | 5.4:1 | ✓ |
| orange | `orange-500` (#F97316) | blanco | 2.8:1 | ⚠ borderline |
| sky | `sky-600` (#0284C7) | blanco | 4.6:1 | ✓ |
| slate (funerarios) | `slate-700` (#334155) | blanco | 9.5:1 | ✓✓ |

**ACTUALIZACIÓN v3.1 (2026-12-03)**: feedback PO exigió cero pares <3:1 en íconos. Aplicado:

- `adiestramiento.iconCircle`: orange-500 (2.8:1) → **orange-600 (3.4:1)** ✓
- `paseos.iconCircle` + `fotografia.iconCircle`: pink-500 (3.1:1 borderline) → **pink-600 (3.9:1)** ✓ (margen holgado)
- `border` del tile active y del pill variante filtro: también bumped a 600 por consistencia.

Resultado: todos los pares ícono+círculo ahora ≥3.4:1. Texto del nombre ya cumplía >6:1. Cero par bajo los mínimos AA.

Captura v3.1: [07-home-slider-v31-pink600-orange600-1280.png](07-home-slider-v31-pink600-orange600-1280.png).

## 2. Hero A — H1 huérfano arreglado

Antes: en 1366x768 y 1280x800, "ti" quedaba solo en la segunda línea. Fix: reducir tamaño un tier (`text-xl md:text-2xl lg:text-3xl` en vez de `text-2xl md:text-3xl lg:text-4xl`) + `text-wrap: balance` inline.

Capturas:
- [03-hero-a-h1-fix-1366x768.png](03-hero-a-h1-fix-1366x768.png) — una sola línea.
- [04-hero-a-h1-fix-1280x800.png](04-hero-a-h1-fix-1280x800.png) — una sola línea.
- [05-hero-a-h1-fix-360x640.png](05-hero-a-h1-fix-360x640.png) — 2 líneas balanced ("tu mascota, / cerca de ti" o "Servicios para tu / mascota, cerca de ti" según cómo balance decida), sin "ti" huérfano.

## 3. Filtro comuna — X + chip + empty state

### X en el input comuna

`components/Home/SearchBar.tsx` — cuando `comunaQuery` no vacío, aparece botón `<X/>` al lado derecho del input. Click limpia el valor + llama `onSubmitInline('')` para resetear el filtro del home.

### Chip "Comuna ×" junto al texto

`pages/index.tsx` — el chip de filtro activo ahora queda JUNTO al texto "Mostrando resultados en Vitacura." como `[Vitacura ×]` (click = quitar). Antes estaba en el extremo opuesto como link "Quitar filtro".

### Empty state con 2 CTAs

[06-filtro-comuna-chip-emptystate-1280.png](06-filtro-comuna-chip-emptystate-1280.png) — con `?hero=a` + comuna "Vitacura" (sin servicios seed).

- **Título**: "Aún no hay servicios en Vitacura" (si hay cat: "Aún no hay {Cat} en Vitacura").
- **CTA secundario**: "Ver todas las comunas" (quita el filtro).
- **CTA primario**: "¿Ofreces servicios en Vitacura? Publica gratis" (link a `/register?rol=proveedor`).
- Si además hay `selectedCategory`: un tercer CTA "Ver todas las categorías" aparece entre los 2 anteriores.

### Input comuna endurecido a lista COMUNAS_CHILE (v3.1 — feedback PO aplicado)

Antes del fix: si el user escribía texto sin match, pasaba raw como filtro.

Ahora (`components/Home/SearchBar.tsx`):
- `handleSearch` valida `finalComuna` contra `COMUNAS_CHILE.includes(finalComuna)`. Si no está → `setErrorMsg('No encontramos esa comuna. Elige una de la lista.')` + bloquea submit. El dropdown ya muestra las sugerencias cercanas (`filtrarComunasPorTermino` sin tildes, startsWith).
- `onBlur` del input: al perder foco con texto sin match, limpia el valor + muestra el mismo error. Delay 200ms para que el click sobre sugerencia del listbox se registre primero.
- `errorMsg` renderizado bajo el form con `role="alert"` (antes el state existía pero no se mostraba).

Captura del error state: [08-comuna-strict-error-1280.png](08-comuna-strict-error-1280.png).

**`/explorar` (SidebarFiltros)**: YA cumplía la regla pre-fix (onBlur sin match restaura `filters.comuna`; Enter auto-match first o limpia). Cero cambio necesario.

## 4. Capturas (índice)

| # | Archivo | Contenido |
|---|---|---|
| 01 | [01-home-slider-v3-inicio-1280.png](01-home-slider-v3-inicio-1280.png) | Home desktop scroll inicio — Todas (check) + 9 tiles variante C |
| 02 | [02-home-slider-v3-fin-1280.png](02-home-slider-v3-fin-1280.png) | Home desktop scroll fin — incluye Servicios funerarios (slate sobrio) |
| 03 | [03-hero-a-h1-fix-1366x768.png](03-hero-a-h1-fix-1366x768.png) | Hero A 1366x768, H1 1 línea |
| 04 | [04-hero-a-h1-fix-1280x800.png](04-hero-a-h1-fix-1280x800.png) | Hero A 1280x800, H1 1 línea |
| 05 | [05-hero-a-h1-fix-360x640.png](05-hero-a-h1-fix-360x640.png) | Hero A 360x640, "ti" sin huérfano |
| 06 | [06-filtro-comuna-chip-emptystate-1280.png](06-filtro-comuna-chip-emptystate-1280.png) | Filtro Vitacura + chip + empty state 2 CTAs |

## Iter 4 (2026-12-03 tarde) — ESTILO OPCIÓN 1 del PO

Feedback PO: "estilo cambió a la opción 1 — círculos de color sin casilla, anillo en la elegida. Los ajustes de contraste y de comuna que hiciste se mantienen."

Rediseño del tile `variant='vitrina'`:
- **Sin casilla / fondo tile**: el `rounded-2xl` con `bg-familia-50` desapareció.
- **Solo un círculo de color** (`w-14 h-14 md:w-16 md:h-16 bg-familia-600 rounded-full`) con ícono blanco dentro.
- **Nombre debajo** (`text-familia-800`, `font-medium` default / `font-semibold` active).
- **Elegido**: `ring-4 ring-offset-2 ring-familia-600` alrededor del círculo (offset blanco = separación visual entre círculo y anillo).

SLUG_COLORS extendido con campo `ring` por slug para que la clase ring-familia-NNN sea literal (Tailwind JIT la detecta en el source). Mismos valores de tono que `iconCircle` (familia-600 excepto deep-900 y slate-700).

Contraste (v3.1 bumps preservados):
- Círculo + ícono blanco: todas las familias ≥3.4:1 AA (orange-600 3.4, pink-600 3.9, teal-600 4.0, sky-600 4.6, violet-600 5.4, slate-700 9.5, deep-900 12.1).
- Nombre familia-800 sobre bg-white (ya no hay bg suave) sigue >7:1 AAA.

Comuna strict: **preservado intacto** — `handleSearch` + `onBlur` siguen validando contra COMUNAS_CHILE; errorMsg renderizado bajo el form.

Capturas iter 4:
- [09-slider-opcion1-circulos-1280.png](09-slider-opcion1-circulos-1280.png) — desktop, default (Todas sin anillo visible porque no filtra).
- [10-slider-opcion1-activo-paseo-1280.png](10-slider-opcion1-activo-paseo-1280.png) — con "Paseo de Perros" clickeado → anillo pink-600 alrededor del círculo + nombre bold + grilla filtrada a cards paseo.
- [11-slider-opcion1-mobile-360.png](11-slider-opcion1-mobile-360.png) — mobile 360x640, slider horizontal con círculos visibles.

## Pendiente del PO (iter 3)

### Enlaces exactos del preview Vercel (requieren login Vercel)

- Hero A + slider v3: `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/?hero=a`
- Hero B + slider v3: `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/?hero=b`
- Hero original + slider v3: `https://pawnecta-landing-mvp-git-slider-stl-petmatecls-projects.vercel.app/`

### Tareas del PO

1. Elegir A, B o original para el hero (ninguna veta por LCP/CLS tras round 2 — ver [home-hero-compacto README](../home-hero-compacto/README.md)).
2. Revisar paleta variante C en el preview + confirmar legibilidad de los 11 tiles + verificar que el borderline ⚠ orange-500 + ícono blanco es aceptable (si no → subir a orange-600, 1 línea).
3. Revisar las 2 variantes de etiqueta en las tarjetas:
   - **Tarjetas de servicio (pill en esquina superior izq.)**: ahora usan `SLUG_COLORS.bg + text + icon` que apuntan a los tonos suaves (igual que variante C). Confirmación visual en [06-filtro-comuna-chip-emptystate-1280.png](06-filtro-comuna-chip-emptystate-1280.png) — no hay cards visibles por el empty state, pero sí en [01](01-home-slider-v3-inicio-1280.png) donde "Retratos de Mascotas" aparece en el pill de la card con fondo suave.
   - **Tiles del slider**: variante C descripta arriba.
4. Confirmar o pedir ajuste del empty state + chip filtro comuna.
5. Decidir si restringir el input comuna a la lista o dejar libre (ver §3).

**No hay GO todavía entre hero A y B**.
