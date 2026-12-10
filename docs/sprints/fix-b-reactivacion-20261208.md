# Fix B — Correo de reactivación: SQL + smokes staging

**Sprint**: Fix B (cola activa PO 2026-12-07/08).
**PR**: #296 (`fix-b-react`).
**Alcance**: columna `email_reactivacion_at` + RPC `proveedores_candidatos_reactivacion` + REVOKE defaults + GRANT restrictivo.
**Rutina**: staging aplicado por auditor vía MCP. Prod lo ejecuta el PO en un solo bloque copiable.

**Enmendado 2026-12-08 PM tras hallazgo PO**:
- `SET search_path TO 'public, auth'` (comillas simples) → PG lo trataba como UN schema literal. Corregido a `SET search_path = public, auth` (identifiers).
- Faltaba `REVOKE ALL ... FROM PUBLIC, anon, authenticated` → la RPC quedaba ejecutable por anon/authenticated por los defaults de PG. Agregado REVOKE antes del GRANT.
- Faltaba filtro "proveedores sin servicio publicado". Agregado `NOT EXISTS servicios_publicados activos`.
- SELECT final ahora incluye `proacl` + chequeos `has_function_privilege` para anon/authenticated/service_role.

---

## 1. SQL para STAGING + PROD — bloque único (idéntico ambos entornos)

```sql
BEGIN;

ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS email_reactivacion_at timestamptz;

CREATE OR REPLACE FUNCTION public.proveedores_candidatos_reactivacion(
    p_dias_inactivo integer DEFAULT 30,
    p_limit integer DEFAULT 30
)
RETURNS TABLE (
    id uuid,
    auth_user_id uuid,
    nombre text,
    email text,
    last_sign_in_at timestamptz,
    dias_inactivo integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.auth_user_id,
        p.nombre,
        u.email::text,
        u.last_sign_in_at,
        GREATEST(0, EXTRACT(DAY FROM (now() - u.last_sign_in_at)))::integer AS dias_inactivo
    FROM public.proveedores p
    JOIN auth.users u ON u.id = p.auth_user_id
    WHERE p.estado = 'aprobado'
        AND p.email_reactivacion_at IS NULL
        AND u.last_sign_in_at IS NOT NULL
        AND u.last_sign_in_at < now() - (p_dias_inactivo || ' days')::interval
        AND NOT EXISTS (
            SELECT 1 FROM public.servicios_publicados sp
            WHERE sp.proveedor_id = p.id AND sp.activo = true
        )
    ORDER BY u.last_sign_in_at ASC
    LIMIT p_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.proveedores_candidatos_reactivacion(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.proveedores_candidatos_reactivacion(integer, integer) TO service_role;

COMMIT;

-- Verificación final (un solo SELECT con proacl y has_function_privilege explícitos).
SELECT
    (SELECT column_name FROM information_schema.columns
        WHERE table_schema='public' AND table_name='proveedores'
            AND column_name='email_reactivacion_at') AS columna_ok,
    (SELECT proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS rpc_ok,
    (SELECT array_to_string(p.proconfig, ',') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS search_path_actual,
    (SELECT p.proacl::text FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS proacl,
    (SELECT has_function_privilege('anon', p.oid, 'EXECUTE') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS anon_puede_ejecutar,
    (SELECT has_function_privilege('authenticated', p.oid, 'EXECUTE') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS authenticated_puede_ejecutar,
    (SELECT has_function_privilege('service_role', p.oid, 'EXECUTE') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS service_role_puede_ejecutar;
```

**Esperado**:
- `columna_ok='email_reactivacion_at'`
- `rpc_ok='proveedores_candidatos_reactivacion'`
- `search_path_actual='search_path=public, auth'` (sin comillas dobles — corregido)
- `proacl='{postgres=X/postgres,service_role=X/postgres}'`
- `anon_puede_ejecutar=false`
- `authenticated_puede_ejecutar=false`
- `service_role_puede_ejecutar=true`

---

## 2. Evidencia proconfig/proacl antes y después (pedido 2a + 2c del PO)

**ANTES** (staging, bug original):
```
funcion                                    | proconfig                                      | proacl
-------------------------------------------+------------------------------------------------+--------------------------------------
public.proveedores_candidatos_reactivacion | ["search_path=\"public, auth\""]               | {postgres=X/postgres,service_role=X/postgres}
```
proacl ya era service_role (porque el GRANT original estaba bien), pero el `search_path` estaba mal formateado.

**DESPUÉS** (staging, fix aplicado):
```
funcion                                    | proconfig                        | proacl
-------------------------------------------+----------------------------------+--------------------------------------
public.proveedores_candidatos_reactivacion | ["search_path=public, auth"]     | {postgres=X/postgres,service_role=X/postgres}
anon_puede_ejecutar=false, authenticated_puede_ejecutar=false, service_role_puede_ejecutar=true
```

Para asegurarme vs la observación del PO ("queda ejecutable por anon/authenticated por los permisos por defecto"): el REVOKE explícito elimina cualquier posibilidad si PG decidiera otorgar defaults a PUBLIC. Confirmado con `has_function_privilege`.

---

## 3. Smokes behaviorales staging (pedido 2c del PO)

**Smoke anon → permission denied**:
```sql
BEGIN;
SET LOCAL role = 'anon';
SELECT proveedores_candidatos_reactivacion(30, 5);
COMMIT;
-- Resultado empírico: ERROR 42501: permission denied for function proveedores_candidatos_reactivacion ✅
```

**Smoke authenticated → permission denied**:
```sql
BEGIN;
SET LOCAL role = 'authenticated';
SELECT proveedores_candidatos_reactivacion(30, 5);
COMMIT;
-- Resultado empírico: ERROR 42501: permission denied for function proveedores_candidatos_reactivacion ✅
```

**Smoke service_role → OK**:
```sql
BEGIN;
SET LOCAL role = 'service_role';
SELECT COUNT(*) FROM proveedores_candidatos_reactivacion(30, 100);
COMMIT;
-- Resultado empírico: 8 candidatos en staging ✅
```

---

## 4. Conteo prod con filtro nuevo (pedido 2d del PO) — solo lectura

Query equivalente contra prod (RPC aún no existe allí, reproduje inline sin tocar prod):

```sql
SELECT COUNT(*) AS candidatos_prod
FROM public.proveedores p
JOIN auth.users u ON u.id = p.auth_user_id
WHERE p.estado = 'aprobado'
  AND u.last_sign_in_at IS NOT NULL
  AND u.last_sign_in_at < now() - interval '30 days'
  AND NOT EXISTS (
    SELECT 1 FROM public.servicios_publicados sp
    WHERE sp.proveedor_id = p.id AND sp.activo = true
  );
```

**Resultado prod**: **2 candidatos** (vs 5 antes del filtro cero servicios activos — ver evidencia smoke P6.3 previo). Filtro efectivo, excluye proveedores que sí publicaron.

---

## 5. Plan de encendido Fix B tras GO PO

1. PO review scaffold `pages/api/cron/fix-b-reactivacion.ts` (código + diseño del journey).
2. Si GO: PO ejecuta bloque SQL prod (§1) con el fix completo.
3. Auditor: PR separado agregando cron schedule a `vercel.json` (`0 14 * * 1` propuesta — lunes 11:00 CLT).
4. PO setea env var `FIX_B_ENABLED=true` en Vercel (scope Production).
5. Redeploy manual del último commit `main` tras setear env (regla P4).
6. Primer dry run manual: `curl -H "x-cron-secret: $CRON_SECRET" https://www.pawnecta.com/api/cron/fix-b-reactivacion?dryRun=1` → PO revisa lista enmascarada + count.
7. Primer live run: cron lunes 14:00 UTC o PO ejecuta `?dryRun=0` manual.

---

**Pre-requisito antes de encender**: GO explícito del PO. No tocar prod SQL ni envs hasta GO.
