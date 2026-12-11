-- Sprint comuna-online (2026-12-10) — flag booleano "atiende online o en todo
-- Chile" en proveedores. Visible como etiqueta en perfil y ficha. Cero impacto
-- en la búsqueda por comuna (decisión PO: no cambia catálogo filtrado).
--
-- Default FALSE: todos los proveedores existentes arrancan sin el flag.
-- Cada proveedor activa la casilla manualmente desde su panel o signup.
--
-- IMPORTANTE: también recrea la vista `proveedores_publicos` para incluir
-- la nueva columna. La vista es consumida por páginas públicas (/proveedor/[id],
-- /servicio/[id]) vía gSSP. Sin incluir en la vista, el UI etiqueta nunca
-- renderizaría.
--
-- Rollback:
--   BEGIN;
--     CREATE OR REPLACE VIEW public.proveedores_publicos
--     WITH (security_invoker = false) AS SELECT ... (definición previa);
--     ALTER TABLE public.proveedores DROP COLUMN atiende_online;
--   COMMIT;

-- ─────────────────────────────────────────────────────────────────────
-- Paso 1 — columna en proveedores
-- ─────────────────────────────────────────────────────────────────────
ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS atiende_online BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.proveedores.atiende_online IS
    'Si true, el proveedor ofrece servicio online o viaja a cualquier comuna. '
    'Renderiza etiqueta visible en perfil + ficha. '
    'NO afecta la búsqueda por comuna (filtros siguen devolviendo solo matches directos).';

-- ─────────────────────────────────────────────────────────────────────
-- Paso 2 — recrear vista proveedores_publicos incluyendo atiende_online
-- Base: definición de `migrations/20261204_proveedores_publicos_pii_fix.sql`
-- aplicada en prod 2026-12-04 ~20:18 UTC. Única adición: campo
-- `atiende_online` al final del SELECT (sin romper orden existente).
-- Preserva WITH (security_invoker = false) explícito per regla P6.3b.
-- ─────────────────────────────────────────────────────────────────────
BEGIN;

CREATE OR REPLACE VIEW public.proveedores_publicos
WITH (security_invoker = false) AS
SELECT id,
    auth_user_id,
    nombre,
    CASE
        WHEN NULLIF(btrim(apellido_p), '') IS NOT NULL
        THEN upper(left(btrim(apellido_p), 1)) || '.'
        ELSE NULL::text
    END AS apellido_p,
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
    tipo_perfil,
    tienda_direccion,
    tienda_horario,
    tienda_sitio_web,
    tienda_tipo,
    tienda_zona_despacho,
    tienda_lat,
    tienda_lng,
    atiende_online
FROM public.proveedores
WHERE estado = 'aprobado'::text;

COMMIT;

-- ─────────────────────────────────────────────────────────────────────
-- Verificación post-apply (debe retornar visibles_en_vista > 0 y
-- columnas = 54 — una más que las 53 previas).
-- ─────────────────────────────────────────────────────────────────────
SELECT
  (SELECT COUNT(*) FROM public.proveedores_publicos) AS visibles_en_vista,
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'proveedores_publicos') AS columnas,
  (SELECT COALESCE(reloptions::text, 'sin opciones') FROM pg_class
    WHERE oid = 'public.proveedores_publicos'::regclass) AS opciones;
