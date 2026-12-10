# Incidentes 2026-12-07

## 1. PR #288 prim-serv-b — 7 iteraciones CI acumulando parches reactivos (regla "detenerse al 3er fallo del mismo spec")

**Resumen**: los specs `b4-ficha-visitante.spec.ts` y `b5b-edit-parcial-ui.spec.ts` se iteraron 7 veces en CI con parches reactivos en vez de corregir la raíz. Cada iteración tomó ~15-20 min de cola CI (concurrency `staging-exclusive` serializa runs cross-PR). Total gastado: **~2 horas de wall clock** entre pushes + CI runs, sin cerrar el PR.

**Cronología de las 7 iteraciones** (todas sobre PR #288, branch `prim-serv-b`):

| Iter | SHA | Fecha/hora UTC | Cambio | Resultado |
|---|---|---|---|---|
| 1 | `4862d61` | 2026-12-07 | B4 inicial con RPC `buscar_servicios` | Fail: signature RPC errónea |
| 2 | `76ce106` | 2026-12-07 | Cambio a query tabla directa `servicios_publicados` | Pass estructural, falsa confianza — asumí precio NULL |
| 3 | `cf22b36` | 2026-12-07 | Agregado filter `.not('precio_desde','is',null)` | Fail: 'Desde $' DOM nodes separados |
| 4 | `71c2588` | 2026-12-07 | Separar label `/^Desde$/i` + monto `/\$\d+(\.\d+)+/` | Pass B4 |
| 5 | `b974cb5` | 2026-12-07 | Add B5b spec — fetch proveedor por `nombre_publico='Aldo Cano'` o `nombre='Aldo'` | Fail: nombre real es 'Admin' no 'Aldo' |
| 6 | `5eebf8a` | 2026-12-07 | Fetch proveedor via `auth.admin.listUsers().find(email)` | Fail: `listUsers()` pagina 50 default |
| 7 | `14a24b5` | 2026-12-07 | Fetch proveedor por `apellido_p='Staging'` + filter `agendamiento_habilitado=true` en B4 | Pendiente al cierre de esta anotación |

**Causa raíz** (diagnóstico post-correctivo PO): los specs tomaban filas arbitrarias de staging y sumaban filtros reactivos cada vez que una suposición rompía (precio NULL, agenda deshabilitada, apellido rotado). Enfoque frágil — dependía de qué filas existieran en el seed en el momento de correr. Cualquier cambio en los datos de staging rompería los specs otra vez.

**Correctivo PO 2026-12-07** (aterrizado en iter 8):

> "No sigas agregando filtros. Los specs crean su propio proveedor y su propio servicio al inicio (fixture idempotente con los valores exactos que el test necesita: precio, agenda, con y sin fotos, con y sin descripción) y los borran al final. Ningún spec nuevo debe depender de qué filas existan en staging."

Aplicado:
- `b4-ficha-visitante.spec.ts` ahora tiene `beforeAll` que inserta un servicio efímero con precio=15000, agendamiento_habilitado=true, activo=true, categoría 'cuidado', descripción conocida. `afterAll` lo borra.
- `b5b-edit-parcial-ui.spec.ts` ya tenía fixture propio para el servicio; el refactor cambió la resolución del proveedor de `apellido_p='Staging'` (dato mutable) a `auth_user_id='63c223b7-c0d2-453a-bd01-fbc6ee793a02'` (UUID ancla estable, no rota por sprint).

---

## 2. Regla nueva: "Tercer fallo consecutivo del mismo spec → cambio de enfoque, no otro parche"

**Regla operativa** (aterrizable en CLAUDE.md eventualmente):

> Si un spec e2e falla por **tercera vez consecutiva** sobre el mismo PR (misma rama, mismo spec, iteraciones de fix), el auditor **debe detenerse** y reportar el estado al PO antes de aplicar un cuarto parche. El cuarto cambio no es un fix adicional: es un **cambio de enfoque** (refactor del fixture, rediseño del data flow, división del spec en tests más chicos).

**Justificación operacional**:
- 3 fallos consecutivos ≠ 3 problemas distintos. Suele ser un problema **estructural** del spec (asunciones sobre estado inicial, acoplamiento a datos del seed, selectores frágiles) que seguir parchando empeora la frangibilidad.
- Cada iteración CI cuesta ~15-20 min de cola `staging-exclusive` (concurrency serializa cross-PR). 7 iters × 15 min = ~1h45min bloqueando CI para todos los PRs que corren contra staging. Costo visible.
- El PO tiene que leer el status de cada iteración para saber si cerrar el PR. Multiplicar por N iteraciones consume su atención en algo que debería haber sido un solo diagnóstico.

**Antídoto operativo pre-push**:
- Al preparar el parche #3 del mismo spec, pausar y preguntar: "¿este parche ataca la misma suposición rota que el #1 y #2? ¿O una diferente?"
- Si ataca la MISMA suposición → el enfoque está mal, pivotar antes de pushear.
- Si ataca una distinta → OK pero anotar la cadena en la bitácora para reconocer que el spec acumuló 3 asunciones frágiles — candidato a refactor completo.

**Historia de la ruptura** (esta instancia 2026-12-07):
- Parche #1 (iter 2): "cambio RPC a tabla directa".
- Parche #2 (iter 3): "agrego filter precio NOT NULL".
- Parche #3 (iter 4): "separo label + monto en asserts". ← acá debí pausar.
- Parche #4 (iter 5): "fetch proveedor por nombre_publico". ← empezó B5b, no hubo pausa.
- Parche #5 (iter 6): "listUsers por email".
- Parche #6 (iter 7): "apellido_p='Staging'".
- Parche #7 pivotado (iter 8): fixture propio.

Los 7 parches fueron sobre el mismo PR. La ruta correcta habría sido pausar en iter 4 (donde el patrón "spec busca fila en seed y suma filtros" ya era evidente) y refactorizar al fixture propio.

---

## 3. Refactor iter 8: fixture idempotente propio (post-correctivo PO)

**Cambios aterrizados**:

- **B4** (`b4-ficha-visitante.spec.ts`):
  - `beforeAll`: resuelve proveedor QA permanente por `auth_user_id='63c223b7-c0d2-453a-bd01-fbc6ee793a02'` + inserta servicio efímero con todos los campos conocidos (activo=true, agendamiento_habilitado=true, precio_desde=15000, categoría='cuidado', comunas=['Providencia'], descripción conocida).
  - Tests consumen `servicioId` del fixture.
  - B4-01 asserta `$15.000` exacto (no regex genérico).
  - `afterAll`: borra servicio.

- **B5b** (`b5b-edit-parcial-ui.spec.ts`):
  - `beforeAll` cambia resolución proveedor de `apellido_p='Staging'` → `auth_user_id='63c223b7-c0d2-453a-bd01-fbc6ee793a02'` hardcoded.
  - Resto del fixture (servicio efímero con descripción corta) ya estaba.

**PROVEEDOR_AUTH_ID = `63c223b7-c0d2-453a-bd01-fbc6ee793a02`** declarado como constante al tope de cada spec. Verificado via MCP staging-rw 2026-12-07. UUID = ancla estable que no depende de columnas mutables ni paginación.

**Siguiente**: esperar resultado CI iter 7; sea verde o rojo, push iter 8 con el refactor.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
