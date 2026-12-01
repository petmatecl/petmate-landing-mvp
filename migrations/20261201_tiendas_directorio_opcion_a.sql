-- Migration: 20261201_tiendas_directorio_opcion_a.sql
-- ----------------------------------------------------------------------------
-- Sprint TIENDAS opción A REDISEÑO (2026-12-01).
--
-- Historial:
--   - v1 (2026-12-01 AM, RECHAZADA por PO): intentaba usar `tipo_entidad='tienda'`
--     en el índice parcial sin modificar el CHECK constraint
--     (tipo_entidad = ANY('persona_natural','empresa')). Hubiera aplicado sin
--     error pero cualquier INSERT de tienda fallaría (23514 check violation).
--     Verificación en staging solo contó columnas — no insertó un row real.
--     Hallazgo: verificación por conteo es insuficiente.
--
--   - v2 (esta, 2026-12-01 PM): columna NUEVA `tipo_perfil text NOT NULL
--     DEFAULT 'servicios' CHECK IN ('servicios','tienda','ambos')` — separada
--     de `tipo_entidad` (persona_natural|empresa) que sigue intacto. Cubre
--     "tienda que además ofrece servicios" via `tipo_perfil='ambos'`.
--     Smoke staging con escritura real validó el flow completo (insert 3
--     tiendas física/virtual/mixta + lectura anon vía proveedores_publicos +
--     lectura dueño vía RLS + cleanup cascade).
--
-- Decisiones del PO 2026-12-01:
--   D1. tipo_perfil separado, no sobrecargar tipo_entidad.
--   D2. BEGIN/COMMIT envolvente.
--   D3. Verificación final en el mismo bloque.
--   D4. GRANTs permissive + RLS strict (patrón categorias_servicio).
--   D5. Extender vista proveedores_publicos con las columnas nuevas.
--
-- Blast radius: cero sobre data existente. Todos los proveedores quedan con
-- `tipo_perfil='servicios'` (default), tienda_* NULL. Non-breaking para flows
-- actuales — hoy ningún query filtra por tipo_perfil.
-- ----------------------------------------------------------------------------

BEGIN;

-- 1. Nueva columna tipo_perfil (separada de tipo_entidad).
ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS tipo_perfil text NOT NULL DEFAULT 'servicios';

ALTER TABLE public.proveedores
    DROP CONSTRAINT IF EXISTS proveedores_tipo_perfil_check;
ALTER TABLE public.proveedores
    ADD CONSTRAINT proveedores_tipo_perfil_check
    CHECK (tipo_perfil IN ('servicios', 'tienda', 'ambos'));

COMMENT ON COLUMN public.proveedores.tipo_perfil IS
    'Modo de uso del proveedor: servicios (default — flow histórico), tienda (directorio sin servicios), ambos (negocio mixto). Distinto a tipo_entidad (persona_natural|empresa) que describe la figura legal.';

-- 2. Columnas tienda_*.
ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS tienda_direccion text,
    ADD COLUMN IF NOT EXISTS tienda_horario jsonb,
    ADD COLUMN IF NOT EXISTS tienda_sitio_web text,
    ADD COLUMN IF NOT EXISTS tienda_tipo text,
    ADD COLUMN IF NOT EXISTS tienda_zona_despacho text[],
    ADD COLUMN IF NOT EXISTS tienda_lat numeric(10, 7),
    ADD COLUMN IF NOT EXISTS tienda_lng numeric(10, 7);

ALTER TABLE public.proveedores
    DROP CONSTRAINT IF EXISTS proveedores_tienda_tipo_check;
ALTER TABLE public.proveedores
    ADD CONSTRAINT proveedores_tienda_tipo_check
    CHECK (tienda_tipo IS NULL OR tienda_tipo IN ('fisica', 'virtual', 'ambas'));

COMMENT ON COLUMN public.proveedores.tienda_direccion IS 'Dirección visible en ficha pública. Solo tienda_tipo=fisica|ambas.';
COMMENT ON COLUMN public.proveedores.tienda_horario IS 'JSONB con horario por día: {"lun_vie":"09-19","sab":"10-14","dom":"cerrado"}.';
COMMENT ON COLUMN public.proveedores.tienda_sitio_web IS 'URL externa (sitio web, Instagram, WhatsApp). CTA primario para virtual/ambas.';
COMMENT ON COLUMN public.proveedores.tienda_tipo IS 'fisica | virtual | ambas — decide render de ficha + GA4 event sources.';
COMMENT ON COLUMN public.proveedores.tienda_zona_despacho IS 'Array de comunas que cubre el despacho. Solo tienda_tipo=virtual|ambas.';
COMMENT ON COLUMN public.proveedores.tienda_lat IS 'Latitud para Leaflet pin en ficha. Solo tienda_tipo=fisica|ambas.';
COMMENT ON COLUMN public.proveedores.tienda_lng IS 'Longitud para Leaflet pin en ficha. Solo tienda_tipo=fisica|ambas.';

-- 3. Taxonomía categorias_tienda.
CREATE TABLE IF NOT EXISTS public.categorias_tienda (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    nombre text NOT NULL,
    activa boolean NOT NULL DEFAULT true,
    orden integer NOT NULL DEFAULT 100,
    created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.categorias_tienda IS
    'Taxonomía de categorías de PRODUCTO (alimento, accesorios, higiene, etc.) — distinta a `categorias_servicio`. M:N con proveedores via `proveedor_categoria_tienda`.';

INSERT INTO public.categorias_tienda (slug, nombre, orden) VALUES
    ('alimento',   'Alimento y nutrición',       10),
    ('accesorios', 'Accesorios',                 20),
    ('higiene',    'Higiene y cuidado',          30),
    ('juguetes',   'Juguetes',                   40),
    ('general',    'General (varios productos)', 100)
ON CONFLICT (slug) DO NOTHING;

-- 4. M:N proveedor_categoria_tienda.
CREATE TABLE IF NOT EXISTS public.proveedor_categoria_tienda (
    proveedor_id uuid NOT NULL REFERENCES public.proveedores(id) ON DELETE CASCADE,
    categoria_tienda_id uuid NOT NULL REFERENCES public.categorias_tienda(id),
    PRIMARY KEY (proveedor_id, categoria_tienda_id)
);

COMMENT ON TABLE public.proveedor_categoria_tienda IS
    'M:N entre proveedores (tipo_perfil IN (''tienda'',''ambos'')) y categorias_tienda.';

-- 5. GRANTs permissive (patrón categorias_servicio) — RLS strict controla acceso real.
GRANT ALL ON public.categorias_tienda TO anon, authenticated, service_role;
GRANT ALL ON public.proveedor_categoria_tienda TO anon, authenticated, service_role;

-- 6. RLS + policies.
ALTER TABLE public.categorias_tienda ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proveedor_categoria_tienda ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categorias_tienda_public_select" ON public.categorias_tienda;
CREATE POLICY "categorias_tienda_public_select"
    ON public.categorias_tienda FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "pct_public_select" ON public.proveedor_categoria_tienda;
CREATE POLICY "pct_public_select"
    ON public.proveedor_categoria_tienda FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "pct_owner_write" ON public.proveedor_categoria_tienda;
CREATE POLICY "pct_owner_write"
    ON public.proveedor_categoria_tienda FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.proveedores p
                   WHERE p.id = proveedor_categoria_tienda.proveedor_id
                     AND (p.auth_user_id = auth.uid() OR public.is_admin())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.proveedores p
                        WHERE p.id = proveedor_categoria_tienda.proveedor_id
                          AND (p.auth_user_id = auth.uid() OR public.is_admin())));

-- 7. Indexes.
DROP INDEX IF EXISTS public.idx_proveedores_tipo_entidad_estado;  -- Legacy del intento v1 (si existe).
CREATE INDEX IF NOT EXISTS idx_proveedores_tipo_perfil_estado
    ON public.proveedores (tipo_perfil, estado)
    WHERE tipo_perfil IN ('tienda', 'ambos');

CREATE INDEX IF NOT EXISTS idx_proveedores_tienda_zona_despacho_gin
    ON public.proveedores USING GIN (tienda_zona_despacho);

-- 8. Extender vista proveedores_publicos — columnas nuevas al final
--    (CREATE OR REPLACE no permite reorder, solo append).
CREATE OR REPLACE VIEW public.proveedores_publicos AS
SELECT id,
    auth_user_id,
    nombre,
    apellido_p,
    nombre_publico,
    foto_perfil,
    bio,
    comuna,
    region,
    comunas_cobertura,
    tipo_entidad,
    razon_social,
    nombre_fantasia,
    giro,
    ocupacion,
    anios_experiencia,
    certificaciones,
    primera_ayuda,
    rut_verificado,
    miembro_asociacion,
    idiomas,
    politica_cancelacion,
    politica_cancelacion_nota,
    round(lat, 2)::double precision AS lat,
    round(lng, 2)::double precision AS lng,
    CASE WHEN mostrar_telefono THEN telefono ELSE NULL::text END AS telefono,
    CASE WHEN mostrar_whatsapp THEN whatsapp ELSE NULL::text END AS whatsapp,
    CASE WHEN mostrar_email THEN email_publico ELSE NULL::text END AS email_publico,
    mostrar_telefono,
    mostrar_whatsapp,
    mostrar_email,
    sitio_web,
    instagram,
    facebook,
    tiktok,
    youtube,
    galeria,
    estado,
    created_at,
    updated_at,
    perfil_completo,
    es_ejemplo,
    visitas_total,
    visitas_mes,
    favoritos_total,
    -- Columnas nuevas (append — CREATE OR REPLACE VIEW).
    tipo_perfil,
    tienda_direccion,
    tienda_horario,
    tienda_sitio_web,
    tienda_tipo,
    tienda_zona_despacho,
    tienda_lat,
    tienda_lng
FROM public.proveedores
WHERE estado = 'aprobado'::text;

COMMIT;

-- =============================================================================
-- VERIFICACIÓN FINAL (post-COMMIT) — ejecutar en el mismo paste.
-- Resultado esperado (1 fila):
--   col_tipo_perfil=1, check_tipo_perfil (contiene whitelist),
--   cols_tienda=7, seed=5, policies=3, indexes=2, view_ok=4,
--   grants_tiendas=6 (2 tablas × 3 roles).
-- =============================================================================
SELECT
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='proveedores' AND column_name='tipo_perfil')              AS col_tipo_perfil,
  (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='proveedores_tipo_perfil_check')    AS check_tipo_perfil,
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='proveedores' AND column_name LIKE 'tienda_%')           AS cols_tienda,
  (SELECT COUNT(*) FROM public.categorias_tienda)                                                        AS seed,
  (SELECT COUNT(*) FROM pg_policies
    WHERE schemaname='public' AND tablename IN ('categorias_tienda','proveedor_categoria_tienda'))      AS policies,
  (SELECT COUNT(*) FROM pg_indexes
    WHERE schemaname='public' AND indexname IN
      ('idx_proveedores_tipo_perfil_estado','idx_proveedores_tienda_zona_despacho_gin'))                AS indexes,
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='proveedores_publicos'
      AND column_name IN ('tipo_perfil','tienda_tipo','tienda_direccion','tienda_zona_despacho'))       AS view_ok,
  (SELECT COUNT(DISTINCT grantee || '|' || table_name) FROM information_schema.role_table_grants
    WHERE table_schema='public' AND table_name IN ('categorias_tienda','proveedor_categoria_tienda')
      AND grantee IN ('anon','authenticated','service_role')
      AND privilege_type='SELECT')                                                                      AS grants_tiendas;

-- =============================================================================
-- ROLLBACK (si algo sale mal):
-- =============================================================================
--   DROP VIEW IF EXISTS public.proveedores_publicos;
--   -- Recrear versión anterior SIN las 8 columnas nuevas (snapshot pre-apply).
--   DROP TABLE IF EXISTS public.proveedor_categoria_tienda;
--   DROP TABLE IF EXISTS public.categorias_tienda;
--   DROP INDEX IF EXISTS public.idx_proveedores_tipo_perfil_estado;
--   DROP INDEX IF EXISTS public.idx_proveedores_tienda_zona_despacho_gin;
--   ALTER TABLE public.proveedores
--     DROP COLUMN IF EXISTS tipo_perfil,
--     DROP COLUMN IF EXISTS tienda_direccion,
--     DROP COLUMN IF EXISTS tienda_horario,
--     DROP COLUMN IF EXISTS tienda_sitio_web,
--     DROP COLUMN IF EXISTS tienda_tipo,
--     DROP COLUMN IF EXISTS tienda_zona_despacho,
--     DROP COLUMN IF EXISTS tienda_lat,
--     DROP COLUMN IF EXISTS tienda_lng,
--     DROP CONSTRAINT IF EXISTS proveedores_tipo_perfil_check,
--     DROP CONSTRAINT IF EXISTS proveedores_tienda_tipo_check;
