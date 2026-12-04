# Sprint prim-serv-b — Status para GO visual PO

**PR**: [#288](https://github.com/petmatecl/petmate-landing-mvp/pull/288) rama `prim-serv-b`.
**Estado**: Pendiente del PO para GO visual (sin merge autónomo conforme instrucción
2026-12-04).
**Última SHA**: `aeb13fa` (tras merge de main que trajo wizard footer fix completo
vía #290).

Este documento lista lo HECHO y lo FALTANTE del alcance del sprint, para que el
PO cronometre su revisión visual sobre el preview Vercel del PR.

## Hechos del alcance original (sprint prim-serv-b iter 1)

1. **Wizard corto nuevo** (`PrimerServicioWizard.tsx`): 3 pasos (categoría →
   título+precio+comuna+mascotas → revisar+publicar). Reemplaza al
   `ServiceFormModal` largo para el flow de CREACIÓN. El modal queda
   exclusivamente para EDICIÓN ("Agregar más detalles").
2. **Categorías con círculos de color por slug** (`SLUG_CIRCLE_COLORS`): grid 2
   cols mobile + 3 cols desktop, con `line-clamp-2` para nombres largos.
3. **Unidades de precio centralizadas** en `lib/unidadesPrecio.ts`
   (`UNIDADES_PRECIO` + `unidadDefaultPorCategoria`). El wizard las consume
   desde ahí. `por servicio` aterrizado + agregado al CHECK constraint de
   `servicios_publicados.unidad_precio` (migration + verificación supabase-prod-ro).
4. **Especies acepta_* configuradas por default según categoría** (perros, gatos,
   otras — con toggle manual si el proveedor quiere ajustar).
5. **Comuna con autocomplete** desde `lib/comunas.ts`.
6. **Tracking GA4**: eventos `publicar_wizard_abierto`, `publicar_categoria_elegida`,
   `publicar_servicio_creado`, `publicar_wizard_cerrado_sin_publicar`.
7. **2 specs nuevos**:
   - `e2e/specs/prim-serv-b/wizard-ui-360.spec.ts` (viewport 360×640, 2 categorías
     canónicas + timer < 60s).
   - `e2e/specs/prim-serv-b/unidades-coinciden-bd.spec.ts` (bijección empírica:
     cada valor de `UNIDADES_PRECIO` pasa INSERT contra staging, valores inválidos
     fallan con CHECK violation).
   - `e2e/specs/prim-serv-b/golden-path.spec.ts` (flujo completo creación →
     verificación → cleanup).

## Hechos del PO review (2026-12-04)

| # | Item del review | Estado | Detalle |
|---|---|---|---|
| 1 | Retrato de archivo (fallback sin foto de persona) | ✓ Hecho | Removido Pexels 733872 + fallback color-categoría + ícono Lucide en `ServiceCard.tsx` y `ServiceDetailView.tsx` (SHA `ebda629`). |
| 2 | Etiqueta categoría truncada en panel | ✓ Hecho | Removido `max-w-[80px] truncate`, agregado `whitespace-nowrap` (SHA `f501d11`). |
| 3 | Botones wizard respetando banner cookies 360×640 | ✓ Hecho | `padding-bottom` outer + `max-h`/`min-h` del child = `calc(100vh - --cookie-banner-h)` (patrón canónico ya usado en ServiceFormModal y SolicitarAgendamientoModal pre-existentes). Merge vía main tras #290 (`7f8a123`). |
| 4 | Eliminar código muerto autoselect en ServiceFormModal | ✓ Hecho | Removido `useEffect` que seteaba `categorias[0].id` cuando `!existingServiceId` — flow creación usa wizard, modal solo edit (SHA `aeb13fa`). Comentario explica por qué. |
| 5 | `test.fixme` descripción: guard 100 chars removido por diseño PO | ✓ Hecho | `s7-guard-descripcion-corta.spec.ts` tests 1 y 2 marcados fixme con nota (vía merge de #290). |
| 6 | PII-03 rediseñado con positivo-conocido real | ✓ Hecho | `rest-response-anon.spec.ts` con 2 predicados puros + 2 tests `_SELF` que verifican detección antes del assert real (vía merge de #290). |

## Faltantes (pendientes dentro del sprint prim-serv-b)

| # | Item del review | Prioridad | Nota |
|---|---|---|---|
| A | Checklist "Mejora tu ficha" unificado (3 ítems: descripción, fotos, foto_perfil) | Media | Requiere clarificación: ¿se refiere al checklist de completitud del PERFIL (ya existe en `pages/proveedor/index.tsx:1551`, 8 pasos), o un nuevo checklist por SERVICIO renderizado post-publicar primer servicio? Esperando decisión PO sobre alcance antes de implementar. |
| B | Ficha como visitante sin sesión (sin bloques vacíos, sin llamados dueño) | Alta | Smoke anon de `/servicio/{uuid}` + `/proveedor/{uuid}` tras crear via wizard. Validación visual pendiente del PO — el preview tiene todos los flow. |
| C | Modal paridad unidades (ServiceFormModal usa `UNIDADES_PRECIO` de `lib/unidadesPrecio.ts`) | Media | Verificar que el SELECT de unidad en ServiceFormModal consume la misma constante compartida que el wizard. Si el modal tiene su propia lista hardcoded, unificar. |
| D | e2e edit parcial por UI (cambio solo-descripción o solo-foto sin tocar otros campos) | Media | Spec actual (`e2e/specs/prim-serv-b/wizard-ui-360.spec.ts`) verifica edit via admin UPDATE directo. Agregar un test que abra el modal con "Agregar más detalles" vía click en la UI, edita UN solo campo, guarda, verifica que los demás campos quedan intactos. |
| E | SQL `buscar_servicios` orden por foto (penalizar servicios sin foto) | Media | Pendiente decisión PO sobre si aterrizar en este sprint o en uno separado. El fix PII de la RPC ya aterrizó en main (#290); cualquier cambio adicional al orden sería un `CREATE OR REPLACE` sobre la nueva versión. |
| F | Capturas 1280×800 + 360×640 (panel, ficha visitante, ficha dueño) | Baja | Playwright MCP o browser manual. 6 capturas propuestas: panel (dueño) × 2 viewports + ficha servicio (visitante + dueño) × 2 viewports. Útiles para cerrar el acta visual del sprint. |

## Preview del PR

URL base del preview Vercel del PR #288 (actualiza con cada push a la rama):
`https://pawnecta-landing-mvp-git-prim-serv-b-petmatecls-projects.vercel.app`

Cuentas QA en staging (vinculadas a Supabase staging `jmtadvdkicyylcwjcmcl`):
- `petmatecl+qa-primserv@gmail.com` — proveedor nuevo recreado 2026-12-04.
- Cuentas e2e del CI: `acanocts@gmail.com` (Aldo admin) + `acanocts+tutor@gmail.com`
  (Camila tutor).

## Notas operativas

- **Merge gate**: el PO da GO visual explícito antes del merge. Cero merge
  autónomo con CI verde.
- **Cola post-merge** (orden sugerido): #277 meta-pixel → #271 cron-health →
  slider-stl → fix-forgot-pw → resto bloque D.
- **Deuda documentada**: el `test.fixme` de `s7-guard-descripcion-corta.spec.ts`
  queda vigente tras merge; decidir en sprint propio si se elimina o se adapta a
  otro guard (ej. título obligatorio).
