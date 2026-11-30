# EVENTOS-MASCOTAS-ECOSISTEMA MVP — plan de implementación (draft)

Written for: el PO (Aldo). **Draft anticipado basado en respuestas Q1-Q8 inferidas** del prompt de la cola paralela 2026-11-23. Zero push, zero PR — documento local hasta que el PO cierre issue #164 con las respuestas definitivas. Si cambian, el plan se ajusta en minutos.

**Precondición no cubierta**: BACKLOG item `EVENTOS-MASCOTAS-ECOSISTEMA` vive en PR #145 (pre-camp-cola, sin merge todavía). Antes de arrancar el sprint, mergear #145 para tener el ítem canónico.

---

## Respuestas asumidas (draft PO vía cola paralela)

- **Q1**: tabla `eventos` con todas las columnas del issue #164, SOFT delete via `deleted_at timestamptz null`, `publicado boolean default false`.
- **Q2**: RLS lectura pública anon con `publicado = true AND deleted_at IS NULL`, escritura `is_admin()`.
- **Q3**: bucket nuevo `eventos-imagenes`, max 2 MB, formatos JPEG / PNG / WebP.
- **Q4**: `/admin/eventos` tabla + "Crear evento" → page full `/admin/eventos/nuevo` + `/admin/eventos/[id]/editar`. Delete con `ConfirmDialog`.
- **Q5**: orden fecha ASC (próximos primero), NO mostrar eventos pasados en MVP, grilla cards responsive 3-col desktop / 1-col mobile.
- **Q6**: widget home entre Hero y "Explorar por categoría". Fallback 0 eventos → widget oculto (no copy "Próximamente").
- **Q7**: solo listado agregado `/eventos`, **sin** página detalle `/eventos/[id]` en MVP. Sitemap incluye `/eventos`.
- **Q8**: PO carga seed manual del evento Feria Navideña desde el admin tras merge MVP (no SQL directo).

---

## 1. DDL SQL completo

Migration file: `migrations/20261124_eventos_mvp.sql` (fecha tentativa al día que el PO autorice).

```sql
-- ═══════════════════════════════════════════════════════════════════════
-- EVENTOS MVP — schema + RLS + bucket (sprint eventos-mvp 2026-XX-XX)
-- ═══════════════════════════════════════════════════════════════════════

-- Tabla principal.
CREATE TABLE IF NOT EXISTS public.eventos (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Datos del evento.
    nombre          text NOT NULL,
    fecha           date NOT NULL,
    hora_inicio     time,
    hora_fin        time,
    lugar_nombre    text NOT NULL,
    direccion       text NOT NULL,
    comuna          text NOT NULL,

    -- Organizador.
    organizador_nombre     text NOT NULL,
    organizador_instagram  text,

    -- Entrada.
    entrada_gratuita  boolean NOT NULL DEFAULT false,
    entrada_monto     numeric(10, 0),      -- pesos CLP, null si gratuita.

    -- Taxonomía.
    tipo              text NOT NULL CHECK (tipo IN (
        'feria', 'jornada', 'charla', 'competencia', 'meetup'
    )),

    -- Contenido rico.
    descripcion       text NOT NULL,
    actividades       text[] DEFAULT ARRAY[]::text[],
    imagen_url        text,
    links_referencia  text[] DEFAULT ARRAY[]::text[],

    -- Estado.
    publicado         boolean NOT NULL DEFAULT false,

    -- Audit trail.
    created_at        timestamptz NOT NULL DEFAULT now(),
    created_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    deleted_at        timestamptz   -- SOFT delete; null = vivo.
);

-- Índices.
CREATE INDEX IF NOT EXISTS eventos_publicado_fecha_idx
    ON public.eventos (publicado, fecha ASC)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS eventos_comuna_idx
    ON public.eventos (comuna)
    WHERE deleted_at IS NULL AND publicado = true;

-- Trigger de updated_at (si queremos tracking) — opcional MVP, puede defer.
-- No lo incluyo en MVP para no agregar superficie sin uso inmediato.

-- RLS.
ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;

-- SELECT público anon + authenticated: solo publicados vivos.
CREATE POLICY eventos_public_read ON public.eventos
    FOR SELECT
    USING (publicado = true AND deleted_at IS NULL);

-- INSERT/UPDATE/DELETE: solo admin.
-- `is_admin()` ya existe en el schema (verificar antes de ejecutar).
CREATE POLICY eventos_admin_write ON public.eventos
    FOR ALL
    USING (is_admin() = true)
    WITH CHECK (is_admin() = true);

-- GRANT.
GRANT SELECT ON public.eventos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.eventos TO authenticated;

-- ═══════════════════════════════════════════════════════════════════════
-- Storage bucket.
-- ═══════════════════════════════════════════════════════════════════════

-- Bucket nuevo (via Supabase Storage policies — se crea via Dashboard
-- o migration de storage).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'eventos-imagenes',
    'eventos-imagenes',
    true,                            -- lectura pública (URLs publicables).
    2097152,                         -- 2 MB en bytes.
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- RLS Storage: lectura pública + escritura admin.
CREATE POLICY eventos_imagenes_public_read ON storage.objects
    FOR SELECT
    USING (bucket_id = 'eventos-imagenes');

CREATE POLICY eventos_imagenes_admin_write ON storage.objects
    FOR INSERT
    WITH CHECK (bucket_id = 'eventos-imagenes' AND is_admin() = true);

CREATE POLICY eventos_imagenes_admin_delete ON storage.objects
    FOR DELETE
    USING (bucket_id = 'eventos-imagenes' AND is_admin() = true);

-- ═══════════════════════════════════════════════════════════════════════
-- Verificación post-apply (query manual).
-- ═══════════════════════════════════════════════════════════════════════
--
-- SELECT COUNT(*) FROM public.eventos;  -- 0
-- SELECT policyname FROM pg_policies WHERE tablename = 'eventos';  -- 2
-- SELECT id, public, file_size_limit FROM storage.buckets WHERE id = 'eventos-imagenes';
```

**Nota P6**: antes de ejecutar, verificar vía `information_schema.columns` que las columnas `is_admin` existe como función y que el schema `auth.users` sigue siendo la referencia correcta.

**Nota P6.2**: GRANTs explícitos incluidos al final, por el corolario del sprint `fix-explorar-ux` (DROP+CREATE pierde GRANTs). Acá es CREATE TABLE fresh — zero riesgo — pero mantengo la disciplina.

---

## 2. Orden de PRs incrementales

Sprint partido en **4 PRs secuenciales** para reducir superficie por PR + facilitar review.

### PR 1 — SCHEMA + RLS + bucket (foundational)

- Archivos:
    - `migrations/20261124_eventos_mvp.sql` (el DDL de arriba).
- Scope: SQL puro. Zero código TypeScript.
- Smoke: aplicar en staging MCP → verificar policies + bucket.
- Riesgo: BAJO. Es foundational, nada depende del PR aún.
- CI: typecheck + build (sin tocar superficie — migration no se ejecuta en CI).
- Estimación: 2-3h (DDL + staging verification + prod apply manual bloqueado por GO PO).

### PR 2 — ADMIN CRUD

- Archivos nuevos:
    - `pages/admin/eventos.tsx` (tabla + CTA Crear).
    - `pages/admin/eventos/nuevo.tsx` (form crear).
    - `pages/admin/eventos/[id]/editar.tsx` (form editar).
    - `components/Admin/EventoForm.tsx` (shared form crear/editar).
    - `components/Admin/EventosTable.tsx` (tabla).
    - `lib/eventos.ts` (helpers fetch/create/update/softDelete).
- Scope: UI admin completa. Usa el schema del PR 1.
- Smoke PO: crear evento → verlo en tabla → editar → delete → confirm no aparece.
- Riesgo: MEDIO. Upload de imagen debe funcionar bien contra el bucket nuevo.
- Estimación: 1-1.5 días (3 pages + 2 components + helpers + form handling).

### PR 3 — LISTADO PÚBLICO `/eventos`

- Archivos nuevos:
    - `pages/eventos.tsx` (grilla cards de eventos publicados futuros).
    - `components/Eventos/EventoCard.tsx` (card individual).
- Archivos modificados:
    - `components/Header.tsx` — agregar link "Eventos" al nav principal.
    - `public/sitemap.xml` o `pages/api/sitemap.xml.ts` — incluir `/eventos`.
- Scope: página pública + card + nav + sitemap.
- Smoke PO: visitar `/eventos` sin sesión → ver seed Feria Navideña + ordenamiento ASC por fecha.
- Riesgo: BAJO. Lectura pública via RLS ya testeada en PR 1.
- Estimación: 0.5-1 día.

### PR 4 — WIDGET HOME

- Archivos modificados:
    - `pages/index.tsx` — insertar `<EventosWidget>` entre Hero y "Explorar por categoría".
- Archivos nuevos:
    - `components/Home/EventosWidget.tsx` (próximos 3 eventos ordenados).
- Scope: componente widget + inserción en home.
- Smoke PO: home muestra el widget con próximos 3 eventos. Si BD está vacía → widget oculto (CSS `display:none` o retorno `null`).
- Riesgo: BAJO. Impacto visual del home.
- Estimación: 0.5 día.

---

## 3. Dependencias / riesgos

### Dependencias

- **BACKLOG item `EVENTOS-MASCOTAS-ECOSISTEMA` canónico**: PR #145 pre-camp-cola **sin merge**. Esto bloquea si queremos citar el item en commits del sprint. **Acción pre-sprint**: mergear #145 primero.
- **Función SQL `is_admin()`**: debe existir en prod schema. Verificar con `SELECT EXISTS(SELECT 1 FROM pg_proc WHERE proname = 'is_admin');`.
- **Rol `authenticated`**: GRANT INSERT/UPDATE/DELETE va a `authenticated`, pero el gate real es RLS `is_admin() = true`. Sin ese gate, cualquier `authenticated` podría escribir.

### Riesgos

- **Imagen upload**: bucket público con `file_size_limit` 2MB puede ser restrictivo. Fotos de eventos pueden llegar más grandes. Decisión producto: 2MB es ok para MVP, se puede subir después.
- **SEO sin detalle individual** (Q7 asumido = solo listado): Google indexará `/eventos` como una sola página — los eventos específicos no van a aparecer en búsquedas individuales. Trade-off aceptado en MVP. Si el PO cambia Q7 a "con detalle": agregar PR 3.5 con `pages/eventos/[id].tsx` + OG tags.
- **Interferencia con PII**: eventos no tienen datos personales (zero nombre/apellido/RUT del organizador — solo `organizador_nombre` text + `organizador_instagram` opcional). Zero conflicto con PII-VIEW-TIGHT.
- **Cache CDN**: `/eventos` puede quedar cacheado por Vercel/CDN. Cuando el PO crea un evento nuevo desde admin, podría tardar en aparecer en el listado público (hasta el próximo revalidate). Decisión MVP: usar `getServerSideProps` sin cache (cada request fetchea BD) para evitar stale listings. Trade-off: carga ligeramente más lenta, aceptable en MVP.
- **Fecha vs timezone**: columna `fecha date` sin TZ. Chile CLT (UTC-3 verano / UTC-4 invierno). Comparación "eventos futuros" en SQL debe usar `fecha >= CURRENT_DATE` sin tocar timezone — evita drift. Aceptable.

### No cubierto en MVP (deuda explícita)

- **Notificaciones a usuarios** cuando se crea un evento nuevo (email/push) — fuera de scope. Ítem backlog separado post-MVP.
- **Filtros por tipo/comuna** en el listado público — fuera de scope. Agregar cuando haya >10 eventos.
- **Compartir evento** (WhatsApp/share link) — fuera de scope. Dependería de Q7 (detalle individual) y `/eventos/[id]`.
- **Multi-organizador** (múltiples organizadores por evento) — fuera de scope. 1 string organizador en MVP.
- **Repetición de evento** (eventos recurrentes semanales/mensuales) — fuera de scope.
- **Reseñas / asistencia tracking** — fuera de scope.

---

## 4. Timeline estimado

**Asumiendo ventana dedicada + sin interrupciones**:

| PR | Trabajo | Tiempo | Dependencia |
|----|---------|--------|-------------|
| 1 | Schema + RLS + bucket | 2-3h | — |
| 2 | Admin CRUD | 1-1.5 días | PR 1 merged |
| 3 | Listado público | 0.5-1 día | PR 1 merged |
| 4 | Widget home | 0.5 día | PR 3 merged (reusa `EventoCard`) |
| **Total** | **Full MVP sin detalle individual** | **3 días** | — |

**Con detalle individual `/eventos/[id]` + OG tags SEO**: +1-2 días (PR 3.5 entre 3 y 4).

---

## 5. Procedimiento de apply en prod

Siguiendo P2 + P5 + P6 + P6.2:

1. **PR 1 schema**:
   - Aplicar migration en staging MCP (supabase-staging-rw).
   - Verificar `pg_policies` + `storage.buckets` manualmente.
   - Entregar bloque SQL al PO para aplicar en prod manualmente (patrón P5).
   - PO confirma con RETURNING + counts + policy snapshot.
2. **PR 2-4**: deploy automático por merge a main (Vercel).
3. **Cada PR tiene su smoke** manual del PO antes del próximo.

---

## 6. Trigger para arrancar

**Checklist pre-sprint** (todos verdes):
- [ ] Issue #164 cerrado con respuestas definitivas del PO.
- [ ] PR #145 (pre-camp-cola) mergeado → ítem backlog canónico vivo.
- [ ] Ventana 3 días disponible sin sprints activos de alta prioridad compitiendo.
- [ ] `is_admin()` verificada presente en prod.
- [ ] GO explícito del PO en el chat.

---

## Trazabilidad

- Issue fuente: `#164 EVENTOS-MASCOTAS-ECOSISTEMA MVP — preguntas específicas pre-sprint`.
- Backlog item canónico: `BACKLOG.md > Post-launch iniciativas grandes > EVENTOS-MASCOTAS-ECOSISTEMA` (actualizado en PR #145 con seed Feria Navideña 2026-11-28).
- División de responsabilidades: auditor hace el desarrollo técnico del sitio (incluyendo widget + páginas + admin). PO hace la difusión RRSS del primer evento Feria Navideña con cuentas propias (no necesita EVENTOS implementado para el 28-11, salida paralela).

Zero código implementado. Zero PR abierto. Plan local — se ajusta en minutos cuando el PO cierre issue #164 con respuestas definitivas.
