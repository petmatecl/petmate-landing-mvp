# Sprint prim-serv-b — iteración 1 (2026-12-04)

**Rama**: `prim-serv-b`.
**Scope**: implementación del formulario corto para primer servicio. Preview + no merge autónomo (regla punto 10 del plan).

## Tabla contra los 10 puntos del plan

| # | Punto | iter 1 | Notas |
|---|---|---|---|
| 1 | Categoría sin preselección en TODO servicio nuevo | ✅ | Wizard step 1; `handlePublishClick` abre wizard en vez de ServiceFormModal para cualquier servicio nuevo. |
| 2 | Descripción opcional, oculta al visitante si vacía | **parcial** | Wizard no pide descripción → insert con `descripcion = NULL` (nullable en BD). **Pendiente iter 2**: ocultar bloque "Descripción" en ficha pública cuando vacía; mostrar "Aún no agregaste descripción" + CTA al dueño. |
| 3 | Fotos opcionales + respaldo (perfil → placeholder) + SQL sort | **parcial** | Wizard no pide fotos → insert con `fotos = []`. **Pendiente iter 2**: fallback render en `ServiceCard` + ficha + SQL `buscar_servicios` ORDER BY servicios_con_fotos FIRST (bloque P6.3 al PO). |
| 4 | Mascotas por categoría con validación | ✅ | Defaults inline (paseos/adiestramiento solo perros; peluquería perros+gatos; resto 3). Flag `mascotasTouched` preserva selección manual. Validación "al menos 1 mascota" en step 3 inline. |
| 5 | Comuna por defecto | ✅ | Precarga `proveedores.comuna`, editable inline en step 3 resumen. |
| 6 | Checklist "Mejora tu ficha" | ❌ | **Pendiente iter 2** — componente + integración `/proveedor` dashboard + dentro del modal. |
| 7 | Resumen antes de publicar | ✅ | Step 3 unificado "Revisar y publicar" con filas editables (comuna + mascotas) y valores por defecto visibles. Ajuste PO 2026-12-04. |
| 8 | Modal completo como "Agregar más detalles" | ✅ | Rebrand aplicado en [pages/proveedor/index.tsx:1720](../../pages/proveedor/index.tsx#L1720) + `aria-label`. |
| 9 | E2E 360×640 con tiempo medido + capturas + GA4 | ❌ | **Pendiente iter 2** — e2e spec `golden-path.spec.ts` + Playwright MCP captures + extender `EventoTracking` enum con 4 eventos nuevos (`servicio_wizard_iniciado/_categoria/_resumen/_publicado`). |
| 10 | NO merge autónomo | ✅ | PR #288 abierto, preview disponible, requiere GO visual del PO. |

## Qué entrega iter 1

Puntos cubiertos del plan [`docs/sprints/prim-serv-b.md`](./prim-serv-b.md):

- **(1) Categoría sin preselección** ✅ — `PrimerServicioWizard` step 1 con botones grandes mobile-first (grid 2 cols), iconos Lucide por slug (mismo mapa que CategorySlider). Cero preselección.
- **(2) Descripción opcional** ✅ — el wizard NO pide descripción. El campo es opcional en BD (verificado P6: `servicios_publicados.descripcion` nullable). Se agrega post-publicación vía "Agregar más detalles" (modal completo).
- **(4) Mascotas aceptadas según categoría** ✅ — defaults inline:
  - `paseos`, `adiestramiento` → perros.
  - `peluqueria` → perros + gatos.
  - Resto → perros + gatos + otras.
  - Flag `mascotasTouched` preserva selección manual si el user toca los chips antes de cambiar categoría.
- **(5) Comuna por defecto** ✅ — precarga desde `proveedores.comuna`, editable con select (lista COMUNAS_CHILE). Chip "Precargada desde tu perfil. Puedes cambiarla" cuando coincide con el default.
- **(7) Resumen antes de publicar** ✅ — step 3 **unificado "Revisar y publicar"** tras ajuste PO 2026-12-04: card de resumen con categoría + título + precio + comuna + mascotas. Comuna y mascotas muestran valor por defecto con botón "Cambiar" inline (expande select/chips sin cambiar de paso). Botón primario "Publicar servicio".
- **(8) Servicios existentes no cambian** ✅ — `ServiceFormModal` queda para edición. Botón de la card del dashboard rebrandeado: "Editar" → **"Agregar más detalles"** ([pages/proveedor/index.tsx:1720](../../pages/proveedor/index.tsx#L1720)). `aria-label` consistente.

## Diferido a iter 2 (pendiente post-preview)

- **(3) Fotos opcionales + fallback + SQL sort**:
  - Fotos opcionales: implementado implícitamente (el wizard NO pide fotos → insert con `fotos: []`).
  - Fallback render en `ServiceCard` + ficha `/servicio/[id]`: **pendiente iter 2**.
  - SQL `buscar_servicios` ORDER BY `servicios_con_fotos FIRST`: **pendiente iter 2** — se entrega al PO como bloque SQL P6.3 cuando el wizard esté validado.
- **(6) Checklist "Mejora tu ficha"**: componente no creado. Objetivo iter 2.
- **(9) E2E spec + capturas + GA4 eventos nuevos**:
  - E2E: no creado; capturas via Playwright MCP local **tras GO visual del PO** en preview.
  - GA4 eventos (`servicio_wizard_iniciado`, `_categoria`, `_resumen`, `_publicado`): requieren extender el enum `EventoTracking` en `lib/gtag.ts`; iter 2 separado (coordinar con ANALYTICS-1 pendiente).

## Decisión de scope iter 1

Preview funcional + merge decision con GO visual. Los puntos diferidos son aditivos — no bloquean el valor del formulario corto en sí (crear servicio nuevo con fricción baja). La visual regression del PO sobre iter 1 valida el scope mínimo, iter 2 agrega los complementos.

## Dependencias abiertas

- **Fix B email `{ctaUrl}`** apunta a la ruta final del formulario corto. Hoy el wizard se abre como modal desde `/proveedor` dashboard (no ruta propia). Para el email del Fix B necesitamos ruta estable: propongo `/proveedor?abrirServicio=1` (ya existe este query param, auto-abre el modal vía `servedAbrirServicioRef` en [pages/proveedor/index.tsx:313](../../pages/proveedor/index.tsx#L313)). Solo que ahora abrirá el wizard corto en vez del ServiceFormModal (ya cubierto por `handlePublishClick` modificado).
  - **Ruta final sugerida para el email**: `https://www.pawnecta.com/proveedor?abrirServicio=1&src=reactivacion-60d`.
- **Copy Fix B promete** "eliges la categoría, pones un título y un precio". El wizard pide 5 pasos: categoría + título + precio + comuna + mascotas. Si el PO ve que es muy largo vs la promesa, iter 2 puede colapsar comuna/mascotas en el step de resumen (defaults preseleccionados sin step propio) — decisión PO post-preview.

## Verificación schema P6 (pre-dev, ejecutada 2026-12-04)

```
descripcion         TEXT      nullable YES     — opcional ✓
fotos               ARRAY     nullable YES     default '{}' — opcional ✓
comunas_cobertura   ARRAY     nullable YES     — opcional ✓ (usamos [1 valor])
titulo              TEXT      NOT NULL          — requerido ✓
precio_desde        INTEGER   NOT NULL          default 0 — requerido ✓
categoria_id        UUID      NOT NULL          — requerido ✓
detalles            JSONB     NOT NULL          default '{}' — insertamos {}
activo              BOOLEAN   nullable YES      default true ✓
proveedores.comuna  TEXT      nullable YES      — preload opcional ✓
```

Cero migración necesaria para iter 1.

## Entregables iter 1

- `components/Proveedor/PrimerServicioWizard.tsx` (nuevo, ~440 LOC).
- `pages/proveedor/index.tsx` — wire del wizard + rebrand "Editar" → "Agregar más detalles".
- Preview Vercel del branch para GO visual del PO.
- `docs/sprints/prim-serv-b-iter1.md` (este archivo).

## Pendiente del PO antes del merge

- Revisar flow en preview mobile 360×640 (link en PR body post-push).
- Decidir si el flujo de 4 pasos del wizard es aceptable para el copy del email Fix B ("eliges categoría + título + precio" vs los 5 campos reales).
- GO al merge cuando iter 2 esté en el mismo PR o aprobar iter 1 solo y planificar iter 2 como PR separado.

## Smoke manual sugerido en preview

1. Login como proveedor nuevo (cuenta sin servicios).
2. `/proveedor` → botón "Publicar primer servicio" → abre wizard.
3. Paso 1: elige categoría (verifica 11 opciones, iconos Lucide).
4. Paso 2: título + precio (verifica validación mínimos).
5. Paso 3: comuna precargada + chips mascotas (verifica defaults por categoría).
6. Paso 4: resumen + publicar → toast success + servicio aparece en el dashboard.
7. En card del servicio recién publicado, botón "Agregar más detalles" → abre ServiceFormModal full.

## Métricas iter 1 pendientes

- GA4 eventos nuevos (iter 2).
- Tiempo medido desde click "Publicar primer servicio" hasta toast "Servicio publicado" en 360×640 (iter 2 vía e2e spec).
