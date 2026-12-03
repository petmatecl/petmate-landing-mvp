-- Sprint TIENDAS opción A — seed idempotente de 3 tiendas ejemplo.
-- Pedido PO 2026-12-03 para que el preview Vercel tenga data visible.
--
-- Aplicar en STAGING o previews. En PROD no se aplica (las 3 filas
-- tienen `es_ejemplo = true` y staging ya las separa en la UI del admin).
--
-- Idempotente — `ON CONFLICT (id) DO UPDATE` permite re-ejecutar sin
-- duplicar; cualquier edición manual posterior a estos 3 UUIDs se
-- SOBREESCRIBE al volver a correr el script.
--
-- IDs reservados:
--   11111111-1111-1111-1111-111111110001 — PawShop Providencia (física)
--   11111111-1111-1111-1111-111111110002 — Mascoteros.cl (virtual)
--   11111111-1111-1111-1111-111111110003 — Garras & Patitas (ambas)
--
-- Cleanup: `DELETE FROM public.proveedores WHERE id IN (los 3 UUIDs);`

BEGIN;
SET LOCAL role = 'service_role';

INSERT INTO public.proveedores (
    id, auth_user_id, nombre, apellido_p, nombre_publico, bio, comuna,
    tipo_entidad, tipo_perfil, estado, es_ejemplo, verificacion_estado,
    tienda_tipo, tienda_direccion, tienda_horario, tienda_sitio_web,
    tienda_zona_despacho
) VALUES
    (
        '11111111-1111-1111-1111-111111110001'::uuid,
        NULL,
        'Tienda Ejemplo',
        'Física',
        'PawShop Providencia',
        'Tienda física de productos para mascotas en Providencia. Alimento premium, accesorios, juguetes y servicios de peluquería.',
        'Providencia',
        'empresa',
        'tienda',
        'aprobado',
        true,
        'sin_enviar',
        'fisica',
        'Av. Providencia 1234, local 5, Providencia',
        '{"lun_vie":"09:00-20:00","sab":"10:00-18:00","dom":"cerrado"}'::jsonb,
        NULL,
        NULL
    ),
    (
        '11111111-1111-1111-1111-111111110002'::uuid,
        NULL,
        'Tienda Ejemplo',
        'Online',
        'Mascoteros.cl',
        'Tienda 100% online con despacho a domicilio en todo Santiago. Especialistas en alimento para dietas especiales.',
        'Santiago',
        'empresa',
        'tienda',
        'aprobado',
        true,
        'sin_enviar',
        'virtual',
        NULL,
        NULL,
        'https://mascoteros.cl',
        ARRAY['Santiago','Providencia','Las Condes','Vitacura','Ñuñoa','La Reina','Macul','Peñalolén','San Miguel','La Florida']::text[]
    ),
    (
        '11111111-1111-1111-1111-111111110003'::uuid,
        NULL,
        'Tienda Ejemplo',
        'Mixta',
        'Garras & Patitas',
        'Negocio mixto: tienda física en Ñuñoa + servicios de peluquería canina y hospedaje. Atendemos presencial y online.',
        'Ñuñoa',
        'empresa',
        'ambos',
        'aprobado',
        true,
        'sin_enviar',
        'ambas',
        'Irarrázaval 2345, Ñuñoa',
        '{"lun_vie":"10:00-19:00","sab":"10:00-14:00","dom":"cerrado"}'::jsonb,
        'https://garrasypatitas.cl',
        ARRAY['Ñuñoa','Macul','Peñalolén','La Reina']::text[]
    )
ON CONFLICT (id) DO UPDATE SET
    nombre_publico = EXCLUDED.nombre_publico,
    bio = EXCLUDED.bio,
    comuna = EXCLUDED.comuna,
    tipo_entidad = EXCLUDED.tipo_entidad,
    tipo_perfil = EXCLUDED.tipo_perfil,
    estado = EXCLUDED.estado,
    es_ejemplo = EXCLUDED.es_ejemplo,
    tienda_tipo = EXCLUDED.tienda_tipo,
    tienda_direccion = EXCLUDED.tienda_direccion,
    tienda_horario = EXCLUDED.tienda_horario,
    tienda_sitio_web = EXCLUDED.tienda_sitio_web,
    tienda_zona_despacho = EXCLUDED.tienda_zona_despacho;

COMMIT;
