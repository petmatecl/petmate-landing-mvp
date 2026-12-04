-- Migration 2026-12-04 — Cierra fuga PII en vista public.proveedores_publicos.
-- Sprint: fix-pii-rpc (PR #290), 2° vector cerrado en el mismo PR.
--
-- CONTEXTO
-- Vista con permisos SELECT para `anon` y `authenticated` (verificado vía
-- `pg_class.relacl` = `{postgres,anon,authenticated,service_role=
-- arwdDxtm/postgres}`) exponía la columna `apellido_p` **crudo** desde
-- `proveedores`, sin COALESCE con `nombre_publico` ni reducción a inicial.
-- Impacto: cualquier visitante no autenticado podía ejecutar
-- `GET /rest/v1/proveedores_publicos?select=id,nombre,apellido_p` y
-- obtener el nombre + apellido legal de todos los proveedores aprobados
-- (34 de 35 en staging al momento del fix tenían apellido no vacío; en
-- prod el PO anticipa ~30 de 30). A diferencia de la fuga de
-- `buscar_servicios` (que filtraba solo los 22 sin nombre_publico), esta
-- vista filtraba el apellido de TODOS los proveedores aprobados, incluso
-- los que habían configurado un alias público.
--
-- CAMBIO
-- Enfoque mínimo cambio (decisión PO 2026-12-04): CREATE OR REPLACE VIEW
-- preservando firma, nombres, orden y tipos de las 53 columnas. La única
-- transformación: la columna `apellido_p` devuelve `upper(left(btrim,1)) || '.'`
-- (ej. "Fierro" → "F.") o `NULL` si el campo original era null/vacío.
-- Semántica equivalente a `displayName(nombre, apellido_p)` que ya
-- consumen todos los callers del código — `${nombre} ${apellido_p[0]}.`
-- produce `"Nombre F."` con apellido crudo y `"Nombre F."` con `apellido_p="F."`
-- (displayName hace `apellido_p[0].toUpperCase() + "."` → "F" + "." =
-- "F."). NO produce "Nombre F.." porque displayName hace `[0]`, no todo el
-- string. Verificado en `lib/displayName.ts` y
-- `pages/api/notifications/new-message.ts:formatearNombreInicial`.
--
-- RELOPTIONS
-- `WITH (security_invoker = false)` explícito preservado (regla P6.3b del
-- proyecto: reemplazo de vista en prod debe preservar reloptions con WITH
-- explícito). Prod tenía `['security_invoker=false']`; staging tenía NULL
-- (default equivalente). El bloque unifica ambos en explícito.
--
-- ACL
-- `CREATE OR REPLACE VIEW` preserva permisos. Post-apply: mismos grants
-- (`arwdDxtm` para anon/authenticated/service_role) — a nivel del select
-- la vista sigue siendo pública (eso es intencional, la vista es la
-- superficie pública del directorio de proveedores aprobados), lo que
-- cerramos es la COLUMNA apellido_p devolviendo solo inicial.
--
-- COMPAT CONSUMERS
-- Auditados antes del apply (2026-12-04): todos los consumers de la vista
-- en el código leen `apellido_p` **exclusivamente a través de**
-- `lib/displayName.ts` o `formatearNombreInicial` en
-- `pages/api/notifications/new-message.ts`. Ambos helpers toman solo el
-- primer carácter + ".", así que `apellido_p="F."` produce `"F."`
-- consistente. Panel del dueño (`pages/proveedor/index.tsx:1865`) y admin
-- (`components/Admin/ProveedorApprovalList.tsx:322`,
-- `ProveedorDetailDrawer.tsx:156`) leen de la **tabla** `proveedores`
-- directamente (no de la vista) con RLS gate — conservan acceso al
-- apellido legal completo.
--
-- VERIFICADO EN STAGING (2026-12-04)
-- - visibles_en_vista: 35 → 35 (sin cambio).
-- - apellidos_completos (length > 2): 34 → 0.
-- - columnas: 53 → 53 (sin alta/baja de campos).
-- - opciones: null (default) → {security_invoker=false} (explícito).
-- - displayName({nombre:'Rosamel', apellido_p:'F.'}) devuelve "Rosamel F." ✓
-- - displayName({nombre:'Rosamel', apellido_p:'Fierro'}) devolvía "Rosamel F."
--   (comportamiento previo, mismo string resultante).
-- - formatearNombreInicial('Rosamel', 'F.') devuelve "Rosamel F." ✓
--
-- ROLLBACK
-- `migrations/20261204_proveedores_publicos_pii_fix_rollback.sql` restaura
-- la definición original de prod capturada vía `pg_get_viewdef()` el
-- 2026-12-04 antes del cambio.

-- Bloque exacto aplicado en producción por el PO el 2026-12-04 ~20:18 UTC.
-- Verificado via supabase-prod-ro: visibles=30, apellidos_completos=0,
-- columnas=53, opciones={security_invoker=false}.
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
    tienda_lng
FROM public.proveedores
WHERE estado = 'aprobado'::text;

COMMIT;

SELECT
  (SELECT COUNT(*) FROM public.proveedores_publicos) AS visibles_en_vista,
  (SELECT COUNT(*) FROM public.proveedores_publicos
    WHERE length(apellido_p) > 2) AS apellidos_completos,
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'proveedores_publicos') AS columnas,
  (SELECT COALESCE(reloptions::text, 'sin opciones') FROM pg_class
    WHERE oid = 'public.proveedores_publicos'::regclass) AS opciones;
