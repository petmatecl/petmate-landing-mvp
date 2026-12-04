-- Rollback 2026-12-04 — restaura la definición ORIGINAL de prod de la vista
-- `public.proveedores_publicos` capturada vía `pg_get_viewdef()` el
-- 2026-12-04 antes del fix PII (sprint fix-pii-rpc, PR #290).
--
-- Cuándo usarlo: si tras el fix algún consumer rompe en prod por un
-- comportamiento inesperado de la columna `apellido_p` reducida a inicial
-- (ningún consumer auditado lo necesita en completo, pero esta es la
-- red de seguridad). Si se ejecuta, la fuga PII vuelve a estar activa —
-- notificar al PO en el mismo turno.
--
-- Preserva reloptions explícito (regla P6.3b).

CREATE OR REPLACE VIEW public.proveedores_publicos
WITH (security_invoker = false) AS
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
        CASE
            WHEN mostrar_telefono THEN telefono
            ELSE NULL::text
        END AS telefono,
        CASE
            WHEN mostrar_whatsapp THEN whatsapp
            ELSE NULL::text
        END AS whatsapp,
        CASE
            WHEN mostrar_email THEN email_publico
            ELSE NULL::text
        END AS email_publico,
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
    tienda_lng
   FROM proveedores
  WHERE estado = 'aprobado'::text;
