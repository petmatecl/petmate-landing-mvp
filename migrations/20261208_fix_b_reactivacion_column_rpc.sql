-- Sprint Fix B — Correo de reactivación (2026-12-08 PR #296).
-- Aplicado a staging 2026-12-08 vía MCP apply_migration.
-- Enmendado 2026-12-08 PM tras hallazgo PO:
--   (a) search_path era 'public, auth' entre comillas simples → PG lo trataba
--       como UN schema literal. Corregido a sintaxis sin comillas (identifiers).
--   (b) Faltaba REVOKE ALL FROM PUBLIC, anon, authenticated antes del GRANT →
--       la RPC quedaba ejecutable por anon/authenticated por los defaults de PG.
--       Agregado REVOKE para asegurar que SOLO service_role puede ejecutar.
--   (c) El correo es para proveedores SIN servicio publicado. La RPC previa
--       traía cualquier proveedor inactivo. Agregado filtro
--       NOT EXISTS servicios_publicados activos.
--
-- Enmendado 2026-12-09 PM tras dispatch PO vespertino:
--   (d) Criterio cambiado a ≥14 días desde signup (no 30 inactivo). Parámetro
--       renombrado a p_dias_antiguedad.
--   (e) Agregado segmento retornado por la RPC: A (last_sign_in_at NOT NULL —
--       ingresó alguna vez) vs B (last_sign_in_at IS NULL — nunca ingresó).
--   (f) RETURNS TABLE ahora incluye columnas `segmento text, dias_desde_signup
--       integer` en vez de `dias_inactivo`. Firma de la función cambia: callers
--       afectados = endpoint pages/api/cron/fix-b-reactivacion.ts.
--   (g) Agregadas exclusiones manuales (Eduardo Cano + emails de prueba y equipo)
--       en el WHERE para coincidir con el pool PO 2026-12-09.
--   P6.3b: CREATE OR REPLACE sobre misma signature preserva proacl; DROP+CREATE
--   por cambio de signature NO preserva privilegios. Como la signature cambia
--   (p_dias_inactivo → p_dias_antiguedad y columnas retornadas), hacemos
--   DROP + CREATE + REVOKE/GRANT explícitos abajo (regla CLAUDE.md P6.2).
--
-- Un solo bloque por diseño del sprint. Idempotente.

BEGIN;

ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS email_reactivacion_at timestamptz;

-- Signature cambia (parámetros + columnas retornadas), por lo que CREATE OR
-- REPLACE no sirve. DROP IF EXISTS cubre ambas signatures (la vieja con
-- p_dias_inactivo y la nueva con p_dias_antiguedad) por nombre + arity.
DROP FUNCTION IF EXISTS public.proveedores_candidatos_reactivacion(integer, integer);

CREATE FUNCTION public.proveedores_candidatos_reactivacion(
    p_dias_antiguedad integer DEFAULT 14,
    p_limit integer DEFAULT 30
)
RETURNS TABLE (
    id uuid,
    auth_user_id uuid,
    nombre text,
    email text,
    last_sign_in_at timestamptz,
    segmento text,
    dias_desde_signup integer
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
        (CASE WHEN u.last_sign_in_at IS NULL THEN 'B' ELSE 'A' END)::text AS segmento,
        EXTRACT(DAY FROM (now() - u.created_at))::integer AS dias_desde_signup
    FROM public.proveedores p
    JOIN auth.users u ON u.id = p.auth_user_id
    WHERE p.estado = 'aprobado'
        AND p.email_reactivacion_at IS NULL
        AND u.created_at < now() - (p_dias_antiguedad || ' days')::interval
        AND NOT EXISTS (
            SELECT 1 FROM public.servicios_publicados sp
            WHERE sp.proveedor_id = p.id AND sp.activo = true
        )
        -- Exclusiones manuales (coincidir con pool PO 2026-12-09).
        AND LOWER(COALESCE(p.nombre,'') || ' ' || COALESCE(p.apellido_p,'')) NOT LIKE '%eduardo%cano%'
        AND u.email NOT ILIKE 'petmatecl%'
        AND u.email NOT ILIKE 'acanocts%'
        AND u.email NOT ILIKE '%@test.pawnecta.com'
        AND u.email NOT ILIKE 'smoke-%'
        AND u.email NOT ILIKE 'e2e-%'
        AND u.email NOT ILIKE '%+e2e-%'
        AND u.email NOT ILIKE '%+tutor%'
        AND u.email NOT ILIKE '%+qa-%'
    ORDER BY u.created_at ASC
    LIMIT p_limit;
END;
$$;

-- REVOKE PUBLIC + anon + authenticated + GRANT service_role. Explícito tras
-- DROP+CREATE — un CREATE nuevo (sin REPLACE sobre misma signature) NO hereda
-- grants previos (regla CLAUDE.md P6.2).
REVOKE ALL ON FUNCTION public.proveedores_candidatos_reactivacion(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.proveedores_candidatos_reactivacion(integer, integer) TO service_role;

COMMIT;

-- Verificación final (un solo SELECT con proacl + has_function_privilege).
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
