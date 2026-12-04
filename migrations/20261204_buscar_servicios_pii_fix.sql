-- Migration 2026-12-04 — Cierra fuga PII en public.buscar_servicios.
-- Sprint: fix-pii-rpc (PR #290).
--
-- CONTEXTO
-- Antes de este fix la RPC devolvía `proveedor_nombre` resolviendo con
-- `COALESCE(p.nombre_publico, p.nombre || ' ' || p.apellido_p)`. Cuando un
-- proveedor NO tenía `nombre_publico` definido (22 en prod verificado
-- 2026-12-04, repartidos a lo largo de la vida del producto), la REST
-- response de la RPC entregaba el apellido legal completo a cualquier
-- caller anónimo del endpoint `/rest/v1/rpc/buscar_servicios`. Vulnerable
-- aunque la UI web renderice solo displayName("Nombre I.") — la fuga está
-- en el response de red, inspeccionable por cualquiera con DevTools.
--
-- Segunda fuga menor cerrada en el mismo bloque: el WHERE del search por
-- texto incluía `p.apellido_p ILIKE '%' || p_texto || '%'` — un atacante
-- que supiera el apellido legal de un proveedor podía encontrarlo buscando
-- por ese apellido aunque no fuera parte de ningún título/descripción/
-- nombre_publico. Removido.
--
-- CAMBIOS vs definición original de producción
-- 1) proveedor_nombre nunca incluye el apellido completo — `Nombre I.`
--    inline con la misma semántica de `lib/displayName.ts` (un apellido
--    reducido a inicial + punto). Fallback: 'Proveedor' si todo es null.
-- 2) El WHERE elimina `p.apellido_p ILIKE` — el search por texto ya no
--    matchea por apellido legal; sí sigue por título, descripción, nombre
--    de pila y nombre_publico.
-- 3) Agregado `SET search_path TO 'public'` — hardening de SECURITY DEFINER.
--
-- QUÉ CONSERVA
-- Firma IDÉNTICA (12 parámetros, 32 columnas de retorno) — CREATE OR
-- REPLACE preserva los permisos existentes: `{postgres,anon,authenticated=
-- X/postgres}` en producción. Sin GRANT post-DDL necesario.
--
-- VERIFICADO EN STAGING (2026-12-04)
-- - Smoke antes/después: proveedor_nombre pasó de "Rosamel Fierro" a "Rosamel F." para un proveedor sin nombre_publico (318c3b88).
-- - Proveedor con nombre_publico definido: se mantiene sin cambios ("Daniela R.").
-- - Count sin filtros: 424 → 424 (md5 orden idéntico 08b114f0...98f6).
-- - Count filtro texto "perro": 8 → 8 (md5 idéntico e677867...afbd).
-- - Count filtro texto "Fierro" (apellido): 1 → 0 ← fix (d) OK.
-- - Count filtro por nombre pila "Rosamel": 1 ✓ sigue matcheando.
-- - Count filtro por título literal: 1 ✓ sigue matcheando.
-- - Row completo del proveedor sin nombre_publico no contiene "Fierro" en NINGUNA columna del response.
-- - Permisos post-apply: {postgres,anon,authenticated=X/postgres,service_role=X/postgres}
--   (service_role extra es pre-existente de staging — NO está en prod).
--
-- ROLLBACK
-- Ver `migrations/20261204_buscar_servicios_pii_fix_rollback.sql` — contiene
-- la definición original de prod capturada vía `pg_get_functiondef()` el
-- 2026-12-04 antes del cambio.

CREATE OR REPLACE FUNCTION public.buscar_servicios(p_categoria_slug text DEFAULT NULL::text, p_categorias text[] DEFAULT NULL::text[], p_comuna text DEFAULT NULL::text, p_limit integer DEFAULT 12, p_offset integer DEFAULT 0, p_mascota text DEFAULT 'any'::text, p_precio_min numeric DEFAULT NULL::numeric, p_precio_max numeric DEFAULT NULL::numeric, p_orden text DEFAULT 'relevancia'::text, p_texto text DEFAULT NULL::text, p_inclusiones text[] DEFAULT NULL::text[], p_modalidad text[] DEFAULT NULL::text[])
 RETURNS TABLE(servicio_id uuid, titulo text, descripcion text, precio_desde integer, precio_hasta integer, unidad_precio text, fotos text[], categoria_nombre text, categoria_slug text, categoria_icono text, proveedor_id uuid, proveedor_nombre text, proveedor_foto text, proveedor_comuna text, destacado boolean, rating_promedio numeric, total_evaluaciones bigint, acepta_perros boolean, acepta_gatos boolean, acepta_otras boolean, proveedor_updated_at timestamp with time zone, comunas_cobertura text[], detalles jsonb, total_count bigint, proveedor_verificado boolean, proveedor_primera_ayuda boolean, proveedor_perfil_completo boolean, proveedor_es_ejemplo boolean, visitas_total integer, visitas_mes integer, favoritos_total integer, tiene_agenda_activa boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    WITH base AS (
        SELECT
            s.id              AS servicio_id,
            s.titulo,
            s.descripcion,
            s.precio_desde::integer,
            s.precio_hasta::integer,
            s.unidad_precio,
            s.fotos,
            c.nombre          AS categoria_nombre,
            c.slug            AS categoria_slug,
            c.icono           AS categoria_icono,
            p.id              AS proveedor_id,
            COALESCE(
                NULLIF(btrim(p.nombre_publico), ''),
                NULLIF(btrim(
                    COALESCE(btrim(p.nombre), '') ||
                    CASE WHEN NULLIF(btrim(p.apellido_p), '') IS NOT NULL
                         THEN ' ' || upper(left(btrim(p.apellido_p), 1)) || '.'
                         ELSE '' END
                ), ''),
                'Proveedor'
            ) AS proveedor_nombre,
            p.foto_perfil     AS proveedor_foto,
            p.comuna          AS proveedor_comuna,
            s.destacado,
            COALESCE(AVG(e.rating), 0)::numeric AS rating_promedio,
            COUNT(e.id)                          AS total_evaluaciones,
            s.acepta_perros,
            s.acepta_gatos,
            s.acepta_otras,
            p.updated_at      AS proveedor_updated_at,
            s.comunas_cobertura,
            s.detalles,
            COALESCE(p.rut_verificado, false)  AS proveedor_verificado,
            COALESCE(p.primera_ayuda, false)   AS proveedor_primera_ayuda,
            COALESCE(p.perfil_completo, false) AS proveedor_perfil_completo,
            COALESCE(p.es_ejemplo, false)      AS proveedor_es_ejemplo,
            s.visitas_total,
            s.visitas_mes,
            s.favoritos_total,
            (
                s.agendamiento_habilitado = true
                AND (
                    s.duracion_slot_min IS NOT NULL
                    OR s.capacidad_estadia IS NOT NULL
                )
            ) AS tiene_agenda_activa
        FROM servicios_publicados s
        JOIN categorias_servicio c ON c.id = s.categoria_id
        JOIN proveedores p         ON p.id = s.proveedor_id
        LEFT JOIN evaluaciones e   ON e.servicio_id = s.id AND e.estado = 'aprobado'
        WHERE
            s.activo = true
            AND p.estado = 'aprobado'
            AND (
                p_categorias IS NOT NULL AND c.slug = ANY(p_categorias)
                OR p_categorias IS NULL AND (p_categoria_slug IS NULL OR c.slug = p_categoria_slug)
            )
            AND (
                p_comuna IS NULL OR p_comuna = ''
                OR lower(p.comuna) = lower(p_comuna)
                OR lower(p_comuna) = ANY(SELECT lower(x) FROM unnest(s.comunas_cobertura) AS x)
            )
            AND (p_mascota IS NULL OR p_mascota = 'any'
                OR (p_mascota = 'perro' AND s.acepta_perros = true)
                OR (p_mascota = 'gato'  AND s.acepta_gatos  = true)
                OR (p_mascota = 'otro'  AND s.acepta_otras  = true)
            )
            AND (p_precio_min IS NULL OR s.precio_desde >= p_precio_min)
            AND (p_precio_max IS NULL OR s.precio_hasta <= p_precio_max)
            AND (
                p_inclusiones IS NULL
                OR cardinality(p_inclusiones) = 0
                OR (s.detalles -> 'inclusiones') ?& p_inclusiones
            )
            AND (
                p_modalidad IS NULL
                OR cardinality(p_modalidad) = 0
                OR (s.detalles -> 'modalidad') ?| p_modalidad
            )
            AND (
                p_texto IS NULL
                OR s.titulo ILIKE '%' || p_texto || '%'
                OR s.descripcion ILIKE '%' || p_texto || '%'
                OR p.nombre ILIKE '%' || p_texto || '%'
                OR p.nombre_publico ILIKE '%' || p_texto || '%'
            )
        GROUP BY s.id, c.id, p.id
    )
    SELECT
        b.servicio_id, b.titulo, b.descripcion, b.precio_desde, b.precio_hasta,
        b.unidad_precio, b.fotos, b.categoria_nombre, b.categoria_slug, b.categoria_icono,
        b.proveedor_id, b.proveedor_nombre, b.proveedor_foto, b.proveedor_comuna,
        b.destacado, b.rating_promedio, b.total_evaluaciones,
        b.acepta_perros, b.acepta_gatos, b.acepta_otras,
        b.proveedor_updated_at, b.comunas_cobertura, b.detalles,
        COUNT(*) OVER()::bigint AS total_count,
        b.proveedor_verificado, b.proveedor_primera_ayuda,
        b.proveedor_perfil_completo, b.proveedor_es_ejemplo,
        b.visitas_total, b.visitas_mes, b.favoritos_total,
        b.tiene_agenda_activa
    FROM base b
    ORDER BY
        CASE WHEN p_orden = 'rating'      THEN b.rating_promedio END DESC NULLS LAST,
        CASE WHEN p_orden = 'precio_asc'  THEN b.precio_desde::numeric END ASC  NULLS LAST,
        CASE WHEN p_orden = 'precio_desc' THEN b.precio_desde::numeric END DESC NULLS LAST,
        b.destacado DESC,
        b.rating_promedio DESC,
        b.total_evaluaciones DESC
    LIMIT  p_limit
    OFFSET p_offset;
END;
$function$;
