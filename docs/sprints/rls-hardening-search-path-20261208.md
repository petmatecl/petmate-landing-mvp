# Hardening `SET search_path` — 9 funciones SECURITY DEFINER

**Sprint**: Hardening RLS/PII item 11 (cola activa PO 2026-12-07).
**Origen**: `docs/auditorias/re-audit-rls-pii-20261207.md § B`.
**Alcance**: 8 funciones `SECURITY DEFINER` sin `SET search_path` explícito + 1 función (`admin_listar_proveedores`) con `search_path` mal formateado (literal "public, auth" entre comillas dobles).
**Rutina**: staging aplico yo vía MCP. Prod lo ejecuta el PO en un solo bloque copiable.

**Enmendado 2026-12-08 PM tras hallazgo PO**: la versión previa usaba `SET search_path = 'public, auth'` (comillas simples) para `is_admin` y `proveedores_candidatos_reactivacion`. PG lo trataba como UN schema literal llamado `"public, auth"` (verificado via `pg_proc.proconfig`). La sintaxis correcta es identifiers sin comillas: `SET search_path = public, auth`. Enmienda aplicada al archivo migration + verificada staging.

---

## 1. Funciones identificadas (via `pg_proc` prod 2026-12-08)

| # | Función | Argumentos | search_path | Razón |
|---|---|---|---|---|
| 1 | `actualizar_rating_servicio` | `()` | `public` | lee/escribe `servicios_publicados` + `evaluaciones` (public) |
| 2 | `calcular_perfil_completo_proveedor` | `(uuid)` | `public` | lee `proveedores` + `servicios_publicados` (public) |
| 3 | `incrementar_vistas` | `(uuid)` | `public` | UPDATE `servicios_publicados` (public) |
| 4 | `incrementar_vistas_servicio` | `(uuid)` | `public` | UPDATE `public.servicios_publicados` (ya calificado) |
| 5 | `is_admin` | `()` | `public, auth` | lee `public.proveedores` + llama `auth.uid()` |
| 6 | `registrar_proveedor` | `(uuid, text, text, text, text, text, text, text, text, text, text)` | `public` | INSERT `public.proveedores` (ya calificado) |
| 7 | `send_notification` | `(uuid, text, text, text, text, jsonb)` | `public` | INSERT `notifications` (public) |
| 8 | `trg_servicio_recalcular_completo_proveedor` | `()` | `public` | UPDATE `proveedores` + llama fx local (public) |
| 9 | `admin_listar_proveedores` | `()` | `public, auth` | corrige `search_path="public, auth"` mal formateado encontrado por audit 2e |

**P6.2 (preservación de GRANTs)**: este sprint usa `ALTER FUNCTION ... SET search_path` (no DROP+CREATE), por lo que PostgreSQL **no recrea** la función — solo agrega `proconfig`. Los GRANTs existentes se preservan automáticamente. No requiere bloque GRANT adicional.

---

## 2. SQL STAGING (auditor aplica vía MCP) — SINTAXIS CORREGIDA

```sql
BEGIN;

ALTER FUNCTION public.actualizar_rating_servicio() SET search_path = public;
ALTER FUNCTION public.calcular_perfil_completo_proveedor(uuid) SET search_path = public;
ALTER FUNCTION public.incrementar_vistas(uuid) SET search_path = public;
ALTER FUNCTION public.incrementar_vistas_servicio(uuid) SET search_path = public;
ALTER FUNCTION public.is_admin() SET search_path = public, auth;
ALTER FUNCTION public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text) SET search_path = public;
ALTER FUNCTION public.send_notification(uuid, text, text, text, text, jsonb) SET search_path = public;
ALTER FUNCTION public.trg_servicio_recalcular_completo_proveedor() SET search_path = public;
ALTER FUNCTION public.admin_listar_proveedores() SET search_path = public, auth;

COMMIT;

-- Verificación final (un solo SELECT: debe retornar 0 filas).
SELECT p.proname,
       pg_get_function_identity_arguments(p.oid) AS args,
       p.proconfig,
       CASE
         WHEN p.proconfig IS NULL THEN 'FALTA_search_path'
         WHEN EXISTS (SELECT 1 FROM unnest(p.proconfig) x
                     WHERE x LIKE 'search_path=%' AND x ~ 'search_path=".*,.*"')
           THEN 'search_path_MAL_FORMATEADO'
         ELSE 'OK'
       END AS diagnostico
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef = true
  AND (
    p.proconfig IS NULL
    OR EXISTS (SELECT 1 FROM unnest(p.proconfig) x
               WHERE x LIKE 'search_path=%' AND x ~ 'search_path=".*,.*"')
  );
```

**Esperado**: `[]` (0 filas) tras COMMIT.

---

## 3. SQL PROD (el PO copia este bloque idéntico al SQL Editor)

**Idéntico al staging §2**. `ALTER FUNCTION ... SET search_path` es idempotente — si la función ya tiene el `search_path` correcto, el ALTER es no-op; si no, lo agrega o reemplaza.

```sql
BEGIN;

ALTER FUNCTION public.actualizar_rating_servicio() SET search_path = public;
ALTER FUNCTION public.calcular_perfil_completo_proveedor(uuid) SET search_path = public;
ALTER FUNCTION public.incrementar_vistas(uuid) SET search_path = public;
ALTER FUNCTION public.incrementar_vistas_servicio(uuid) SET search_path = public;
ALTER FUNCTION public.is_admin() SET search_path = public, auth;
ALTER FUNCTION public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text) SET search_path = public;
ALTER FUNCTION public.send_notification(uuid, text, text, text, text, jsonb) SET search_path = public;
ALTER FUNCTION public.trg_servicio_recalcular_completo_proveedor() SET search_path = public;
ALTER FUNCTION public.admin_listar_proveedores() SET search_path = public, auth;

COMMIT;

SELECT p.proname,
       pg_get_function_identity_arguments(p.oid) AS args,
       p.proconfig,
       CASE
         WHEN p.proconfig IS NULL THEN 'FALTA_search_path'
         WHEN EXISTS (SELECT 1 FROM unnest(p.proconfig) x
                     WHERE x LIKE 'search_path=%' AND x ~ 'search_path=".*,.*"')
           THEN 'search_path_MAL_FORMATEADO'
         ELSE 'OK'
       END AS diagnostico
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef = true
  AND (
    p.proconfig IS NULL
    OR EXISTS (SELECT 1 FROM unnest(p.proconfig) x
               WHERE x LIKE 'search_path=%' AND x ~ 'search_path=".*,.*"')
  );
```

**Esperado**: `[]` (0 filas) tras COMMIT.

---

## 4. Evidencia proconfig antes/después (pedido 2a del PO)

### Staging antes (bug original — sintaxis con comillas)

```
funcion                                         | proconfig
------------------------------------------------+----------------------------------
public.admin_listar_proveedores                 | ["search_path=public, auth"]
public.is_admin                                 | ["search_path=\"public, auth\""]
public.proveedores_candidatos_reactivacion      | ["search_path=\"public, auth\""]
```

Los dos con comillas dobles alrededor del valor (`"public, auth"`) son los que PG trata como UN schema literal — bug.

### Staging después (sintaxis corregida sin comillas)

```
funcion                                         | proconfig
------------------------------------------------+----------------------------------
public.admin_listar_proveedores                 | ["search_path=public, auth"]
public.is_admin                                 | ["search_path=public, auth"]
public.proveedores_candidatos_reactivacion      | ["search_path=public, auth"]
```

Ya sin comillas dobles — PG parsea como lista de 2 schemas (`public` + `auth`). Verificación final staging devolvió `[]` (0 filas con diagnostico FALTA_search_path o MAL_FORMATEADO).

---

## 5. Smokes behaviorales staging (pedido 2b del PO)

**2b-1: admin entra al panel** (is_admin() retorna true con JWT sub de un admin)
```sql
BEGIN;
SET LOCAL role = 'authenticated';
SET LOCAL request.jwt.claims = '{"sub":"63c223b7-c0d2-453a-bd01-fbc6ee793a02","role":"authenticated"}';
SELECT public.is_admin();  -- Resultado empírico: true ✅
COMMIT;
```

**2b-2: proveedor no-admin — is_admin() retorna false**
```sql
BEGIN;
SET LOCAL role = 'authenticated';
SET LOCAL request.jwt.claims = '{"sub":"a557a307-5f37-4af7-9705-086e8ccdbf19","role":"authenticated"}';
SELECT public.is_admin();  -- Resultado empírico: false ✅
COMMIT;
```

**2b-3: proveedor no-admin edita su perfil** (UPDATE bio/comuna pasa por `proveedores_guard_fn` sin ser bloqueado)
```sql
BEGIN;
SET LOCAL role = 'authenticated';
SET LOCAL request.jwt.claims = '{"sub":"a557a307-5f37-4af7-9705-086e8ccdbf19","role":"authenticated"}';
UPDATE public.proveedores
SET bio = 'edición propia', comuna = 'Putre'
WHERE id = '318c3b88-614b-4046-86b6-c8413919b345'
RETURNING id, bio, comuna;  -- OK ✅ (UPDATE retornó la fila)
COMMIT;
```

**2b-4: proveedor no-admin intenta cambiar su estado** (bloqueado por guard via is_admin())
```sql
BEGIN;
SET LOCAL role = 'authenticated';
SET LOCAL request.jwt.claims = '{"sub":"a557a307-5f37-4af7-9705-086e8ccdbf19","role":"authenticated"}';
UPDATE public.proveedores SET estado = 'suspendido'
WHERE id = '318c3b88-614b-4046-86b6-c8413919b345';
-- Resultado empírico:
-- ERROR 42501: proveedores.estado can only be changed by admin or service role
-- CONTEXT: PL/pgSQL function proveedores_guard_fn() line 18 at RAISE ✅
COMMIT;
```

Conclusión: `is_admin()` con `search_path` corregido mantiene comportamiento correcto tanto para TRUE (admin) como FALSE (no-admin). El guard `proveedores_guard_fn` sigue consumiendo `is_admin()` sin degradación.

---

## 6. Riesgo + rollback

**Riesgo**: muy bajo. `SET search_path` solo restringe la resolución de nombres no-calificados.

**Rollback trivial**:
```sql
ALTER FUNCTION public.<nombre>(<args>) RESET search_path;
```

---

## 7. Plan de aplicación prod

1. PO revisa este doc + el bloque de §3.
2. PO ejecuta §3 en SQL Editor prod (un click).
3. Verificación final (incluida en §3) debe devolver `[]`.
4. Post-apply opcional: PO corre los smokes de §5 adaptados a prod si quiere confirmar runtime behavior allí.

Sin GO del PO, no se toca prod.

---

## 8. Audit pedido 2e del PO — otras SECURITY DEFINER con proacl

Total funciones `SECURITY DEFINER` en prod `public.*` tras aplicar este hardening: 21.

**Ejecutables por `anon` (justificadas por diseño):**
| Función | Razón `anon` |
|---|---|
| `buscar_servicios` | RPC pública del catálogo /explorar |
| `es_owner_aprobado` | Lectura boolean, ayuda policies RLS |
| `is_admin` | Middleware la consulta antes de auth definida |
| `proveedor_esta_aprobado` | Lectura boolean para RLS/ficha pública |
| `registrar_proveedor` | RPC pública del signup proveedor |
| `registrar_visita` | Tracking anónimo de visitas a ficha |

**Ejecutables por `anon` sin necesitarlo (candidatos a REVOKE)**: 0.

**Creadas en diciembre 2026 y que requieren GRANTs restrictivos** (no por anon default):
- `proveedores_candidatos_reactivacion(integer, integer)` — PR #296. En staging ahora: `{postgres=X, service_role=X}` tras REVOKE ALL FROM PUBLIC, anon, authenticated + GRANT solo service_role. Prod se aplica junto con #296.

Ninguna otra función del mes quedó ejecutable por anon innecesariamente.
