-- Sprint ORIGEN-DE-REGISTROS (2026-12-08 PR #...).
-- Aplicado a staging 2026-12-08 vía MCP apply_migration.
-- Pendiente aplicar a prod (PO ejecuta este bloque en SQL Editor).
--
-- Columnas de atribución de campaña al signup. First-touch session
-- (sessionStorage → signup endpoint → BD). Cero PII en columnas.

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

COMMENT ON COLUMN public.proveedores.utm_source IS 'Atribución campaña — origen tráfico (meta/google/newsletter). Capturado al signup desde sessionStorage. First-touch session. Cero PII.';
COMMENT ON COLUMN public.proveedores.utm_medium IS 'Atribución campaña — tipo canal (cpc/social_organic/email).';
COMMENT ON COLUMN public.proveedores.utm_campaign IS 'Atribución campaña — nombre de la campaña (lanzamiento_dic26, etc).';
COMMENT ON COLUMN public.proveedores.utm_content IS 'Atribución campaña — variante del anuncio (ad_v1, etc).';
COMMENT ON COLUMN public.proveedores.src_interno IS 'Atribución — origen interno (home_hero_b, invitacion_dm_aldo, etc).';

COMMENT ON COLUMN public.usuarios_buscadores.utm_source IS 'Atribución campaña — origen tráfico. First-touch session.';
COMMENT ON COLUMN public.usuarios_buscadores.utm_medium IS 'Atribución campaña — tipo canal.';
COMMENT ON COLUMN public.usuarios_buscadores.utm_campaign IS 'Atribución campaña — nombre de la campaña.';
COMMENT ON COLUMN public.usuarios_buscadores.utm_content IS 'Atribución campaña — variante del anuncio.';
COMMENT ON COLUMN public.usuarios_buscadores.src_interno IS 'Atribución — origen interno.';

COMMIT;

-- Verificación final (un solo SELECT: debe retornar 10 filas = 5 columnas por tabla).
SELECT table_name, column_name, is_nullable, data_type
FROM information_schema.columns
WHERE table_schema='public'
    AND table_name IN ('proveedores','usuarios_buscadores')
    AND column_name IN ('utm_source','utm_medium','utm_campaign','utm_content','src_interno')
ORDER BY table_name, column_name;
