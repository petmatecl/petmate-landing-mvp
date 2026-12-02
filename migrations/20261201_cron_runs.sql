-- Migration: 20261201_cron_runs.sql
-- ----------------------------------------------------------------------------
-- Sprint CRON-RUNS (2026-12-01) — tabla de registro de ejecuciones de crons.
--
-- Motivación: hoy la única forma de saber si un cron corrió es leer
-- Vercel runtime logs (retención ≤ 30d en Pro) o inferir de efectos
-- indirectos en BD (filas creadas/updated). Al diagnosticar si el guard
-- #243 cubría invocaciones reales de Vercel Cron 1-dic, el pool=0 del
-- dashboard no distinguía entre 3 estados idénticos ("no corrió", "corrió
-- + guard_fail", "corrió + success silenciado por retención").
--
-- Fix: cada handler cron inserta `status='started'` al arrancar + updatea
-- `status=success|error|skipped_*` + `ended_at` + `details` al cerrar.
-- Consulta 48h: `SELECT ... FROM cron_runs WHERE started_at >= NOW() - '48h'`.
--
-- Trazabilidad: propuesta en docs/bitacora/incidentes-20261201.md §
-- "Propuesta registro mínimo permanente".
--
-- RLS: deny para anon/authenticated (tabla operativa, no expuesta al cliente).
-- Solo service_role puede leer/escribir (bypassRLS automático en crons).
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.cron_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    cron_name text NOT NULL,
    started_at timestamptz NOT NULL DEFAULT now(),
    ended_at timestamptz,
    status text NOT NULL CHECK (status IN ('started', 'success', 'error', 'skipped_env', 'skipped_guard')),
    details jsonb
);

COMMENT ON TABLE public.cron_runs IS
    'Registro operativo de ejecuciones de cron (Vercel Cron). INSERT al arrancar (status=started) + UPDATE al cerrar (status=success|error|skipped_*). Retención: sin TTL por ahora — los crons corren pocas veces/día, acumulación < 2k filas/año. Si crece, agregar DELETE FROM cron_runs WHERE started_at < NOW() - INTERVAL ''90 days'' al cleanup-visitas-tracking.';

COMMENT ON COLUMN public.cron_runs.cron_name IS
    'Nombre del cron: ej. recordatorio-reserva, invitacion-resenas, reset-visitas-mes, cleanup-visitas-tracking, recordatorio-mensajes, recordatorio-onboarding.';
COMMENT ON COLUMN public.cron_runs.status IS
    'started: INSERT al arrancar. success: cerrado limpio. error: exception atrapada. skipped_env: skipIfNonProd. skipped_guard: validateCronRequest rechazó.';
COMMENT ON COLUMN public.cron_runs.details IS
    'JSONB opcional: counts, errors, metadata (emails_sent, elegibles, failures array con reasons).';

CREATE INDEX IF NOT EXISTS idx_cron_runs_name_started
    ON public.cron_runs (cron_name, started_at DESC);

-- GRANTs. Patrón categorias_servicio: permissive a nivel tabla +
-- RLS strict controla acceso real.
-- Sprint CRON-RUNS post-fix (2026-12-01): el intento inicial tenía RLS
-- + policy admin_select SIN GRANTs → service_role no podía INSERT/UPDATE
-- (los crons no podían escribir, aunque la policy no afectara service_role)
-- porque Supabase RLS NO reemplaza los GRANTs a nivel tabla. Fix: GRANT ALL
-- a service_role (crons escriben), GRANT SELECT a authenticated (dashboard
-- admin lee sujeto a policy is_admin), NO GRANT a anon (tabla operativa).
GRANT ALL ON public.cron_runs TO service_role;
GRANT SELECT ON public.cron_runs TO authenticated;

-- RLS: deny client-side access (anon no tiene GRANT; authenticated solo
-- SELECT bajo policy admin).
ALTER TABLE public.cron_runs ENABLE ROW LEVEL SECURITY;

-- Policy admin-only SELECT (para que /admin pueda leer en dashboard futuro).
DROP POLICY IF EXISTS "cron_runs_admin_select" ON public.cron_runs;
CREATE POLICY "cron_runs_admin_select"
    ON public.cron_runs
    FOR SELECT
    TO authenticated
    USING (public.is_admin());

-- service_role bypassa RLS automáticamente y además tiene GRANT ALL →
-- los crons con createClient(SUPABASE_SERVICE_ROLE_KEY) pueden INSERT
-- + UPDATE sin fricción. anon rechazado por falta de GRANT.

-- =============================================================================
-- VERIFICACIONES POST-APPLY:
-- =============================================================================
--   SELECT
--     EXISTS(SELECT 1 FROM information_schema.tables
--             WHERE table_schema='public' AND table_name='cron_runs')              AS tabla,
--     EXISTS(SELECT 1 FROM pg_indexes
--             WHERE indexname='idx_cron_runs_name_started')                         AS indice,
--     (SELECT relrowsecurity FROM pg_class
--       WHERE relname='cron_runs' AND relnamespace='public'::regnamespace)          AS rls_enabled,
--     (SELECT COUNT(*) FROM pg_policies WHERE tablename='cron_runs')                AS policies,
--     (SELECT COUNT(DISTINCT grantee) FROM information_schema.role_table_grants
--       WHERE table_schema='public' AND table_name='cron_runs'
--         AND grantee IN ('authenticated','service_role'))                          AS grantees;
--   -- Esperado: tabla=true, indice=true, rls_enabled=true, policies=1, grantees=2

-- =============================================================================
-- SQL CORRECTIVO (si ya aplicaste la versión sin GRANTs — fix idempotente):
-- =============================================================================
--   GRANT ALL ON public.cron_runs TO service_role;
--   GRANT SELECT ON public.cron_runs TO authenticated;

-- =============================================================================
-- ROLLBACK:
-- =============================================================================
--   DROP TABLE IF EXISTS public.cron_runs;
