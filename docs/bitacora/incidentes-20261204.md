# Incidentes 2026-12-04

## Fugas PII cerradas en producción (sprint fix-pii-rpc, PR #290)

Dos vectores encontrados en el mismo audit, ambos cerrados el 2026-12-04 por
el PO con bloques SQL de mínimo cambio. Código del PR #290 funciona con la
vista + RPC vieja y con la nueva — cero regresión funcional observada en
staging smoke (sin modificar consumers, solo migrations).

**Lección del incidente**: la vista `proveedores_publicos` se reescribió el
2026-12-01 para la feature Tiendas (sprint `tiendas-admin`, PR #287) añadiendo
las 7 columnas `tienda_*` al retorno. Nadie, al tocarla, reparó en la columna
`apellido_p` que estaba expuesta cruda a `anon`+`authenticated` desde la
creación de la vista (junio 2026, sprint RLS-fix) — la pasada de ese PR fue
"añadir columnas", no "auditar columnas existentes". **Todo cambio a una
vista o RPC accesible por `anon`/`authenticated` incluye, obligatorio,
revisar el conjunto completo de columnas con criterio de mínimo dato**: si
una columna no tiene un uso público claramente justificado y el proveedor no
eligió explícitamente mostrarla, se enmascara (inicial, redondeo, gate por
flag `mostrar_*`) o se quita. La auditoría es del conjunto, no del delta.

### Fuga 1 — RPC `public.buscar_servicios`

**Dato expuesto**: apellido legal completo (`proveedores.apellido_p`) del
proveedor como texto literal dentro de la columna `proveedor_nombre` de la
response REST (`COALESCE(p.nombre_publico, p.nombre || ' ' || p.apellido_p)`).
Vector secundario: el WHERE del search por texto hacía ILIKE sobre
`p.apellido_p` — un atacante podía encontrar al proveedor buscando por su
apellido legal.

**A quiénes afectaba**: los **22 proveedores aprobados sin `nombre_publico`
seteado** en prod al momento del fix (de 30 aprobados totales). Los 8 que
tenían `nombre_publico` quedaban blindados por el COALESCE. La búsqueda por
texto apellido sí afectaba a todos.

**Desde cuándo**: el `COALESCE(... || ' ' || apellido_p)` existe desde la
creación del RPC `buscar_servicios` (sprint PAWNECTA explorer, post-F1).
Aproximadamente toda la vida del catálogo público.

**Cómo se detectó (2026-12-04)**: el spec `pii-nombre-publico/PII-03` del
PR #288 falló contra el preview staging de `prim-serv-b` porque la cuenta QA
recién recreada no tenía `nombre_publico`. La primera respuesta del auditor
fue setear `nombre_publico` a la cuenta de prueba para que pasara el spec
— el PO corrigió: "cuando spec de privacidad falla, no se ajusta el dato
de prueba para que pase sin antes determinar si el producto expone el dato".
Investigación de fondo confirmó la fuga reproducible en prod.

**Cómo se cerró**: el PO escribió el bloque SQL directamente sobre
`pg_get_functiondef()` de prod. Cambios:
1. `proveedor_nombre` resuelto por COALESCE con `nombre_publico` primero,
   fallback a `${nombre} ${upper(left(apellido_p,1))}.` (inicial + punto).
2. Removido `OR p.apellido_p ILIKE` del WHERE del search por texto.
3. Agregado `SET search_path TO 'public'` — hardening SECURITY DEFINER.

Firma + tipo de retorno idénticos → `CREATE OR REPLACE` preservó los
permisos `{postgres,anon,authenticated=X/postgres}`. Rollback con la
definición original capturada antes del apply:
`migrations/20261204_buscar_servicios_pii_fix_rollback.sql`.

**Verificación staging (positivo-conocido P8 10ª antes del negativo)**:
- Antes: proveedor sin nombre_publico (`318c3b88`) → `"Rosamel Fierro"`.
- Después: `"Rosamel F."`.
- Count sin filtros: 424 → 424 (mismo md5 orden `08b114f0...98f6`).
- Count texto="perro": 8 → 8 (md5 `e677867...afbd`).
- Count texto="Fierro" (apellido): 1 → 0 ← fix del WHERE.
- Count texto="Rosamel" (nombre pila): 1 ✓.
- Row completo del proveedor sin nombre_publico no contiene "Fierro" en
  NINGUNA columna del response.
- Proveedor con nombre_publico definido: sin cambio ("Daniela R.").

**Superficie afectada en app**: `/explorar` (catálogo principal), `/` (home,
franjas de servicios), landings por categoría (`/[categoria]/index.tsx`,
`/[categoria]/[comuna]/index.tsx`), ficha `/servicio/[id]` (bloque "Otros
servicios del proveedor"). Tras aplicar en prod se requiere revalidación de
ISR / redeploy para expulsar HTML cacheado con apellidos.

### Fuga 2 — Vista `public.proveedores_publicos`

**Dato expuesto**: columna `apellido_p` **cruda** (sin COALESCE, sin
inicial), accesible por `anon` y `authenticated` vía
`GET /rest/v1/proveedores_publicos?select=id,nombre,apellido_p`.

**A quiénes afectaba**: los **30 proveedores aprobados en prod** al momento
del fix (todos). A diferencia de la fuga 1 que filtraba solo los sin
`nombre_publico`, esta vista entregaba el apellido legal de TODOS los
proveedores aprobados, incluso los que habían configurado un alias público.

**Desde cuándo**: la vista nace en el RLS-fix de junio 2026 (ver comentario
en `pages/index.tsx:946`). La columna `apellido_p` quedó como campo literal
desde entonces — ~6 meses de exposición. El 2026-12-01 la vista se reescribió
en el sprint `tiendas-admin` (PR #287) para añadir las 7 columnas `tienda_*`,
pero la pasada de ese PR no auditó las columnas existentes — oportunidad
perdida de detectar la fuga (ver "Lección" al inicio del acta).

**Cómo se detectó**: durante el audit post-fuga 1, revisión de todas las
RPC/vistas con SELECT para anon+authenticated encontró `proveedores_publicos`
como único match adicional. `pg_class.relacl` confirmó
`{postgres,anon,authenticated,service_role=arwdDxtm/postgres}` y
`pg_get_viewdef()` mostró `apellido_p` como columna literal sin transformar.

**Cómo se cerró**: el PO escribió el bloque SQL sobre `pg_get_viewdef()` de
prod preservando las 53 columnas, nombres, orden, tipos y reloptions
(`security_invoker=false` explícito, regla P6.3b del proyecto). Único cambio:
`apellido_p` devuelve `upper(left(btrim,1)) || '.'` (ej. "Fierro" → "F.") o
`NULL` si el campo original es vacío. Rollback con la definición original:
`migrations/20261204_proveedores_publicos_pii_fix_rollback.sql`.

**Verificación staging (query del PO al final del bloque)**:
- `visibles_en_vista`: 35 → 35 (sin cambio en cantidad).
- `apellidos_completos` (length > 2): 34 → **0**.
- `columnas`: 53 → 53 (ningún campo añadido ni removido).
- `opciones`: null (default equivalente) → `{security_invoker=false}` (explícito).

**Compat consumers verificado (audit del código pre-apply)**:
- Todos los consumers de la vista en el código leen `apellido_p`
  exclusivamente a través de `lib/displayName.ts` o
  `formatearNombreInicial` en `pages/api/notifications/new-message.ts`.
  Ambos helpers toman solo `apellido_p[0].toUpperCase() + "."`, así que
  `apellido_p="F."` produce `"F."` consistente (no `"F.."`).
- Panel del dueño (`pages/proveedor/index.tsx`) y admin
  (`components/Admin/ProveedorApprovalList.tsx`, `ProveedorDetailDrawer.tsx`)
  leen de la **tabla** `proveedores` directa con RLS — no afectados,
  conservan el apellido legal completo para funciones de gestión y
  verificación de identidad.

**Superficie afectada en app**: idéntica a fuga 1 + `pages/favoritos.tsx`,
`pages/mis-reservas.tsx`, `pages/tienda/[id].tsx`, `pages/tiendas/*`,
`pages/sitemap.xml.tsx`, `pages/proveedor/[id].tsx`, `pages/servicio/[id].tsx`,
`components/Service/ReviewList.tsx`, `lib/enrichProveedorNombre.ts`,
`lib/profileUtils.ts`. Tras aplicar en prod se requiere revalidación ISR.

### Otras superficies auditadas y resultadas seguras

- **Funciones públicas (198 totales en `pg_proc`, 4 con refs a columnas PII
  en source)**:
  - `admin_listar_proveedores`: devuelve apellido+rut+telefono+email, gated
    por `is_admin()` interno + permisos sin anon. Seguro.
  - `calcular_perfil_completo_proveedor`: `RETURNS boolean`, lee telefono
    internamente pero no lo devuelve. Permisos sin anon. Seguro.
  - `registrar_proveedor`: signup, `RETURNS void`, recibe PII como input
    pero no devuelve nada. Seguro.
  - `buscar_servicios`: cerrado por este PR.
- **Vistas públicas accesibles por anon/authenticated**:
  `information_schema.views` + `has_table_privilege` confirma una sola:
  `proveedores_publicos` (cerrada por este PR). Cero otras vistas públicas.
- **RLS policies sobre `proveedores`**: solo `Admin read all`
  (`is_admin()`), `Owner full access` (`auth.uid() = auth_user_id`), ningún
  gate `true` para anon. GRANT ACL a `anon` es `false`. Smoke empírico
  (`SET LOCAL role 'anon'; SELECT COUNT(*) FROM proveedores`) → permission
  denied, verificado contra staging.
- **RLS policies sobre `usuarios_buscadores`**: solo `Owner full access`
  (`auth.uid() = auth_user_id`). GRANT ACL a `anon` es `true` pero RLS
  filtra: smoke empírico (`SET LOCAL role 'anon'; SELECT COUNT(*) FROM
  usuarios_buscadores`) → 0 filas, verificado contra staging.
- **Endpoints `/api` no-admin que devuelvan proveedores/tutores**: grep
  cubriendo `apellido_p|rut|telefono|whatsapp|email` sobre no-admin
  endpoints encontró solo 2 crons (`recordatorio-mensajes.ts`,
  `recordatorio-onboarding.ts`) que leen PII internamente pero son
  server-to-server (verificaciones `verifyInternalSecret` + `isCron`),
  nunca expuestos a cliente anónimo.

### Prevención

- `e2e/specs/pii-nombre-publico/rest-response-anon.spec.ts` añadido como
  guardia permanente: 3 tests que corren en cada CI contra el preview y
  fallan si (a) la vista devuelve algún `apellido_p` > 2 caracteres, o
  (b) el `proveedor_nombre` de la RPC coincide con patrón de apellido legal
  completo para proveedores sin `nombre_publico`.
- `migrations/20261204_buscar_servicios_pii_fix.sql` +
  `migrations/20261204_proveedores_publicos_pii_fix.sql` archivados al
  repo con comentarios de contexto, cambios vs definición original, y
  verificación staging.

### Pendiente de decisión del PO (informe mínimo dato, sin cambios)

La vista `proveedores_publicos` tiene 53 columnas. Candidatas a reducción
cuyo uso en el código merece revisarse (por ahora solo INFORMADO — cero
cambio sin GO explícito):

- **`auth_user_id`** (vincula a `auth.users.id`): usado por
  `components/Service/ReviewList.tsx:77` para mapear `foto_perfil` de
  autores de evaluaciones, `lib/profileUtils.ts:40` para resolver avatars
  de participantes del chat, y helpers `avatarPathFromName`. **Uso activo
  en código client-side — necesario**.
- **`nombre`**: nombre de pila. Insumo de `displayName()` (consumido por
  todos los callers). **Necesario**.
- **`razon_social`** (legal): leído por `pages/proveedor/[id].tsx` y
  tiendas si `tipo_entidad='empresa'`. Útil para render del encabezado
  público de perfiles empresariales. **Necesario para tipo_entidad=empresa,
  innecesario para persona_natural** — podría nulearse condicional pero
  cambio no trivial.
- **`giro`** (legal, actividad económica declarada): leído en perfil
  público de empresas. Similar al razón_social. **Revisable**: ¿conviene
  mostrarlo público? No es dato sensible per se (es público en registro
  mercantil), pero no aporta al tutor que busca servicio. **Innecesario
  para UI consumidor**, candidato a quitar.
- **`updated_at`**: usado por client-side cache busting del foto_perfil
  (query string `?v=<timestamp>`). Puede resolverse con otra métrica o
  removerse sin impacto visible. **Revisable**.
- **`lat`/`lng`**: ya redondeados a 2 decimales (~1km precisión). Sirve
  para marker en mapa de perfil público. Decisión de precisión ya tomada
  previo. **Mantener como está**.

Ningún cambio propuesto en este sprint — solo INFORMADO conforme instrucción
del PO 2026-12-04 ("Indica cuáles son necesarias para el sitio y cuáles se
podrían anular o quitar. No cambies ninguna más sin GO; solo informa.").
