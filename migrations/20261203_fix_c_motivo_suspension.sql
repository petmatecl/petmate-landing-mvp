-- Migración Fix C — motivo_suspension (sprint fix-c-impl 2026-12-03).
-- Texto EXACTO revisado por el PO contra producción + aplicado en prod
-- 2026-12-03 ~16:49 UTC + reaplicado en staging ~16:53 UTC para match.
-- Verificación post-apply: columnas_nuevas=3, rpc_con_campos=true,
-- permisos_rpc={postgres,authenticated,service_role} (sin anon ni PUBLIC),
-- guard_protege=true, visibles_en_vista=30 (prod).
--
-- Rollback ejecutable: ver docs/bitacora/incidentes-20261203.md §
-- "Fix C aplicado en prod".

BEGIN;

ALTER TABLE public.proveedores
  ADD COLUMN IF NOT EXISTS motivo_suspension TEXT NULL,
  ADD COLUMN IF NOT EXISTS suspendido_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS suspendido_por UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.proveedores_guard_fn()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_is_admin boolean;
  v_current_role text;
BEGIN
  v_current_role := current_setting('role', true);

  IF v_current_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  v_is_admin := public.is_admin();
  IF v_is_admin THEN
    RETURN NEW;
  END IF;

  IF NEW.estado IS DISTINCT FROM OLD.estado THEN
    RAISE EXCEPTION 'proveedores.estado can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.roles IS DISTINCT FROM OLD.roles THEN
    RAISE EXCEPTION 'proveedores.roles can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.verificacion_estado IS DISTINCT FROM OLD.verificacion_estado THEN
    IF NEW.verificacion_estado NOT IN ('sin_enviar', 'pendiente')
       OR OLD.verificacion_estado NOT IN ('sin_enviar', 'pendiente') THEN
      RAISE EXCEPTION 'proveedores.verificacion_estado: only admin can transition to/from aprobado/rechazado'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF NEW.rut_verificado IS DISTINCT FROM OLD.rut_verificado THEN
    RAISE EXCEPTION 'proveedores.rut_verificado can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.aprobado_at IS DISTINCT FROM OLD.aprobado_at THEN
    RAISE EXCEPTION 'proveedores.aprobado_at can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.aprobado_por IS DISTINCT FROM OLD.aprobado_por THEN
    RAISE EXCEPTION 'proveedores.aprobado_por can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.motivo_rechazo IS DISTINCT FROM OLD.motivo_rechazo THEN
    RAISE EXCEPTION 'proveedores.motivo_rechazo can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.motivo_suspension IS DISTINCT FROM OLD.motivo_suspension THEN
    RAISE EXCEPTION 'proveedores.motivo_suspension can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.suspendido_at IS DISTINCT FROM OLD.suspendido_at THEN
    RAISE EXCEPTION 'proveedores.suspendido_at can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.suspendido_por IS DISTINCT FROM OLD.suspendido_por THEN
    RAISE EXCEPTION 'proveedores.suspendido_por can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id THEN
    RAISE EXCEPTION 'proveedores.auth_user_id is immutable'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'proveedores.id is immutable'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'proveedores.created_at is immutable'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.codigo_referido IS DISTINCT FROM OLD.codigo_referido THEN
    RAISE EXCEPTION 'proveedores.codigo_referido can only be changed by admin or service role'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$function$;

DROP FUNCTION IF EXISTS public.admin_listar_proveedores();

CREATE FUNCTION public.admin_listar_proveedores()
 RETURNS TABLE(
    id uuid, nombre text, apellido_p text, apellido_m text, nombre_publico text,
    rut text, rut_verificado boolean, comuna text, region text, foto_perfil text,
    estado text, verificacion_estado text, es_ejemplo boolean, perfil_completo boolean,
    telefono text, whatsapp text, created_at timestamp with time zone,
    auth_user_id uuid, email_auth text, email_confirmado boolean,
    last_sign_in_at timestamp with time zone, banned_until timestamp with time zone,
    n_servicios bigint, n_servicios_activos bigint,
    motivo_suspension text, suspendido_at timestamp with time zone, suspendido_por uuid
 )
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT p.id, p.nombre, p.apellido_p, p.apellido_m, p.nombre_publico,
           p.rut, p.rut_verificado, p.comuna, p.region, p.foto_perfil, p.estado,
           p.verificacion_estado, p.es_ejemplo, p.perfil_completo,
           p.telefono, p.whatsapp,
           p.created_at, p.auth_user_id,
           au.email::text AS email_auth,
           (au.email_confirmed_at IS NOT NULL) AS email_confirmado,
           au.last_sign_in_at, au.banned_until,
           (SELECT COUNT(*) FROM public.servicios_publicados s
             WHERE s.proveedor_id = p.id) AS n_servicios,
           (SELECT COUNT(*) FROM public.servicios_publicados s
             WHERE s.proveedor_id = p.id AND s.activo = true) AS n_servicios_activos,
           p.motivo_suspension, p.suspendido_at, p.suspendido_por
      FROM public.proveedores p
      LEFT JOIN auth.users au ON au.id = p.auth_user_id
     ORDER BY p.created_at DESC;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_listar_proveedores() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_listar_proveedores() TO authenticated, service_role;

COMMIT;
