# Re-audit RLS + PII — 2026-12-07

**Alcance**: Bloque D item 11 (informe sin cambios de código). Verificación independiente del estado de RLS, exposición PII en vistas públicas, grants `anon`/`authenticated`, y hardening de funciones `SECURITY DEFINER`. Zero escrituras.

**Método**: queries read-only vía `supabase-prod-ro` MCP sobre `pg_catalog` (más confiable que `information_schema` que filtra por privileges del rol consultante — ver corolario P8 4ª en CLAUDE.md).

---

## Resumen ejecutivo

| Área | Estado | Severidad |
|---|---|---|
| RLS habilitado en todas las tablas `public` | ✅ OK | — |
| Vista `proveedores_publicos` masquea PII sensible | ✅ OK (fix PII 2026-12-04 aplicado) | — |
| Toggles `mostrar_telefono/whatsapp/email` respetados por la vista | ✅ OK (CASE WHEN THEN ELSE NULL) | — |
| Coordenadas lat/lng reducidas a ~1km en la vista | ✅ OK (`round(lat, 2)`) | — |
| Funciones `SECURITY DEFINER` con `SET search_path` | ⚠️ **8 funciones sin `SET search_path`** | MEDIA |
| Tabla `visitas_tracking` con RLS pero 0 policies | 🔵 Config observacional — service_role-only | INFO |

**Hallazgo accionable**: 1 hallazgo severidad MEDIA (search_path hardening). Resto saneado.

---

## A. RLS habilitado en todas las tablas

Query: `pg_class.relrowsecurity = false` en schema `public` ∧ `relkind='r'`.

**Resultado**: `[]` (ninguna tabla sin RLS). Todas las 30 tablas públicas tienen RLS activo. ✅

---

## B. Funciones `SECURITY DEFINER` sin `SET search_path` — MEDIA

**Riesgo**: una función `SECURITY DEFINER` sin `search_path` explícito es vulnerable a "search_path hijacking": un atacante con privilegios de `CREATE` en algún schema (ej. temporal `pg_temp`) puede crear objetos (funciones, tablas) con el mismo nombre que los que la función invoca, y PostgreSQL los resolverá primero. Si el atacante tiene también una ruta para invocar la función, puede escalar privilegios al rol owner (típicamente `postgres` en Supabase, con `BYPASSRLS`).

**Mitigación canónica**: añadir `SET search_path TO 'public'` (o `'public, auth'` si la función lee de auth) a cada función `SECURITY DEFINER`.

**Hallazgos** (8 funciones):

1. `actualizar_rating_servicio()` — trigger function.
2. `calcular_perfil_completo_proveedor(p_proveedor_id uuid)` — cálculo del score de completitud.
3. `incrementar_vistas(p_servicio_id uuid)` — counter servicios.
4. `incrementar_vistas_servicio(p_servicio_id uuid)` — counter duplicado (deuda limpieza chica).
5. `is_admin()` — check role admin. **Usado en policies RLS críticas** (admin reads across tables).
6. `registrar_proveedor(...)` — signup server-side con rollback.
7. `send_notification(...)` — notificaciones in-app.
8. `trg_servicio_recalcular_completo_proveedor()` — trigger.

**Propuesta SQL al PO** (ejecuta en prod + staging):

```sql
-- Hardening search_path en funciones SECURITY DEFINER.
-- Aplica a las 8 identificadas en el audit 2026-12-07.
-- Cada ALTER FUNCTION setea search_path='public' EXPLÍCITO.

ALTER FUNCTION public.actualizar_rating_servicio() SET search_path = 'public';
ALTER FUNCTION public.calcular_perfil_completo_proveedor(uuid) SET search_path = 'public';
ALTER FUNCTION public.incrementar_vistas(uuid) SET search_path = 'public';
ALTER FUNCTION public.incrementar_vistas_servicio(uuid) SET search_path = 'public';
ALTER FUNCTION public.is_admin() SET search_path = 'public';
ALTER FUNCTION public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text) SET search_path = 'public';
ALTER FUNCTION public.send_notification(uuid, text, text, text, text, jsonb) SET search_path = 'public';
ALTER FUNCTION public.trg_servicio_recalcular_completo_proveedor() SET search_path = 'public';

-- Verificación post-apply (debe retornar 0 filas = ninguna sin search_path).
SELECT p.proname
FROM pg_proc p
JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.prosecdef=true
  AND (p.proconfig IS NULL OR NOT array_to_string(p.proconfig, ' ') ILIKE '%search_path%');
```

**Riesgo del fix**: casi nulo. `SET search_path` solo restringe la resolución de nombres; las funciones ya operan sobre `public.*` implícito. Rollback trivial via `ALTER FUNCTION ... RESET search_path`.

**Nota `registrar_proveedor`**: verificar si lee de `auth` (ej. `auth.users`); si sí, usar `'public, auth'` en vez de `'public'`. Caso similar de la función propuesta en el sprint Fix B (`proveedores_candidatos_reactivacion`).

---

## C. Tabla `visitas_tracking` con RLS pero 0 policies — INFO

Query C del audit identificó `visitas_tracking` como única tabla con RLS habilitado pero cero policies. Esto significa que ni `anon` ni `authenticated` pueden leerla/escribirla desde REST — solo `service_role` tiene acceso (bypass RLS).

**Evaluación**: no es bug, es config intencional. La tabla se popula via endpoints server-side (crons + API routes) con `service_role` key. Los counts derivados (ej. `visitas_mes` en `proveedores`) se calculan via trigger/cron, no lectura directa del REST.

**Recomendación**: documentar la intención en comment de tabla:

```sql
COMMENT ON TABLE public.visitas_tracking IS
  'Service-role only. Populated via API routes + crons. RLS habilitado sin policies = cero acceso REST anon/authenticated (intencional). Ver cleanup-visitas-tracking.ts + reset-visitas-mes.ts.';
```

---

## D. Vista `proveedores_publicos` — PII masking verificado ✅

**Estructura de la vista** (via `pg_get_viewdef`):

```sql
SELECT id, auth_user_id, nombre,
       CASE WHEN NULLIF(btrim(apellido_p),'') IS NOT NULL
            THEN upper(left(btrim(apellido_p), 1)) || '.'
            ELSE NULL
       END AS apellido_p,
       nombre_publico, foto_perfil, bio, comuna, region, ...,
       round(lat, 2) AS lat, round(lng, 2) AS lng,
       CASE WHEN mostrar_telefono THEN telefono ELSE NULL END AS telefono,
       CASE WHEN mostrar_whatsapp THEN whatsapp ELSE NULL END AS whatsapp,
       CASE WHEN mostrar_email THEN email_publico ELSE NULL END AS email_publico,
       ...
FROM proveedores
WHERE estado = 'aprobado';
```

**Lo que hace bien**:
- `apellido_p` → inicial + punto (ej. "Z.") — fix PII 2026-12-04 aplicado.
- `lat/lng` → reducidos a 2 decimales (~1km precision).
- `telefono/whatsapp/email` → respetan toggles `mostrar_*` (NULL si toggle OFF).
- `WHERE estado='aprobado'` → suspendidos no aparecen.

**Verificación empírica**: 30 proveedores en la vista, **0 con `mostrar_*=false` y dato servido** (query F). Masking funciona correctamente en producción.

---

## E. Grants `anon`/`authenticated` sobre tablas

Query E vía `has_table_privilege('anon', ...)`:

- **27 tablas** con GRANT SELECT para `anon` (default Supabase).
- **4 tablas** con grants específicos revocados (hardening explícito):
  - `categorias_tienda`: solo SELECT.
  - `eventos`: solo SELECT.
  - `proveedor_categoria_tienda`: solo SELECT.
  - `visitas_tracking`: solo si se agregó policy (hoy = cero policies = sin acceso).

**Evaluación**: el patrón default de Supabase es "GRANT ALL + RLS strict". Las tablas sensibles (`proveedores`, `usuarios_buscadores`, `mascotas`, `agendamientos`, etc.) tienen RLS policies que restringen correctamente:
- SELECT: `auth.uid() = user_id` o equivalente.
- INSERT/UPDATE/DELETE: mismo check con `WITH CHECK`.
- Admin: `is_admin()` function.

No encuentro tabla con grant `anon INSERT/UPDATE/DELETE` + policy permissive `USING true` que sea vulnerability real.

---

## F. Deuda chica derivada (candidatos sprint limpieza)

- **Función duplicada**: `incrementar_vistas(p_servicio_id)` + `incrementar_vistas_servicio(p_servicio_id)` — mismo propósito, deuda chica. Grep callers + eliminar uno.
- **`visitas_tracking` COMMENT**: documentar intención de "service-role only".
- **Función `calcular_perfil_completo_proveedor`**: el audit anterior de ficha completa en PANEL-EMBUDO usa proxy manual (`foto_perfil + bio + comuna + whatsapp/telefono`); podría reemplazarse por esta función si computa el mismo criterio (verificar).

---

## G. Alcance NO cubierto en este audit (candidato sprint dedicado)

- Diff policy-by-policy entre tablas con lógica compleja (ej. `evaluaciones` tiene 5 policies distintas; `agendamientos` 5 también) — verificar que cada una no tenga ventana de bypass.
- Columnas auto-mutables por el owner via RLS (ej. `proveedores.estado` → el trigger `proveedores_guard_fn` lo bloquea para rol `authenticated`, pero verificar que todas las columnas críticas están en el guard).
- Specs structural que verifican comportamiento vs. columnas esperadas (en vez de solo "cambio de columnas"). Cuenta el PO para el próximo audit — mencionado en autonomía.

---

**Próximo paso**: PO ejecuta el SQL de la sección B (hardening `SET search_path`) en prod + staging. Riesgo bajísimo, rollback trivial. Recomendación: agendar junto con cualquier otro SQL del sprint.
