-- ============================================================================
-- migrations/20261210_rpc_proveedor_stats.sql
--
-- Sprint rpc-stats-fix (2026-12-10) — RPC SECURITY DEFINER para que el
-- dashboard del proveedor pueda leer sus métricas de `eventos_tracking`.
--
-- CONTEXTO (bug descubierto 2026-12-10, sprint landing-captures Phase 2):
-- - `public.eventos_tracking` tiene RLS ENABLED pero solo tiene 1 policy:
--   `insert_eventos_tracking_all` (INSERT, roles=public, with_check=true).
-- - CERO policy de SELECT → default deny → todo cliente authenticated ve
--   0 rows en eventos_tracking.
-- - `lib/useProveedorStats.ts` L85-156 lee eventos_tracking directo con
--   cliente autenticado → dashboard "Estadísticas" muestra 0 Vistas y
--   0 Clics WhatsApp a TODOS los proveedores reales en prod.
-- - Confluido con el PO en Studio prod 2026-12-10.
--
-- SOLUCIÓN: RPC SECURITY DEFINER con validación ownership + cero exposición
-- de filas (solo agregados). Alternativa (SELECT policy) descartada porque
-- expondría metadata/user_id de la tabla — defense-in-depth.
--
-- Seguridad (per pedido PO 2026-12-10):
-- - `SET search_path = ''` (vacío) + schema-qualified references en TODAS
--   las lecturas internas → inmune a search_path manipulation.
-- - `auth.uid()` confronted contra `public.proveedores.auth_user_id` o
--   `public.is_admin()` → solo el propio proveedor (o admin) accede.
-- - REVOKE PUBLIC + anon; GRANT authenticated → anon no la puede invocar.
--
-- PARIDAD con hook actual:
-- - vistas 7d + trend prev 7d: `eventos_tracking` tipo=vista_servicio.
-- - conversaciones 30d: `conversations.sitter_id = p_proveedor_id`.
-- - whatsapp clicks 30d: `eventos_tracking` tipo=click_whatsapp.
-- - contactos 30d: `contactos.proveedor_id`.
-- - rating + total evaluaciones: `evaluaciones` estado=aprobado.
--
-- Test verificado staging ANTES de prod (ver `scripts/rpc-proveedor-stats-
-- paridad.ts` + spec e2e). PO tiene que correr este SQL en Studio staging
-- primero (una sola corrida = idempotente por CREATE OR REPLACE).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.proveedor_stats(p_proveedor_id uuid)
RETURNS TABLE (
    vistas_7d         integer,
    vistas_prev_7d    integer,
    conversaciones_30d integer,
    whatsapp_clicks_30d integer,
    contactos_30d     integer,
    rating_promedio   numeric,
    total_evaluaciones integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_auth_uid uuid := auth.uid();
    v_servicios uuid[];
BEGIN
    -- Ownership: solo el propio proveedor (via auth_user_id) o admin.
    IF v_auth_uid IS NULL THEN
        RAISE EXCEPTION 'unauthenticated' USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
          FROM public.proveedores p
         WHERE p.id = p_proveedor_id
           AND (p.auth_user_id = v_auth_uid OR public.is_admin() = true)
    ) THEN
        RAISE EXCEPTION 'forbidden_not_owner' USING ERRCODE = '42501';
    END IF;

    -- Materialize serviciosIds una vez (evita repeat subquery en cada count).
    SELECT COALESCE(array_agg(sp.id), ARRAY[]::uuid[]) INTO v_servicios
      FROM public.servicios_publicados sp
     WHERE sp.proveedor_id = p_proveedor_id;

    RETURN QUERY
    SELECT
        -- vistas 7d
        (SELECT count(*)::integer
           FROM public.eventos_tracking et
          WHERE et.tipo = 'vista_servicio'
            AND et.servicio_id = ANY(v_servicios)
            AND et.created_at >= now() - interval '7 days') AS vistas_7d,
        -- vistas previas (7-14 días atrás) para el cálculo del trend
        (SELECT count(*)::integer
           FROM public.eventos_tracking et
          WHERE et.tipo = 'vista_servicio'
            AND et.servicio_id = ANY(v_servicios)
            AND et.created_at >= now() - interval '14 days'
            AND et.created_at <  now() - interval '7 days') AS vistas_prev_7d,
        -- conversaciones 30d (nuevas iniciadas en los últimos 30d)
        (SELECT count(*)::integer
           FROM public.conversations c
          WHERE c.sitter_id = p_proveedor_id
            AND c.created_at >= now() - interval '30 days') AS conversaciones_30d,
        -- whatsapp clicks 30d
        (SELECT count(*)::integer
           FROM public.eventos_tracking et
          WHERE et.tipo = 'click_whatsapp'
            AND et.servicio_id = ANY(v_servicios)
            AND et.created_at >= now() - interval '30 days') AS whatsapp_clicks_30d,
        -- contactos 30d
        (SELECT count(*)::integer
           FROM public.contactos cn
          WHERE cn.proveedor_id = p_proveedor_id
            AND cn.created_at >= now() - interval '30 days') AS contactos_30d,
        -- rating promedio (solo aprobadas)
        (SELECT COALESCE(round(avg(e.rating)::numeric, 1), 0)::numeric
           FROM public.evaluaciones e
          WHERE e.proveedor_id = p_proveedor_id
            AND e.estado = 'aprobado') AS rating_promedio,
        -- total evaluaciones aprobadas
        (SELECT count(*)::integer
           FROM public.evaluaciones e
          WHERE e.proveedor_id = p_proveedor_id
            AND e.estado = 'aprobado') AS total_evaluaciones;
END;
$$;

-- Permisos: solo authenticated. Anon no debe poder invocar — la función
-- exige auth.uid() y arrojaría, pero cerramos el gate explícito.
REVOKE EXECUTE ON FUNCTION public.proveedor_stats(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.proveedor_stats(uuid) TO authenticated;

-- ============================================================================
-- Verificación post-aplicación (opcional, correr una vez):
--
--   -- Debe retornar una fila con los 7 campos (contexto con usuario válido):
--   SELECT * FROM public.proveedor_stats('<proveedor_id_uuid>');
--
--   -- Debe fallar con forbidden_not_owner (contexto de otro usuario):
--   SELECT * FROM public.proveedor_stats('<otro_proveedor_id>');
--
--   -- Debe fallar con unauthenticated (contexto anon):
--   SET ROLE anon;
--   SELECT * FROM public.proveedor_stats('<cualquier_id>');
--   RESET ROLE;
-- ============================================================================
