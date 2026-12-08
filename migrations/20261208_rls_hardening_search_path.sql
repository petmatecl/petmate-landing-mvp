-- Sprint hardening RLS/PII item 11 (2026-12-08). ENMENDADO 2026-12-08 tras hallazgo PO:
-- la versión anterior usaba 'public, auth' entre comillas simples → PG lo trataba
-- como UN schema literal llamado "public, auth" (verificado vía pg_proc.proconfig).
-- Sintaxis correcta: identifiers separados por coma, sin comillas.
--
-- 8 funciones SECURITY DEFINER del schema public sin SET search_path explícito
-- (riesgo search_path hijacking). ALTER FUNCTION no recrea → preserva body + GRANTs
-- existentes. Idempotente.

BEGIN;

ALTER FUNCTION public.actualizar_rating_servicio() SET search_path = public;
ALTER FUNCTION public.calcular_perfil_completo_proveedor(uuid) SET search_path = public;
ALTER FUNCTION public.incrementar_vistas(uuid) SET search_path = public;
ALTER FUNCTION public.incrementar_vistas_servicio(uuid) SET search_path = public;
ALTER FUNCTION public.is_admin() SET search_path = public, auth;
ALTER FUNCTION public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text) SET search_path = public;
ALTER FUNCTION public.send_notification(uuid, text, text, text, text, jsonb) SET search_path = public;
ALTER FUNCTION public.trg_servicio_recalcular_completo_proveedor() SET search_path = public;

-- También corrige admin_listar_proveedores creada antes del sprint: tenía
-- search_path="public, auth" con comillas dobles (otro flavor del mismo bug).
-- Eliminada cualquier ambigüedad.
ALTER FUNCTION public.admin_listar_proveedores() SET search_path = public, auth;

COMMIT;

-- Verificación final: 0 filas esperadas.
-- (a) Cero funciones SECURITY DEFINER del schema public sin search_path.
-- (b) Cero funciones con search_path mal formateado (nombres entre comillas).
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
