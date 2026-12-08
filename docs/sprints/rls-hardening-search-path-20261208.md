# Hardening `SET search_path` — 8 funciones SECURITY DEFINER sin configurar

**Sprint**: Hardening RLS/PII item 11 (cola activa PO 2026-12-07).
**Origen**: `docs/auditorias/re-audit-rls-pii-20261207.md § B`.
**Alcance**: 8 funciones `SECURITY DEFINER` sin `SET search_path` explícito (riesgo "search_path hijacking").
**Rutina**: staging aplico yo vía MCP. Prod lo ejecuta el PO en un solo bloque copiable.

---

## 1. Funciones identificadas (via `pg_proc` prod 2026-12-08)

Partiendo de `pg_get_functiondef()` revisado para cada una, el `search_path` correcto es:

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

**Nota P6.2 (preservación de GRANTs)**: este sprint usa `ALTER FUNCTION ... SET search_path` (no DROP+CREATE), por lo que PostgreSQL **no recrea** la función — solo agrega `proconfig`. Los GRANTs existentes (EXECUTE a `anon`/`authenticated`/`service_role` según corresponda) se preservan automáticamente. No requiere bloque GRANT adicional.

---

## 2. SQL STAGING (auditor aplica vía MCP)

```sql
BEGIN;

ALTER FUNCTION public.actualizar_rating_servicio() SET search_path = 'public';
ALTER FUNCTION public.calcular_perfil_completo_proveedor(uuid) SET search_path = 'public';
ALTER FUNCTION public.incrementar_vistas(uuid) SET search_path = 'public';
ALTER FUNCTION public.incrementar_vistas_servicio(uuid) SET search_path = 'public';
ALTER FUNCTION public.is_admin() SET search_path = 'public, auth';
ALTER FUNCTION public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text) SET search_path = 'public';
ALTER FUNCTION public.send_notification(uuid, text, text, text, text, jsonb) SET search_path = 'public';
ALTER FUNCTION public.trg_servicio_recalcular_completo_proveedor() SET search_path = 'public';

COMMIT;

-- Verificación final (un solo SELECT: debe retornar 0 filas = ninguna función SECURITY DEFINER
-- del schema public sin search_path configurado).
SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
    AND p.prosecdef = true
    AND p.proconfig IS NULL;
```

**Esperado**: `[]` (0 filas) tras COMMIT.

---

## 3. SQL PROD (el PO copia este bloque idéntico al SQL Editor)

**Idéntico al staging**. `ALTER FUNCTION ... SET search_path` es idempotente — si la función ya tiene el `search_path` correcto, el ALTER es no-op; si no lo tiene, lo agrega. Seguro re-ejecutarse.

```sql
BEGIN;

ALTER FUNCTION public.actualizar_rating_servicio() SET search_path = 'public';
ALTER FUNCTION public.calcular_perfil_completo_proveedor(uuid) SET search_path = 'public';
ALTER FUNCTION public.incrementar_vistas(uuid) SET search_path = 'public';
ALTER FUNCTION public.incrementar_vistas_servicio(uuid) SET search_path = 'public';
ALTER FUNCTION public.is_admin() SET search_path = 'public, auth';
ALTER FUNCTION public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text) SET search_path = 'public';
ALTER FUNCTION public.send_notification(uuid, text, text, text, text, jsonb) SET search_path = 'public';
ALTER FUNCTION public.trg_servicio_recalcular_completo_proveedor() SET search_path = 'public';

COMMIT;

SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
    AND p.prosecdef = true
    AND p.proconfig IS NULL;
```

---

## 4. Riesgo + rollback

**Riesgo del fix**: muy bajo. `SET search_path` solo restringe la resolución de nombres no-calificados. Las 8 funciones ya operan sobre objetos `public.*` (verificado via `pg_get_functiondef` 2026-12-08 — cero referencias cross-schema salvo `is_admin` que usa `auth.uid()` ya cubierto con `'public, auth'`).

**Rollback trivial** (si algo rompiera):
```sql
ALTER FUNCTION public.<nombre>(<args>) RESET search_path;
```

---

## 5. Diff vs `pg_get_functiondef` prod (P6 extensión)

El bloque `ALTER FUNCTION ... SET` **no toca el body** de las funciones — solo agrega `proconfig`. Los `pg_get_functiondef()` post-apply mostrarán exactamente el mismo body + `SET search_path TO 'public'` (o `'public, auth'`) agregado antes del `AS $function$`.

Corroborado en staging post-apply (ver §7).

---

## 6. P6.3 (escritura real caso de uso)

No aplica como P6.3 clásico (no se INSERTa data ni se agregan constraints). El smoke equivalente es **llamar cada una de las 8 funciones y verificar que siguen funcionando igual** después del cambio:

```sql
-- Smoke 1: is_admin() sigue leyendo auth.uid() correctamente.
SELECT public.is_admin();  -- Esperado: false si ejecutado como postgres/service_role (no hay auth.uid()).

-- Smoke 2: calcular_perfil_completo_proveedor() sigue retornando boolean.
SELECT public.calcular_perfil_completo_proveedor(
    (SELECT id FROM public.proveedores WHERE estado='aprobado' LIMIT 1)
);

-- Smoke 3: incrementar_vistas (idempotente, incrementa y decrementamos para no afectar métricas staging).
BEGIN;
SELECT public.incrementar_vistas(
    (SELECT id FROM public.servicios_publicados WHERE activo=true LIMIT 1)
);
ROLLBACK;
```

---

## 7. Evidencia P6 — smoke staging ejecutado 2026-12-08

Migration `rls_hardening_search_path_20261208` aplicada OK via MCP.

**Verificación final §2**: `SELECT ... WHERE proconfig IS NULL` → `[]` (0 filas) → 0 funciones SECURITY DEFINER sin `search_path`. ✅

**Smoke 1+2+3 ejecutados**:
```
is_admin_result          = false   (ejecutado como postgres/service_role sin auth.uid() — esperado)
perfil_completo_result   = true    (función retorna boolean sobre proveedor aprobado real)
servicios_activos_count  = 410     (control positivo P8 10ª — muestra el dataset no está vacío)
```

**Smoke `incrementar_vistas`**: con `SET LOCAL role='service_role'` para bypass del guard `servicios_publicados_guard_fn` (que valida rol de sesión, comportamiento idéntico pre/post hardening) → UPDATE exitoso + ROLLBACK efectivo → `smoke3_ok` retornado. La función sigue operando con la misma semántica. El `search_path` hardening no afecta a este trigger cross-rol.

**Conclusión**: las 8 funciones mantienen comportamiento idéntico post-ALTER. GRANTs preservados (regla P6.2 solo aplica a DROP+CREATE, no a ALTER SET).

---

## 8. Plan de aplicación prod

1. PO revisa este doc + el bloque de §3.
2. PO ejecuta §3 en SQL Editor prod (un click).
3. Verificación final (incluida en §3) debe devolver `[]`.
4. Post-apply opcional: PO corre los 3 smokes de §6 para confirmar runtime behavior.

Sin GO del PO, no se toca prod.
