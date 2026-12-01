-- Migration: 20261201_tiendas_directorio_opcion_a.sql
-- ----------------------------------------------------------------------------
-- Sprint TIENDAS opción A (2026-12-01) — Directorio de tiendas sin catálogo
-- ni pagos. Reusa `proveedores` con `tipo_entidad='tienda'` + taxonomía
-- propia de producto en `categorias_tienda` (M:N en `proveedor_categoria_tienda`).
--
-- Modalidad online D (decisión PO 2026-12-01):
--   `tienda_tipo` ∈ {'fisica', 'virtual', 'ambas'}.
--   Para 'virtual'/'ambas' → `tienda_zona_despacho text[]` con comunas que
--   cubre el despacho.
--   `tienda_sitio_web` sirve como CTA external (al click dispara GA4 event
--   `tienda_cta_external_click` server-side por el endpoint que registra).
--
-- Trazabilidad:
--   - Plan factibilidad: docs/planes/tiendas-directorio-opcion-a-20261127.md
--   - Dispatch GO modalidad D: mensaje PO 2026-12-01.
--
-- Blast radius: cero sobre data existente de proveedores de servicio
-- (todos los NEW columns son nullable). `categorias_tienda` y
-- `proveedor_categoria_tienda` son tablas nuevas.
-- ----------------------------------------------------------------------------

-- 1. Ampliar `proveedores` con columns específicas de tienda.
ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS tienda_direccion text,
    ADD COLUMN IF NOT EXISTS tienda_horario jsonb,
    ADD COLUMN IF NOT EXISTS tienda_sitio_web text,
    ADD COLUMN IF NOT EXISTS tienda_tipo text,
    ADD COLUMN IF NOT EXISTS tienda_zona_despacho text[],
    ADD COLUMN IF NOT EXISTS tienda_lat numeric(10, 7),
    ADD COLUMN IF NOT EXISTS tienda_lng numeric(10, 7);

-- Check: tienda_tipo whitelist ∈ {'fisica','virtual','ambas'}. Permitimos
-- NULL para proveedores de servicio (no es tienda).
ALTER TABLE public.proveedores
    DROP CONSTRAINT IF EXISTS proveedores_tienda_tipo_check;
ALTER TABLE public.proveedores
    ADD CONSTRAINT proveedores_tienda_tipo_check
    CHECK (tienda_tipo IS NULL OR tienda_tipo IN ('fisica', 'virtual', 'ambas'));

COMMENT ON COLUMN public.proveedores.tienda_direccion IS
    'Dirección visible en ficha pública. Solo tienda_tipo=fisica|ambas.';
COMMENT ON COLUMN public.proveedores.tienda_horario IS
    'JSONB con horario por día: {"lun_vie":"09-19","sab":"10-14","dom":"cerrado"}. Solo tienda_tipo=fisica|ambas.';
COMMENT ON COLUMN public.proveedores.tienda_sitio_web IS
    'URL externa (sitio web, Instagram, WhatsApp). CTA primario para virtual/ambas.';
COMMENT ON COLUMN public.proveedores.tienda_tipo IS
    'fisica | virtual | ambas — decide render de ficha + GA4 event sources.';
COMMENT ON COLUMN public.proveedores.tienda_zona_despacho IS
    'Array de comunas que cubre el despacho. Solo tienda_tipo=virtual|ambas.';
COMMENT ON COLUMN public.proveedores.tienda_lat IS
    'Latitud para Leaflet pin en ficha. Solo tienda_tipo=fisica|ambas.';
COMMENT ON COLUMN public.proveedores.tienda_lng IS
    'Longitud para Leaflet pin en ficha. Solo tienda_tipo=fisica|ambas.';

-- 2. Nueva tabla `categorias_tienda` (taxonomía de producto propia).
CREATE TABLE IF NOT EXISTS public.categorias_tienda (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    nombre text NOT NULL,
    activa boolean NOT NULL DEFAULT true,
    orden integer NOT NULL DEFAULT 100,
    created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.categorias_tienda IS
    'Taxonomía de categorías de PRODUCTO (alimento, accesorios, higiene, etc.) — distinta a `categorias_servicio` que es taxonomía de servicios de persona. M:N con proveedores via `proveedor_categoria_tienda`.';

INSERT INTO public.categorias_tienda (slug, nombre, orden) VALUES
    ('alimento', 'Alimento y nutrición', 10),
    ('accesorios', 'Accesorios', 20),
    ('higiene', 'Higiene y cuidado', 30),
    ('juguetes', 'Juguetes', 40),
    ('general', 'General (varios productos)', 100)
ON CONFLICT (slug) DO NOTHING;

-- 3. Tabla puente M:N `proveedor_categoria_tienda`.
CREATE TABLE IF NOT EXISTS public.proveedor_categoria_tienda (
    proveedor_id uuid NOT NULL REFERENCES public.proveedores(id) ON DELETE CASCADE,
    categoria_tienda_id uuid NOT NULL REFERENCES public.categorias_tienda(id),
    PRIMARY KEY (proveedor_id, categoria_tienda_id)
);

COMMENT ON TABLE public.proveedor_categoria_tienda IS
    'M:N entre proveedores (tipo_entidad=tienda) y categorias_tienda. Una tienda puede cubrir varias categorías de producto.';

-- 4. RLS.
ALTER TABLE public.categorias_tienda ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proveedor_categoria_tienda ENABLE ROW LEVEL SECURITY;

-- categorias_tienda: SELECT público (igual que categorias_servicio).
DROP POLICY IF EXISTS "categorias_tienda_public_select" ON public.categorias_tienda;
CREATE POLICY "categorias_tienda_public_select"
    ON public.categorias_tienda
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- proveedor_categoria_tienda: SELECT público (para render de cards/ficha).
DROP POLICY IF EXISTS "pct_public_select" ON public.proveedor_categoria_tienda;
CREATE POLICY "pct_public_select"
    ON public.proveedor_categoria_tienda
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- proveedor_categoria_tienda: INSERT/UPDATE/DELETE solo del owner o admin.
DROP POLICY IF EXISTS "pct_owner_write" ON public.proveedor_categoria_tienda;
CREATE POLICY "pct_owner_write"
    ON public.proveedor_categoria_tienda
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.proveedores p
            WHERE p.id = proveedor_categoria_tienda.proveedor_id
              AND (p.auth_user_id = auth.uid() OR public.is_admin())
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.proveedores p
            WHERE p.id = proveedor_categoria_tienda.proveedor_id
              AND (p.auth_user_id = auth.uid() OR public.is_admin())
        )
    );

-- 5. Index para query por tipo_entidad (filtrar tiendas rápido).
CREATE INDEX IF NOT EXISTS idx_proveedores_tipo_entidad_estado
    ON public.proveedores (tipo_entidad, estado)
    WHERE tipo_entidad = 'tienda';

-- 6. Index para filtro de zona_despacho (GIN sobre array).
CREATE INDEX IF NOT EXISTS idx_proveedores_tienda_zona_despacho_gin
    ON public.proveedores USING GIN (tienda_zona_despacho);

-- 7. GRANT EXECUTE innecesarios (no se crean RPCs nuevas en esta migración).
--    Si se agrega RPC `buscar_tiendas` en PR 4 (tiendas-explorar), aterriza
--    con GRANT EXECUTE TO anon, authenticated (regla P6.2 CLAUDE.md).

-- =============================================================================
-- VERIFICACIONES POST-APPLY (ejecutar después del apply para P5 evidence):
-- =============================================================================
--   -- Count columns nuevas en proveedores:
--   SELECT column_name, data_type, is_nullable
--     FROM information_schema.columns
--    WHERE table_schema='public' AND table_name='proveedores'
--      AND column_name LIKE 'tienda_%'
--    ORDER BY column_name;
--   -- Esperado: 7 filas (direccion, horario, lat, lng, sitio_web, tipo, zona_despacho).
--
--   -- Count seed categorias_tienda:
--   SELECT slug, nombre, orden FROM public.categorias_tienda ORDER BY orden;
--   -- Esperado: 5 filas (alimento, accesorios, higiene, juguetes, general).
--
--   -- Verificar RLS enabled + policies:
--   SELECT tablename, policyname, cmd FROM pg_policies
--    WHERE schemaname='public'
--      AND tablename IN ('categorias_tienda', 'proveedor_categoria_tienda')
--    ORDER BY tablename, policyname;
--   -- Esperado: 3 policies (categorias_tienda_public_select + pct_public_select + pct_owner_write).
--
--   -- Verificar indexes:
--   SELECT indexname FROM pg_indexes
--    WHERE schemaname='public'
--      AND indexname IN ('idx_proveedores_tipo_entidad_estado', 'idx_proveedores_tienda_zona_despacho_gin');
--   -- Esperado: 2 filas.

-- =============================================================================
-- ROLLBACK (si algo sale mal):
-- =============================================================================
--   DROP TABLE IF EXISTS public.proveedor_categoria_tienda;
--   DROP TABLE IF EXISTS public.categorias_tienda;
--   DROP INDEX IF EXISTS public.idx_proveedores_tipo_entidad_estado;
--   DROP INDEX IF EXISTS public.idx_proveedores_tienda_zona_despacho_gin;
--   ALTER TABLE public.proveedores
--     DROP COLUMN IF EXISTS tienda_direccion,
--     DROP COLUMN IF EXISTS tienda_horario,
--     DROP COLUMN IF EXISTS tienda_sitio_web,
--     DROP COLUMN IF EXISTS tienda_tipo,
--     DROP COLUMN IF EXISTS tienda_zona_despacho,
--     DROP COLUMN IF EXISTS tienda_lat,
--     DROP COLUMN IF EXISTS tienda_lng,
--     DROP CONSTRAINT IF EXISTS proveedores_tienda_tipo_check;
