# Factibilidad — Tiendas Opción A (directorio)

**Fecha**: 2026-11-27.
**Scope**: documento de factibilidad. **Zero implementación hasta GO explícito del PO** con este doc.
**Trigger**: dispatch PO 2026-11-27 — tiendas como tipo de proveedor con ficha, dirección, horario y enlace externo, sin productos ni pagos.
**Precedente en backlog**: `EXPANSION-DIRECTORIO-NEGOCIOS` Fase 2 (tiendas físicas) + Fase 3 (tiendas virtuales) — [BACKLOG.md:1393](../../BACKLOG.md). Esta Opción A es la **versión mínima** de ambas fases: solo directorio, sin catálogo, sin pagos, sin reseñas de productos.

---

## 1. Resumen ejecutivo

**Factible como sprint medio (3-5 días)** con el modelo "proveedor extendido" (sin tabla nueva). La fricción principal es reusar el `proveedores` schema con un campo `tipo_entidad='tienda'` + hacer que los flows actuales traten a una tienda distinto a un "servicio de persona" en 5-6 superficies (signup, ficha pública, tarjeta /explorar, Home dropdown, formulario perfil).

**Trade-off vs tabla nueva** (`negocios` separada): la tabla extendida es más barata de aterrizar HOY pero acumula deuda si llegan Fase 2 productos + Fase 3 pagos. Para MVP directorio (Opción A) es la decisión correcta — la deuda se paga cuando el PO quiera catálogo.

---

## 2. Qué se reutiliza

Alto reuse:

- **Signup wizard** `pages/register.tsx` (steps 1-5). Reutilizable con ajuste de copy del step 3 ("Cuéntanos de ti" → "Cuéntanos de tu tienda") + skip del paso de "campos dinámicos por categoría" (las tiendas no tienen `camposPorCategoria`).
- **Supabase Auth** mismo flow email + password.
- **Tabla `proveedores`** — existe ya `tipo_entidad text` nullable (ver §4). Se agrega valor nuevo `'tienda'` al enum semántico (hoy acepta `natural`, `empresa`, `estudiante` etc.).
- **Buckets Storage** `avatars` (para logo de tienda) + `servicios-fotos` (para fotos de la tienda — storefront, interior).
- **Admin panel** `/admin/proveedores` + `ProveedorApprovalList` — tienda es una fila más con `estado`, auto-aprobación (badge-f1 2026-08-18 aplica).
- **Catálogo `/explorar`** RPC `buscar_servicios` — necesita extender con filtro `tipo_entidad='tienda'` para emitir tiendas como cards (o separar en pestaña).
- **Ficha pública `/proveedor/[id]`** — reusar con layout mode `tienda` (mapa, horario, enlace externo en vez de "Servicios que ofrece").
- **Trust badges** — `verificacion_estado` aplica igual (admin verifica la tienda con una foto del local o constancia).

Bajo reuse (no aplica a tienda):

- `servicios_publicados` — no se crea fila en esta tabla por tienda. La tienda ES la unidad ofrecida, no "oferta un servicio".
- `categorias_servicio` — las tiendas tendrían su propia taxonomía ("alimento", "accesorios", "higiene", etc.) distinta a las 9+1 categorías de servicios de persona.
- `camposPorCategoria.ts` — no aplica, las tiendas no tienen el bloque dinámico.
- `agendamientos`, F1/F2 — no aplica, las tiendas no reciben reservas. Flow de contacto es WhatsApp/Instagram/Web directo.
- `evaluaciones` del servicio — las tiendas pueden recibir reseñas pero de **experiencia general** (atención, variedad, precio percibido), no de un servicio tomado. **Decisión pendiente** (ver §5).

---

## 3. Qué falta construir

### 3.1 Schema BD

Dos migraciones pequeñas:

```sql
-- Migración 1 — agregar columna tipo_entidad='tienda' + campos específicos
ALTER TABLE public.proveedores
  ADD COLUMN IF NOT EXISTS tienda_direccion text,
  ADD COLUMN IF NOT EXISTS tienda_horario jsonb,        -- { "lun_vie": "09-19", "sab": "10-14", "dom": "cerrado" }
  ADD COLUMN IF NOT EXISTS tienda_sitio_web text,       -- URL del sitio web (si es tienda virtual o física con web)
  ADD COLUMN IF NOT EXISTS tienda_tipo text;            -- 'fisica' | 'virtual' | 'ambas'

-- Migración 2 — tabla categorias_tienda (taxonomía propia)
CREATE TABLE IF NOT EXISTS public.categorias_tienda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  nombre text NOT NULL,
  activa boolean DEFAULT true,
  orden integer DEFAULT 100,
  created_at timestamptz DEFAULT now()
);

INSERT INTO public.categorias_tienda (slug, nombre, orden) VALUES
  ('alimento', 'Alimento y nutrición', 10),
  ('accesorios', 'Accesorios', 20),
  ('higiene', 'Higiene y cuidado', 30),
  ('juguetes', 'Juguetes', 40),
  ('general', 'General (varios productos)', 100);

-- Migración 3 — tabla puente proveedor_categoria_tienda (M:N, una tienda puede
-- cubrir varias categorías de producto)
CREATE TABLE IF NOT EXISTS public.proveedor_categoria_tienda (
  proveedor_id uuid NOT NULL REFERENCES public.proveedores(id) ON DELETE CASCADE,
  categoria_tienda_id uuid NOT NULL REFERENCES public.categorias_tienda(id),
  PRIMARY KEY (proveedor_id, categoria_tienda_id)
);
```

### 3.2 Flows nuevos

- **Signup wizard "tienda"**: fork del wizard existente, selección "¿Eres una tienda?" en step 1 → rama alternativa que pide razón social + dirección + horario + categorías de producto + sitio web opcional. Skip del step "campos dinámicos" (no aplica a tiendas).
- **Ficha pública tienda** `/tienda/[id]` o `/proveedor/[id]?tipo=tienda`: layout específico — logo + nombre + descripción + mapa con pin + horario + categorías + enlace a sitio web / Instagram + botón "Contactar por WhatsApp" + galería del local.
- **Decisión**: ¿URL separada `/tienda/[id]` o misma `/proveedor/[id]` con layout condicional? Recomiendo **misma URL** con layout condicional — reusa el gSSP, sitemap, PWA caching + el `tipo_entidad='tienda'` dispara el render alternativo.
- **Cards /explorar**: componente `TiendaCard.tsx` nuevo (distinto a `ServiceCard.tsx` — no tiene "precio desde", muestra "Dirección + horario abreviado + categorías de producto").
- **Filtro /explorar**: tab o chip "Tiendas" al top. Fetch separado: `SELECT ... FROM proveedores WHERE tipo_entidad='tienda' AND estado='aprobado'`.
- **Home dropdown**: 2 modos. Opción 2a: "Servicios" (dropdown actual) + sección nueva "Tiendas". Opción 2b: mezclar en el mismo dropdown. Recomiendo **2a** (semánticamente distintos; tienda ≠ servicio).

### 3.3 Admin panel

- **Edit distinto**: `/admin/proveedores` mantiene el flow, pero al abrir un `tipo_entidad='tienda'`, el modal de edición muestra campos tienda (dirección, horario, categorías, sitio web) en vez de campos de servicio.
- **Métricas separadas**: dashboard admin que cuente "servicios activos" vs "tiendas activas" como métricas distintas. Deuda chica (pos-MVP directorio).

### 3.4 SEO

- Landing `/tiendas` (listado nacional) + `/tiendas/[comuna]` (filtro por comuna) análogo a `/[categoria]` + `/[categoria]/[comuna]` del lado servicios. Con SSG + fallback blocking.
- Sitemap: `sitemap.xml.tsx` agrega URLs de `/tiendas` + `/tiendas/*` + `/tienda/<id>` por cada tienda aprobada.

---

## 4. Cambios de esquema (resumen)

Verificado contra `information_schema.columns` prod-ro (2026-11-27):

- `proveedores.tipo_entidad text NULL` → **YA EXISTE**. Valores hoy: `natural`, `empresa`, `estudiante` (según registro histórico). Agregamos `'tienda'` al registro semántico — cero constraint change.
- Nuevas columnas en `proveedores`: `tienda_direccion`, `tienda_horario jsonb`, `tienda_sitio_web`, `tienda_tipo` (fisica/virtual/ambas). Todos nullable (no-breaking para proveedores servicio).
- Nueva tabla `categorias_tienda` + `proveedor_categoria_tienda` (M:N).

**Cero cambio** a:
- `servicios_publicados` (las tiendas no la usan).
- `categorias_servicio` (taxonomía propia distinta).
- `agendamientos`, `evaluaciones` (si se implementa reseña, va en tabla nueva o reutiliza con flag — decisión §5).

**RLS a aplicar**:
- `categorias_tienda`: SELECT público para `anon` + `authenticated` (igual que `categorias_servicio`).
- `proveedor_categoria_tienda`: SELECT público + INSERT/UPDATE solo del owner (patrón owner del `proveedores`).

---

## 5. Decisiones pendientes del PO antes de implementar

1. **URL de ficha tienda**: `/tienda/[id]` separada o `/proveedor/[id]` con layout condicional (recomiendo compartida).
2. **Dropdown Home**: "Servicios" + "Tiendas" separados (2a) o mezclados (2b). Recomiendo 2a.
3. **Reseñas de tienda**: ¿sí o no en MVP?
   - Si **sí**: reusar tabla `evaluaciones` con `tienda_id` nullable + `servicio_id` nullable, discriminando con check. O crear tabla `evaluaciones_tienda` separada.
   - Si **no en MVP**: diferir hasta que haya ≥20 tiendas aprobadas y haya volumen de uso.
   - **Recomiendo NO en MVP** — enfoque en poblar directorio + medir interés antes de abrir nueva superficie.
4. **Trust badge tienda**: ¿la tienda necesita verificación distinta a la de persona (foto del local, constancia tributaria)? Recomiendo **misma verificación** (`verificacion_estado`) con checklist flexible en el admin review.
5. **Mapa en ficha**: ¿requerimos coordenadas lat/lng o solo mostramos dirección texto? Si mapa → agregar `tienda_lat`, `tienda_lng` + Leaflet (ya en bundle) + geocoding Nominatim (ya whitelisted en CSP).
6. **Categorías iniciales**: las 5 propuestas en §3.1 (alimento, accesorios, higiene, juguetes, general) — ¿amplias o acotar?
7. **Semejanza con `DIRECTORIO-LUGARES-PETFRIENDLY`** (BACKLOG.md:1411): un café petfriendly NO es tienda pero sí "negocio con dirección y horario". ¿Convergen el modelo (tienda = caso de "lugar") o van separados? Recomiendo separados — semánticamente distintos (tienda ofrece producto, lugar petfriendly acepta mascota).

---

## 6. Estimación en PRs

Dividido en 6 PRs chicos post-GO del PO:

| PR | Alcance | Scope |
|---|---|---|
| 1 — `tiendas-sql` | 3 migraciones (columns + categorias_tienda + M:N) + RLS. SQL prod bloque snapshot/apply/verify/rollback. | 1-1.5h |
| 2 — `tiendas-wizard` | Signup wizard fork "¿eres tienda?" + step tienda. Rama alternativa del `register.tsx`. | 3-4h |
| 3 — `tiendas-ficha` | `/proveedor/[id]` layout condicional por `tipo_entidad='tienda'` + `TiendaCard.tsx`. | 2-3h |
| 4 — `tiendas-explorar` | Chip "Tiendas" en /explorar + fetch separado + filtros (comuna, categoria_tienda). | 2-3h |
| 5 — `tiendas-admin` | Edit modal admin con campos tienda + métricas admin "tiendas activas". | 1-2h |
| 6 — `tiendas-seo` | Landings `/tiendas` + `/tiendas/[comuna]` SSG + sitemap edit + spec e2e básico + capturas. | 2-3h |

**Total**: 11-16 horas código efectivo = 2-3 días calendarios con smokes del PO intermedios. No incluye reseñas (decisión §5.3 pendiente).

---

## 7. Qué quedaría preparado para futuro catálogo (Opción B)

Para minimizar deuda cuando el PO decida abrir Opción B (catálogo sin compra) o C (catálogo con compra):

- **Tabla `productos_tienda`** nueva con FK a `proveedores.id` + `categoria_tienda_id` + nombre + descripcion + precio_desde + foto. Se agrega en sprint futuro sin tocar las 3 tablas de MVP.
- **Reusa `tipo_entidad='tienda'`** ya en `proveedores` — no requiere refactor.
- **Reusa `categorias_tienda`** como taxonomía de producto.
- **Sumaría `/producto/[id]` ficha** + grid de productos dentro de ficha tienda.
- **Para pagos (Opción C futura)**: requiere pasarela (sprint grande separado), afiliación o comisión por venta (decisión de monetización previa), sistema de orders, inventario. **Fuera de scope actual** — queda documentado para visibilidad.

Con MVP directorio aterrizado, Opción B toma ~5-7 días adicionales. Opción C toma ~15-20 días (incluye pasarela).

---

## 8. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Confusión UX "¿esto es servicio o tienda?" | Señales visuales fuertes en cards (TiendaCard distinto a ServiceCard) + chip dedicado en /explorar + sección separada en Home dropdown |
| Datos de horario mal normalizados (string libre vs schema jsonb) | Componente editor de horarios con selects día + rango horario (igual al patrón que ya existe para F1 agenda) |
| SEO canibaliza con /[categoria] | Separación `/tiendas` vs `/[categoria]` + canonical tags distintos |
| Tiendas "quedan muertas" en el catálogo si llega volumen bajo | Admin sembrado inicial de 10-15 tiendas conocidas (Pato Beach, Aguakatty, etc.) antes del GO público |
| Ficha tienda sin reseñas se siente "vacía" | Layout rico con fotos + mapa + horario + enlaces sociales + "Última actualización" compensa ausencia de reseñas en MVP |

---

## 9. Checkpoint operacional

**Hoy (2026-11-27)**: entrega de este documento.

**Decisión del PO esperada**:
1. ¿Las 7 preguntas §5 resueltas?
2. ¿GO al scope definido en §6 con los 6 PRs?

**Mañana o posterior (post-GO)**:
- PR 1 `tiendas-sql` — docs del SQL prod + apply staging.
- PRs 2-6 secuencial con merge autónomo CI verde (excepto PR 1 cuyo prod aplica el PO).

**Trazabilidad**:
- Deuda origen: `EXPANSION-DIRECTORIO-NEGOCIOS` Fase 2 + 3 ([BACKLOG.md:1393](../../BACKLOG.md)).
- Dispatch GO factibilidad: 2026-11-27.
