-- Sprint Fix B — Correo de reactivación (2026-12-08 PR #296).
-- Aplicado a staging 2026-12-08 vía MCP apply_migration.
-- Pendiente aplicar a prod (PO ejecuta el bloque de
-- docs/sprints/fix-b-reactivacion-20261208.md §2 en SQL Editor).
--
-- Agrega columna + RPC + GRANT. Idempotente (IF NOT EXISTS + CREATE OR
-- REPLACE). Un solo bloque por diseño del sprint.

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
