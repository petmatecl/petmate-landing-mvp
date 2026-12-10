# CARDS-MOVIL — tarjeta de servicio móvil (home + /explorar + /[categoria])

**Fecha**: 2026-12-10.
**Rama**: `cards-movil` (desde `main @ 396f15b`).
**Estado**: PR open, **espera GO del PO para merge** (regla nueva: cambios visibles de landing/home no mergean sin GO explícito).

---

## 1. Alcance

Solo la tarjeta de servicio en móvil (<640px) en home, /explorar y landings de categoría. **Desktop no cambia.** Fase 1 de la división HOME-MOVIL-V2 pedida por el PO 2026-12-10.

### Diseño pedido (resumen PO)

1. Grid 2 columnas en mobile. Tarjeta **sin caja**: sin borde, sin fondo, sin padding lateral.
2. Foto **cuadrada** con esquinas redondeadas. Único overlay sobre la foto: corazón arriba-derecha (se quita la etiqueta de categoría y el chip de rating).
3. Debajo de la foto, 4 ítems de texto:
   - Título (hasta 2 líneas · mayúscula inicial solo visual).
   - "Categoría · Comuna" en gris.
   - "Desde $X / unidad".
   - Estrella + nota si hay reseñas reales; si no, "Nuevo".
4. **Fuera de la tarjeta** (debajo del Link clickeable): avatar + nombre truncado + contador de vistas.
5. Sin foto: color por categoría + ícono grande (cuadrado igual).
6. Botón flotante de feedback no debe tapar contenido.
7. Desktop sin cambios en este PR.

---

## 2. Implementación

### 2.1 Componente

`components/Explore/ServiceCard.tsx` refactor:

- **`MobileServiceCard`** (nuevo, interno). Renderiza el diseño pedido. `first-letter:uppercase` para la mayúscula inicial visual del título. Avatar + nombre + vistas fuera del `<Link>`.
- **`DesktopServiceCard`** (interno, extraído del body original sin cambios). Mantiene border + sombra + badges flotantes + trust badges + chips de inclusiones.
- Default export **`ServiceCard`** renderiza ambos:
  ```tsx
  <>
    <div className="sm:hidden"><MobileServiceCard {...props} /></div>
    <div className="hidden sm:block h-full"><DesktopServiceCard {...props} /></div>
  </>
  ```

Trade-off aceptado: doble DOM render acotado al card. Alternativa (viewport prop) requería prop drill desde pages y JS para elegir variante — descartada por simplicidad.

### 2.2 Grids

Cambios en 3 archivos:

- `pages/explorar.tsx` L837 (skeleton grid) + L1000 (cards grid): `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3` → `grid-cols-2 xl:grid-cols-3`.
- `pages/[categoria]/index.tsx` L138: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` → `grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`.

Home (pages/index.tsx L810) ya usa `grid-cols-2 md:grid-cols-3 lg:grid-cols-4` — cero cambio.

Gap mobile ajustado a `gap-4` (antes `gap-5` / `gap-6`) para la estética card-sin-caja compacta.

---

## 3. Evidencia

### 3.1 Capturas Playwright a 320/360/390/414 px

Preview URL post-push: `https://pawnecta-landing-mvp-git-cards-movil-petmatecls-projects.vercel.app` (longitud rama = 11 chars + prefix/suffix = ~57 chars label DNS, OK bajo límite 63).

Pendientes (se adjuntan post-push aquí):

| viewport | /                     | /explorar             |
|----------|-----------------------|-----------------------|
| 320 px   | BEFORE + AFTER        | BEFORE + AFTER        |
| 360 px   | BEFORE + AFTER        | BEFORE + AFTER        |
| 390 px   | BEFORE + AFTER        | BEFORE + AFTER        |
| 414 px   | BEFORE + AFTER        | BEFORE + AFTER        |

BEFORE = prod `https://www.pawnecta.com/...`. AFTER = preview cards-movil.

### 3.2 Casos cubiertos en captura

- Título largo (verificar line-clamp-2).
- Servicio sin foto (fallback color + ícono cuadrado).
- Con reseñas (estrella + rating + contador).
- Sin reseñas ("Nuevo").
- Botón flotante feedback — verificar que NO tapa última fila de cards en 320px (viewport más chico).

### 3.3 Baselines visuales regeneradas

Pendiente post-merge de este PR: dispatch de `visual-update-snapshots` workflow para regenerar `home-mobile` + `explorar-mobile` baselines (ambos van a cambiar por el grid 2-cols + nuevo card).

---

## 4. Lo que NO incluye este PR

Reservado para PARTE 2 de HOME-MOVIL-V2 (orden PO después de landing fotos):

- Buscador en píldora móvil.
- Filtros móviles (slide-in drawer con mejor UX).
- Slider de categorías con fotos verificadas (depende de las 7 fotos Unsplash de la lista categorías).
- Filas deslizables ("servicios recomendados", "cerca de ti" etc.).
- Ficha móvil (/servicio/[id]).

---

## 5. Decisión PO esperada

Revisar preview en celular (links arriba al poblar). GO merge o pedir ajustes. Este PR no se mergea sin GO explícito.
