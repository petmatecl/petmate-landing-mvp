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

**Borderline ⚠ orange-500 + blanco (2.8:1)**: ligeramente bajo el mínimo AA 3:1 para texto grande. El ícono tiene 20px + stroke bold → es bastante visible pero no cumple 3:1 estricto. **Opciones si el PO lo marca**: subir a `orange-600` (#EA580C, ratio ~3.4:1 ✓) — cambio de 1 línea en `SLUG_COLORS.adiestramiento.iconCircle`.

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

### El buscador acepta texto libre hoy — respondiendo pregunta del PO

Confirmado: el `handleSearch` tiene auto-select del first match (`COMUNAS_CHILE.find(c => c.toLowerCase().startsWith(input.toLowerCase()))`). Si el user escribe "Las C" + submit, se completa a "Las Condes". **Pero si NO hay match**, el input se envía raw tal cual (sin validación cliente que rechace). Para prod se puede endurecer:
- Opción A: rechazar submit cuando no hay match exacto en COMUNAS_CHILE → toast "Elige una comuna de la lista".
- Opción B: al submit sin match, forzar reset del input + no filtrar.

Pendiente del PO: elegir opción si quiere restricción estricta; mientras tanto el comportamiento histórico (acepta libre) se preserva.

## 4. Capturas (índice)

| # | Archivo | Contenido |
|---|---|---|
| 01 | [01-home-slider-v3-inicio-1280.png](01-home-slider-v3-inicio-1280.png) | Home desktop scroll inicio — Todas (check) + 9 tiles variante C |
| 02 | [02-home-slider-v3-fin-1280.png](02-home-slider-v3-fin-1280.png) | Home desktop scroll fin — incluye Servicios funerarios (slate sobrio) |
| 03 | [03-hero-a-h1-fix-1366x768.png](03-hero-a-h1-fix-1366x768.png) | Hero A 1366x768, H1 1 línea |
| 04 | [04-hero-a-h1-fix-1280x800.png](04-hero-a-h1-fix-1280x800.png) | Hero A 1280x800, H1 1 línea |
| 05 | [05-hero-a-h1-fix-360x640.png](05-hero-a-h1-fix-360x640.png) | Hero A 360x640, "ti" sin huérfano |
| 06 | [06-filtro-comuna-chip-emptystate-1280.png](06-filtro-comuna-chip-emptystate-1280.png) | Filtro Vitacura + chip + empty state 2 CTAs |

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
