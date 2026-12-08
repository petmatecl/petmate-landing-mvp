-- Sprint ORIGEN-DE-REGISTROS (2026-12-08 PR #307).
-- Aplicado a staging 2026-12-08 vía MCP apply_migration.
-- Pendiente aplicar a prod (PO ejecuta este bloque en SQL Editor).
--
-- Columnas de atribución de campaña al signup. First-touch session
-- (sessionStorage → signup endpoint → BD). Cero PII en columnas.
--
-- Incluye actualización del guard proveedores_guard_fn para bloquear
-- re-escritura de las columnas desde role authenticated post-signup
-- (anti fraude de atribución). CREATE OR REPLACE con misma signature
-- → preserva GRANTs (P6.2).

BEGIN;

ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS utm_source text,
    ADD COLUMN IF NOT EXISTS utm_medium text,
    ADD COLUMN IF NOT EXISTS utm_campaign text,
    ADD COLUMN IF NOT EXISTS utm_content text,
    ADD COLUMN IF NOT EXISTS src_interno text;

ALTER TABLE public.usuarios_buscadores
    ADD COLUMN IF NOT EXISTS utm_source text,
    ADD COLUMN IF NOT EXISTS utm_medium text,
    ADD COLUMN IF NOT EXISTS utm_campaign text,
    ADD COLUMN IF NOT EXISTS utm_content text,
    ADD COLUMN IF NOT EXISTS src_interno text;

CREATE INDEX IF NOT EXISTS idx_proveedores_utm_campaign ON public.proveedores(utm_campaign) WHERE utm_campaign IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_proveedores_src_interno ON public.proveedores(src_interno) WHERE src_interno IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_usuarios_utm_campaign ON public.usuarios_buscadores(utm_campaign) WHERE utm_campaign IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_usuarios_src_interno ON public.usuarios_buscadores(src_interno) WHERE src_interno IS NOT NULL;

COMMENT ON COLUMN public.proveedores.utm_source IS 'Atribución campaña — origen tráfico (meta/google/newsletter). Capturado al signup desde sessionStorage. First-touch session. Cero PII. Immutable post-signup via guard.';
COMMENT ON COLUMN public.proveedores.utm_medium IS 'Atribución campaña — tipo canal (cpc/social_organic/email). Immutable post-signup.';
COMMENT ON COLUMN public.proveedores.utm_campaign IS 'Atribución campaña — nombre de la campaña (lanzamiento_dic26, etc). Immutable post-signup.';
COMMENT ON COLUMN public.proveedores.utm_content IS 'Atribución campaña — variante del anuncio (ad_v1, etc). Immutable post-signup.';
COMMENT ON COLUMN public.proveedores.src_interno IS 'Atribución — origen interno (home_hero_b, invitacion_dm_aldo, etc). Immutable post-signup.';

COMMENT ON COLUMN public.usuarios_buscadores.utm_source IS 'Atribución campaña — origen tráfico. First-touch session.';
COMMENT ON COLUMN public.usuarios_buscadores.utm_medium IS 'Atribución campaña — tipo canal.';
COMMENT ON COLUMN public.usuarios_buscadores.utm_campaign IS 'Atribución campaña — nombre de la campaña.';
COMMENT ON COLUMN public.usuarios_buscadores.utm_content IS 'Atribución campaña — variante del anuncio.';
COMMENT ON COLUMN public.usuarios_buscadores.src_interno IS 'Atribución — origen interno.';

-- Guard actualizado: bloquea cambio de utm_*/src_interno desde role authenticated.
-- Service_role y admin siguen pudiendo escribir (signup y correcciones admin).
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
    RAISE EXCEPTION 'proveedores.estado can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.roles IS DISTINCT FROM OLD.roles THEN
    RAISE EXCEPTION 'proveedores.roles can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.verificacion_estado IS DISTINCT FROM OLD.verificacion_estado THEN
    IF NEW.verificacion_estado NOT IN ('sin_enviar', 'pendiente')
       OR OLD.verificacion_estado NOT IN ('sin_enviar', 'pendiente') THEN
      RAISE EXCEPTION 'proveedores.verificacion_estado: only admin can transition to/from aprobado/rechazado' USING ERRCODE = '42501';
    END IF;
  END IF;
  IF NEW.rut_verificado IS DISTINCT FROM OLD.rut_verificado THEN
    RAISE EXCEPTION 'proveedores.rut_verificado can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.aprobado_at IS DISTINCT FROM OLD.aprobado_at THEN
    RAISE EXCEPTION 'proveedores.aprobado_at can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.aprobado_por IS DISTINCT FROM OLD.aprobado_por THEN
    RAISE EXCEPTION 'proveedores.aprobado_por can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.motivo_rechazo IS DISTINCT FROM OLD.motivo_rechazo THEN
    RAISE EXCEPTION 'proveedores.motivo_rechazo can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.motivo_suspension IS DISTINCT FROM OLD.motivo_suspension THEN
    RAISE EXCEPTION 'proveedores.motivo_suspension can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.suspendido_at IS DISTINCT FROM OLD.suspendido_at THEN
    RAISE EXCEPTION 'proveedores.suspendido_at can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.suspendido_por IS DISTINCT FROM OLD.suspendido_por THEN
    RAISE EXCEPTION 'proveedores.suspendido_por can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;
  IF NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id THEN
    RAISE EXCEPTION 'proveedores.auth_user_id is immutable' USING ERRCODE = '42501';
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'proveedores.id is immutable' USING ERRCODE = '42501';
  END IF;
  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'proveedores.created_at is immutable' USING ERRCODE = '42501';
  END IF;
  IF NEW.codigo_referido IS DISTINCT FROM OLD.codigo_referido THEN
    RAISE EXCEPTION 'proveedores.codigo_referido can only be changed by admin or service role' USING ERRCODE = '42501';
  END IF;

  -- NUEVO sprint ORIGEN-DE-REGISTROS 2026-12-08: atribución immutable post-signup.
  IF NEW.utm_source IS DISTINCT FROM OLD.utm_source THEN
    RAISE EXCEPTION 'proveedores.utm_source is immutable (set at signup by service role)' USING ERRCODE = '42501';
  END IF;
  IF NEW.utm_medium IS DISTINCT FROM OLD.utm_medium THEN
    RAISE EXCEPTION 'proveedores.utm_medium is immutable (set at signup by service role)' USING ERRCODE = '42501';
  END IF;
  IF NEW.utm_campaign IS DISTINCT FROM OLD.utm_campaign THEN
    RAISE EXCEPTION 'proveedores.utm_campaign is immutable (set at signup by service role)' USING ERRCODE = '42501';
  END IF;
  IF NEW.utm_content IS DISTINCT FROM OLD.utm_content THEN
    RAISE EXCEPTION 'proveedores.utm_content is immutable (set at signup by service role)' USING ERRCODE = '42501';
  END IF;
  IF NEW.src_interno IS DISTINCT FROM OLD.src_interno THEN
    RAISE EXCEPTION 'proveedores.src_interno is immutable (set at signup by service role)' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$function$;

COMMIT;

-- Verificación final (un solo SELECT: debe retornar 10 filas = 5 columnas por tabla).
SELECT table_name, column_name, is_nullable, data_type
FROM information_schema.columns
WHERE table_schema='public'
    AND table_name IN ('proveedores','usuarios_buscadores')
    AND column_name IN ('utm_source','utm_medium','utm_campaign','utm_content','src_interno')
ORDER BY table_name, column_name;
