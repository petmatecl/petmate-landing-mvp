# Pendiente del PO · COMUNA-ONLINE-FLAG — migration prod + SQL casos

**PR**: [#341 comuna-online](https://github.com/petmatecl/petmate-landing-mvp/pull/341) (publicado tras rebase final)
**Fecha**: 2026-12-10

## 1. Migration prod (ejecutá en Supabase Studio prod, un bloque por vez)

### Bloque A — columna + comentario
```sql
ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS atiende_online BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.proveedores.atiende_online IS
    'Si true, el proveedor ofrece servicio online o viaja a cualquier comuna. '
    'Renderiza etiqueta visible en perfil + ficha. '
    'NO afecta la búsqueda por comuna.';
```

### Bloque B — vista proveedores_publicos con columna nueva
Base: `migrations/20261204_proveedores_publicos_pii_fix.sql` (aplicado en prod 2026-12-04 ~20:18 UTC, verificado reloptions=`security_invoker=false`, 53 columnas). **Única adición**: `atiende_online` al final del SELECT. Preserva `WITH (security_invoker = false)` explícito per regla P6.3b.

```sql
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
```

### Bloque C — verificación
```sql
SELECT
  (SELECT COUNT(*) FROM public.proveedores_publicos) AS visibles_en_vista,
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'proveedores_publicos') AS columnas,
  (SELECT COALESCE(reloptions::text, 'sin opciones') FROM pg_class
    WHERE oid = 'public.proveedores_publicos'::regclass) AS opciones;
```
**Esperado**: `visibles > 0`, `columnas = 54` (una más que las 53 previas), `opciones = {security_invoker=false}`.

## 2. SQL de los 3 casos (una consulta por bloque)

PO pidió 3 queries para verificar cuántos servicios/proveedores caen en cada ventana post-flag. Cero cambio en la búsqueda; estas queries son solo para medir el universo afectado.

### Bloque 1 — "Santiago y online"
Servicios activos de proveedores aprobados cuya comuna es **Santiago** O tienen `atiende_online = true`.

```sql
SELECT count(*) AS total
  FROM public.servicios_publicados s
  JOIN public.proveedores p ON p.id = s.proveedor_id
 WHERE s.activo = true
   AND p.estado = 'aprobado'
   AND (p.comuna = 'Santiago' OR p.atiende_online = true);
```

### Bloque 2 — "La Florida"
Servicios activos de proveedores aprobados en comuna **La Florida**.

```sql
SELECT count(*) AS total
  FROM public.servicios_publicados s
  JOIN public.proveedores p ON p.id = s.proveedor_id
 WHERE s.activo = true
   AND p.estado = 'aprobado'
   AND p.comuna = 'La Florida';
```

### Bloque 3 — "Puente Alto"
Servicios activos de proveedores aprobados en comuna **Puente Alto**.

```sql
SELECT count(*) AS total
  FROM public.servicios_publicados s
  JOIN public.proveedores p ON p.id = s.proveedor_id
 WHERE s.activo = true
   AND p.estado = 'aprobado'
   AND p.comuna = 'Puente Alto';
```

## 3. Capturas 390 (post-migration staging)

Pendientes — se tomarán tras aplicar los Bloques A+B en staging. Playwright MCP + cuenta demo. Van en:
- `docs/pendiente-po/comuna-online-perfil-390.png` (perfil público).
- `docs/pendiente-po/comuna-online-ficha-390.png` (ficha servicio).

## 4. Scope no cambia búsqueda

**Confirmado**: la RPC `buscar_servicios` sigue filtrando por `p.comuna = p_comuna` sin OR sobre `atiende_online`. Cero cambio en el catálogo filtrado por comuna.

## 5. Orden de ejecución sugerido

1. Aplicar Bloques A + B en **staging** (SQL Editor Studio).
2. Verificar con Bloque C.
3. Auditor toma capturas staging 390 (perfil + ficha), aterriza en `docs/pendiente-po/`.
4. Merge #341 a main → deploy prod.
5. Aplicar Bloques A + B en **prod** (SQL Editor Studio).
6. Verificar Bloque C en prod.
7. Ejecutar Bloques 1-3 para medir universo de los 3 casos.
