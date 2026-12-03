# Sprint prim-serv-b — "Primer servicio" lite, 10 puntos

**Pedido PO 2026-12-02, repegado 2026-12-03** tras pérdida por compaction.
**Rama destino**: `prim-serv-b` (nueva, aún no creada).
**Dependencias**: PR SQL `buscar_servicios` orden por foto NO autónomo (P6.3, lo entrega el auditor como SQL a aplicar el PO).
**NO es merge autónomo**: preview + capturas + "Pendiente del PO".

## Objetivo

Reducir fricción del primer servicio del proveedor nuevo: menos campos obligatorios, defaults inteligentes, confirmación final clara. El formulario completo queda como "Agregar más detalles" post-publicación.

## 10 puntos del scope

### 1. Categoría sin preselección

- **Archivo**: `components/Proveedor/ServiceFormModal.tsx:358` (approx — referencia `autoselect` o default `initialCategoria`).
- **Cambio**: eliminar el autoselect. Primer paso del wizard obliga a elegir explícitamente una categoría con botones grandes de un toque (no dropdown).
- **Alcance**: aplica a cualquier servicio NUEVO (no a edición de existente).

### 2. Descripción opcional, sin mínimo (mantiene máximo)

- **Cambio UI**: el campo descripción pasa a opcional. Sin contador mínimo. El contador de máximo (hoy 1000 chars o similar) se mantiene.
- **Comportamiento público**:
  - Si `descripcion` vacía → el visitante NO ve el bloque "Descripción" en la ficha.
  - Si `descripcion` vacía → solo el dueño (sesión matchea `proveedor_id`) ve "Aún no agregaste una descripción" + botón "Agregar descripción" que abre el modal de edición en el tab Descripción.
- **Esquema BD**: `servicios_publicados.descripcion` ya nullable → cero migration necesaria (verificar con MCP staging antes de desarrollar).

### 3. Fotos opcionales + fallback + SQL sort

- **Cambio UI**: el campo fotos pasa a opcional (hoy obliga ≥1). "Agregar fotos" con un contador 0/6 pero submit permite 0.
- **Fallback render**:
  - Si `fotos.length === 0` + `proveedor.foto_perfil` → usar foto_perfil del proveedor como cover.
  - Si tampoco hay foto_perfil → placeholder de categoría (ícono grande + color familia, usando `SLUG_COLORS` de CategorySlider).
- **SQL — NO autónomo (PO aplica)**: `buscar_servicios` RPC con ORDER BY: `servicios_con_fotos FIRST, otros LAST` dentro de cada bucket de relevancia. Entregable: bloque SQL idempotente con `DROP FUNCTION IF EXISTS + CREATE OR REPLACE + GRANT EXECUTE` (P6.2) y comparación esquema staging vs prod (P6.3), más smoke en staging con 3 servicios (2 con foto, 1 sin) verificando orden.
- **Preservar**: Open Graph (`<meta property="og:image">`), sitemap (`<image>` XML), datos estructurados JSON-LD `Service.image`. En la ficha con fallback: usar la URL de foto_perfil o el placeholder renderizado como PNG proxied — lo importante es que `og:image` NUNCA sea vacío.

### 4. Mascotas aceptadas según categoría

- **Mapa default por categoría**:
  - `paseos`, `adiestramiento` → solo `perro`.
  - `peluqueria` → `perro`, `gato`.
  - Resto (cuidado, guarderia, veterinario, etologia, fotografia, retratos, traslado, servicios-funerarios) → `perro`, `gato`, `ave` (las 3).
  - Slug desconocido → `perro`, `gato`, `ave`.
- **Validación**: al menos una mascota seleccionada (si todas desmarcadas, error inline + submit bloqueado).
- **Selectores visibles en el formulario corto** (no en el modal full) — chips que se togglean.
- **Recálculo al cambiar categoría**: solo si el user NO tocó los checks manualmente. Si tocó algún check → preservar selección del user. Estado `mascotas_touched_by_user: boolean` controla el recálculo.

### 5. Comuna por defecto

- La comuna del proveedor (`proveedores.comuna`) se precarga en el input del formulario corto.
- Visible (chip o campo pre-filled), editable (el user puede cambiarla sin resetear).
- Si el proveedor no tiene comuna (`NULL`), el campo arranca vacío + sigue obligatorio (hoy).

### 6. Checklist "Mejora tu ficha"

- Un solo componente `MejoraTuFichaChecklist.tsx` con 3 ítems:
  1. **Descripción**: ✓ si `descripcion.length > 0`, sino abre el modal de edición en tab Descripción.
  2. **Fotos del servicio**: ✓ si `fotos.length > 0`, sino abre el modal en tab Fotos.
  3. **Foto de perfil del proveedor**: ✓ si `proveedor.foto_perfil` no vacío, sino link a `/proveedor` tab Perfil.
- Ubicación: en el dashboard `/proveedor` bajo cada card de servicio incompleto, Y dentro del modal de edición tras publicar el primer servicio.
- Cada ítem con ícono + texto + CTA que abre el flow correspondiente.

### 7. Resumen antes de publicar

- Pantalla final del wizard, UNA sola vista:
  - Categoría elegida (con ícono + nombre).
  - Título.
  - Precio (con unidad).
  - Comuna.
  - Mascotas aceptadas (chips).
- Botón "Volver" (al paso previo) + botón primario "Publicar".
- Submit crea el servicio con los campos requeridos + redirige a `/proveedor` con toast success + modal "Mejora tu ficha".

### 8. Servicios existentes no cambian

- El flow actual (`ServiceFormModal` completo con todos los campos) sigue disponible como modo "editar servicio existente".
- Rebrand del botón que abre el modal completo: de "Editar" a **"Agregar más detalles"**. Mismo modal técnico, mismo set de campos, otra entrada discoverable.
- El formulario corto ÚNICAMENTE aparece en el flow de creación de servicio nuevo.

### 9. Evidencia (entregables)

- **E2E spec**: `e2e/specs/prim-serv-b/golden-path.spec.ts`
  - Viewport 360x640.
  - Login proveedor seed sin servicios.
  - Flow completo desde `/proveedor` → "Agregar primer servicio" → elegir categoría → título + precio + comuna (default) → mascotas (default por categoría) → Publicar.
  - Timer medido desde click "Agregar primer servicio" hasta toast "Servicio publicado".
  - Assert final: tiempo < 60 segundos + servicio visible en el grid `/proveedor` + card en `/explorar` con fallback foto_perfil o placeholder.
- **Capturas**:
  - Paso 1 formulario mobile 360x640.
  - Paso 2 resumen antes de publicar 360x640.
  - Card en `/explorar` sin foto (vista pública).
  - Ficha `/servicio/[id]` sin foto + sin descripción (vista pública).
  - Ficha `/servicio/[id]` sin foto + sin descripción (vista del dueño) con "Aún no agregaste descripción" + CTA.
  - Checklist "Mejora tu ficha" con 2/3 ítems incompletos.
- **GA4 eventos del embudo** (gated PL2, no-op en staging):
  - `servicio_wizard_iniciado` en click "Agregar primer servicio".
  - `servicio_wizard_categoria` al elegir categoría.
  - `servicio_wizard_resumen` al llegar al step resumen.
  - `servicio_publicado` post-success del insert.

### 10. NO es merge autónomo

- PR abierto con preview Vercel listo.
- Capturas + e2e en el body + archivo del sprint.
- **"Pendiente del PO"** con: (a) revisar flow en preview mobile, (b) aplicar el SQL del punto 3 cuando GO, (c) GO merge tras revisión visual.

## Orden de implementación sugerido

1. Branch `prim-serv-b` desde main actualizada.
2. Verificar schema con MCP (puntos 2+3 pre-dev).
3. Nuevo componente `components/Proveedor/PrimerServicioWizard.tsx` (3-4 pasos + resumen).
4. Fallback foto en `ServiceCard.tsx` + ficha `/servicio/[id].tsx`.
5. `MejoraTuFichaChecklist.tsx` + integración `/proveedor` dashboard.
6. Rebrand botón `ServiceFormModal` → "Agregar más detalles".
7. E2E spec + capturas via Playwright MCP local.
8. SQL `buscar_servicios` sort por foto — entregar al PO con smoke P6.3.
9. README del sprint + "Pendiente del PO".
10. Push + PR + preview + no merge autónomo.
