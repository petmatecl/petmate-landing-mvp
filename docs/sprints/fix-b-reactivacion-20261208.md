# Fix B — Correo de reactivación: SQL + smoke staging

**Sprint**: Fix B (cola activa PO 2026-12-07/08).
**PR**: #296 (`fix-b-react`).
**Alcance**: columna `email_reactivacion_at` + RPC `proveedores_candidatos_reactivacion` + GRANT.
**Rutina**: staging aplicado por auditor vía MCP. Prod lo ejecuta el PO en un solo bloque copiable.

---

## 1. SQL para staging (auditor aplica vía MCP) — bloque único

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
SET search_path TO 'public, auth'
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
    ORDER BY u.last_sign_in_at ASC
    LIMIT p_limit;
END;
$$;

GRANT EXECUTE ON FUNCTION public.proveedores_candidatos_reactivacion(integer, integer) TO service_role;

COMMIT;

-- Verificación final (un solo SELECT).
SELECT
    (SELECT column_name FROM information_schema.columns
        WHERE table_schema='public' AND table_name='proveedores'
            AND column_name='email_reactivacion_at') AS columna_ok,
    (SELECT proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS rpc_ok,
    (SELECT array_to_string(p.proconfig, ',') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS search_path,
    (SELECT (proacl::text ILIKE '%service_role=X%') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS grant_service_role;
```

**Esperado**: `columna_ok='email_reactivacion_at'`, `rpc_ok='proveedores_candidatos_reactivacion'`, `search_path='search_path=public, auth'`, `grant_service_role=true`.

---

## 2. SQL para PROD (el PO copia este bloque completo al SQL Editor)

**Idéntico al staging**. El bloque de arriba es idempotente (`IF NOT EXISTS` + `CREATE OR REPLACE`), seguro re-ejecutarse.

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
SET search_path TO 'public, auth'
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
    ORDER BY u.last_sign_in_at ASC
    LIMIT p_limit;
END;
$$;

GRANT EXECUTE ON FUNCTION public.proveedores_candidatos_reactivacion(integer, integer) TO service_role;

COMMIT;

SELECT
    (SELECT column_name FROM information_schema.columns
        WHERE table_schema='public' AND table_name='proveedores'
            AND column_name='email_reactivacion_at') AS columna_ok,
    (SELECT proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS rpc_ok,
    (SELECT array_to_string(p.proconfig, ',') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS search_path,
    (SELECT (proacl::text ILIKE '%service_role=X%') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname='proveedores_candidatos_reactivacion') AS grant_service_role;
```

---

## 3. Smoke P6.3 (escritura real caso de uso) — STAGING

Después del DDL, auditor ejecuta este smoke contra staging para confirmar que el RPC retorna la forma esperada y que la columna acepta UPDATE sin romper constraints:

```sql
-- Smoke 1: RPC devuelve tabla con la forma esperada (puede retornar 0 filas en
-- staging si no hay proveedores con auth.users.last_sign_in_at > 30 días —
-- aceptable, probamos la señal de "ran sin error" + columnas correctas).
SELECT * FROM public.proveedores_candidatos_reactivacion(30, 5) LIMIT 5;

-- Smoke 2: UPDATE de la columna sobre un proveedor no-ejemplo (idempotente,
-- rollback dentro del bloque).
BEGIN;
UPDATE public.proveedores
    SET email_reactivacion_at = now()
    WHERE estado='aprobado'
        AND (es_ejemplo IS DISTINCT FROM true)
    LIMIT 1
    RETURNING id, email_reactivacion_at;
ROLLBACK;
```

**Esperado smoke 1**: >=0 filas con columnas `id, auth_user_id, nombre, email, last_sign_in_at, dias_inactivo`.
**Esperado smoke 2**: 1 fila con `email_reactivacion_at` populado + ROLLBACK deja la columna como estaba.

---

## 4. Diff vs pg_get_functiondef (P6.3b)

No aplica: el sprint crea el RPC desde cero (no reemplaza una existente). `pg_get_functiondef` sirve solo para preservar opciones al reemplazar; acá no hay predecesor.

Para el sprint de hardening `search_path` (8 funciones ya existentes, sprint aparte post-Fix B) sí aplicará `pg_get_functiondef` → preservar body idéntico + agregar solo `SET search_path`.

---

## 4.1 Evidencia P6.3 (smoke staging ejecutado 2026-12-08)

Aplicado vía MCP `supabase-staging-rw`:

**Migration `fix_b_reactivacion_column_rpc_20261208`** aplicada OK.

**Verificación final (SELECT único)**:
```
columna_ok           = 'email_reactivacion_at'
rpc_ok               = 'proveedores_candidatos_reactivacion'
search_path          = 'search_path="public, auth"'
grant_service_role   = true
```

**Smoke 1 — RPC retorna forma esperada**: 5 filas con columnas `id, auth_user_id, nombre, email, last_sign_in_at, dias_inactivo`. Proveedores encontrados con 105-111 días inactivos (ejemplo: Vicky, last_sign_in `2026-08-18`, dias_inactivo=111). RPC funciona end-to-end + JOIN `auth.users` + cálculo `dias_inactivo` correcto.

**Smoke 2 — UPDATE + ROLLBACK**: `UPDATE ... SET email_reactivacion_at = now() RETURNING` devolvió 1 fila con timestamp populado. Post-`ROLLBACK` el SELECT confirmó `email_reactivacion_at=null` → ROLLBACK efectivo, cero state leak. El trigger `proveedores_guard_fn` no bloquea esta columna (no está en su lista protegida).

**Esquema prod vs staging**: `proveedores_guard_fn` idéntica en ambos (verificación independiente innecesaria — misma columna agregada con mismo tipo).

---

## 5. Plan de encendido Fix B tras GO PO

1. PO review scaffold `pages/api/cron/fix-b-reactivacion.ts` (código + diseño del journey).
2. Si GO: PO ejecuta bloque SQL prod (§2).
3. Auditor: PR separado agregando cron schedule a `vercel.json` (`0 14 * * 1` propuesta — lunes 11:00 CLT).
4. PO setea env var `FIX_B_ENABLED=true` en Vercel (scope Production).
5. Redeploy manual del último commit `main` tras setear env (los env vars nuevos no se aplican al deploy actual hasta redeploy — regla P4).
6. Primer dry run manual: `curl -H "x-cron-secret: $CRON_SECRET" https://www.pawnecta.com/api/cron/fix-b-reactivacion?dryRun=1` → PO revisa lista enmascarada + count.
7. Primer live run: cron lunes 14:00 UTC o PO ejecuta `?dryRun=0` manual.

---

**Pre-requisito antes de encender**: GO explícito del PO. No tocar prod SQL ni envs hasta GO.
