-- Sprint hardening RLS/PII item 11 (2026-12-08).
-- Aplicado a staging 2026-12-08 vía MCP apply_migration.
-- Pendiente aplicar a prod (PO ejecuta el bloque de
-- docs/sprints/rls-hardening-search-path-20261208.md §3 en SQL Editor).
--
-- 8 funciones SECURITY DEFINER del schema public que no tenían
-- SET search_path configurado explícitamente (riesgo search_path
-- hijacking). ALTER FUNCTION ... SET search_path no recrea la función
-- — preserva body + GRANTs existentes. Idempotente.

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

-- Verificación final: 0 filas = ninguna función SECURITY DEFINER del
-- schema public sin search_path configurado.
SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
    AND p.prosecdef = true
    AND p.proconfig IS NULL;
