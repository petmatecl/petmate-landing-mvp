# Sprint SERVICIOS-FUNERARIOS — plan corto

**Decisión PO 2026-11-27**: GO para implementar. Plan hoy, implementación mañana.

**Nombre visible**: **Servicios funerarios**.
**Subtítulo**: **Cremación, velorio y entierro**.
**Slug DB**: `servicios-funerarios`.
**Tono**: sobrio, cálido, tuteo, cero emojis, cero lenguaje comercial agresivo.

**Base técnica**: [docs/sprints/cat-despedida-duelo-feasibility.md](./cat-despedida-duelo-feasibility.md) (2026-11-26) — inventario completo de los 6-7 consumidores hardcoded + migration SQL. Este plan reusa ese scope con los textos finales del PO.

---

## 1. Subcategorías / modalidades del servicio

### Iniciales (GO del PO)

- **Cremación** (individual o colectiva).
- **Velorio** (acompañamiento en el momento de la despedida).
- **Entierro**.

### Sugerencias para decisión del PO (NO agregadas por ahora)

Propongo evaluar inclusión según cobertura real del mercado chileno:

- **Eutanasia a domicilio** — práctica frecuente en Chile, suele ir junto a cremación. Riesgo: requiere veterinario titulado + certificado (cruce con la categoría `veterinario`). Si se incluye, considerar badge "Veterinario titulado" en la ficha.
- **Retiro del cuerpo** — servicio logístico asociado (traslado post-mortem). Puede quedar como campo booleano `incluye_retiro` dentro de cada modalidad, sin necesidad de ser modalidad separada.
- **Urnas y recuerdos** — productos (urnas personalizadas, huellas, mechones) vinculados al servicio. Alcance distinto (más producto que servicio) — sugiero NO agregar a MVP, dejar para sprint futuro si crece.
- **Memorial personalizado** — ceremonia con palabras, música, galería de fotos. Opcional, puede quedar en `descripcion` del servicio sin modalidad explícita.

**Recomendación conservadora para MVP**: solo 3 modalidades iniciales (Cremación, Velorio, Entierro) + 2 booleanos (`incluye_retiro`, `incluye_eutanasia_domicilio`) como campos secundarios. **Decisión final del PO antes del PR 5**.

---

## 2. Textos finales (sobrios, tuteo)

### Nombre + subtítulo

- **Nombre categoría** (chip /explorar, buscador home, filtros): `Servicios funerarios`.
- **Subtítulo** (/explorar card, SEO og:description corto): `Cremación, velorio y entierro`.

### Descripción BD + landing SEO

Campo `categorias_servicio.descripcion`:

> Acompañamiento sobrio y respetuoso cuando tu mascota necesita su despedida. Cremación, velorio y entierro.

Landing SEO `/servicios-funerarios` (`pages/[categoria]/index.tsx`):

- **H1**: `Servicios funerarios en Chile`.
- **Subtítulo**: `Cremación, velorio y entierro. Encuentra proveedores que te acompañan en este momento con respeto y cuidado.`
- **Meta description**: `Encuentra servicios funerarios para mascotas en Chile: cremación, velorio y entierro. Acompañamiento respetuoso en Pawnecta.`

### Placeholder del formulario proveedor (campo `descripcion` del servicio)

> Cuéntanos cómo acompañas a las familias en este momento: tipo de ceremonia, modalidades que ofreces, zona de cobertura, urgencias atendidas.

### Mensaje cuando no hay proveedores

Estado vacío de /explorar?categoria=servicios-funerarios:

> Todavía no hay proveedores registrados en esta categoría. Si conoces alguno, puedes contarnos en [formulario de contacto].

---

## 3. Los 6-7 consumidores hardcoded a tocar

Reuso del feasibility §3 — cada entry = commit atómico.

| # | Archivo | Qué editar | Decisión UX |
|---|---|---|---|
| 1 | [pages/explorar.tsx:39-50](../../pages/explorar.tsx#L39-L50) | `STATIC_CATEGORIES` fallback → agregar `{ id: 'servicios-funerarios', slug: 'servicios-funerarios', nombre: 'Servicios funerarios', icono: '' }` | n/a |
| 2 | [components/Home/SearchBar.tsx:8-18](../../components/Home/SearchBar.tsx#L8-L18) | `CATEGORIAS` dropdown → agregar `{ slug: 'servicios-funerarios', label: 'Servicios funerarios' }` | n/a |
| 3 | [components/Explore/SidebarFiltros.tsx:62-77](../../components/Explore/SidebarFiltros.tsx#L62-L77) | `SLUG_ICONS` → agregar `'servicios-funerarios': Flower2` | **PO decide icon**: recomiendo `Flower2` (símbolo tradicional funerario en Latam, no-religioso). Alternativas: `Flower`, `HandHeart`, `Heart` |
| 4 | [pages/[categoria]/index.tsx:157-168](../../pages/[categoria]/index.tsx#L157-L168) | `getStaticPaths` → agregar `'servicios-funerarios'` | n/a |
| 5 | [pages/[categoria]/[comuna].tsx:245-260](../../pages/[categoria]/[comuna].tsx#L245-L260) | `getStaticPaths` comuna SEO → agregar `'servicios-funerarios'` | n/a |
| 6 | [lib/camposPorCategoria.ts](../../lib/camposPorCategoria.ts) | Bloque nuevo `servicios-funerarios: [...]` con los campos dinámicos | **PO decide los 5-7 campos** — ver §1 |
| 7 (opcional) | [pages/sitemap.xml.tsx](../../pages/sitemap.xml.tsx) | Ya incluye `/explorar` + landings via `getStaticPaths` automático (SSG indexa el slug nuevo). Sin edit manual necesario. | n/a |

**Sitemap verificado**: `pages/sitemap.xml.tsx` NO hardcodea categorías — emite las URLs de `/[categoria]` + `/[categoria]/[comuna]` porque `getStaticPaths` genera las páginas en build. El sprint hereda la nueva landing en el sitemap sin edit manual.

**Buscador** = `pages/explorar.tsx` RPC `buscar_servicios` filtra por `p_categoria_slug` — basta con el slug en BD + hardcoded fallback para que el filtro URL funcione.

**Footer** = sin edit (no hay links hardcoded a categorías; sprint futuro si PO quiere destacar).

---

## 4. División en PRs chicos (6 PRs)

Todos con `npm run build + tsc --noEmit` verde pre-push (P1 + P1.2). Branches ≤18 chars.

### PR 1 — `funerarios-sql` (sólo migration + archivo SQL, docs del SQL prod)

- **Archivo**: `migrations/20261128_add_categoria_servicios_funerarios.sql`.
- **Contenido**: INSERT + verificación + rollback (bloque SQL completo abajo §5).
- **Aplica a**: staging (automático via MCP `supabase-staging-rw`) + prod (manual PO con SQL del §5).
- **Scope**: 30 min.
- **Blast radius**: si se aplica solo staging, prod sigue intacto. PR 2 necesita staging activo para smoke manual completo.

### PR 2 — `funerarios-cat` (fallback + home dropdown)

- **Archivos**: `pages/explorar.tsx` (STATIC_CATEGORIES), `components/Home/SearchBar.tsx` (CATEGORIAS).
- **Dependencia**: ninguna. Fallback hardcoded funciona aunque BD no responda; dropdown no lee de BD.
- **Scope**: 15 min.
- **Smoke manual preview**: home → dropdown muestra "Servicios funerarios" + /explorar fallback muestra chip cuando BD falla.

### PR 3 — `funerarios-icon` (icono sidebar filtros)

- **Archivo**: `components/Explore/SidebarFiltros.tsx` (SLUG_ICONS).
- **Dependencia**: PO decide icon (`Flower2` recomendado).
- **Scope**: 10 min.
- **Smoke**: /explorar sidebar muestra icon al lado del chip filtro.

### PR 4 — `funerarios-seo` (landing pages SEO)

- **Archivos**: `pages/[categoria]/index.tsx` (getStaticPaths + display title/H1 si se usa switch), `pages/[categoria]/[comuna].tsx` (idem).
- **Dependencia**: PR 1 aplicada en staging (necesita slug en BD para que `getStaticProps` retorne categoría).
- **Scope**: 30 min.
- **Smoke manual preview**: /servicios-funerarios + /servicios-funerarios/las-condes → landing renderiza con H1 + subtítulo + listado filtrado.

### PR 5 — `funerarios-form` (bloque campos dinámicos del wizard + ficha)

- **Archivo**: `lib/camposPorCategoria.ts` (bloque `servicios-funerarios`).
- **Dependencia**: PO decide los 5-7 campos finales (ver §1 recomendación conservadora: 3 modalidades + 2 booleanos).
- **Scope**: 45 min (código) + ~30 min smoke del wizard proveedor.
- **Smoke**: `pages/proveedor/index.tsx` (ServiceFormModal) → elegir categoría "Servicios funerarios" → campos dinámicos muestran los 5-7 campos.
- **Smoke**: ficha pública de un servicio de prueba → `ServiceDetailView` renderiza los campos.

### PR 6 — `funerarios-e2e` (spec Playwright + capturas visuales)

- **Archivo**: `e2e/specs/categoria-servicios-funerarios/` nuevo.
- **Contenido**:
  - Tutor navega /explorar → filtra por "Servicios funerarios" → ve cards (o estado vacío si no hay proveedores).
  - Tutor visita landing /servicios-funerarios → H1 + listado.
- **Capturas en el PR body**: desktop 1280×800 + mobile 360×640 de:
  - Home con "Servicios funerarios" en el dropdown.
  - /explorar con chip activo + sidebar icon.
  - Landing /servicios-funerarios.
  - Wizard proveedor con categoría seleccionada + campos dinámicos visibles.
- **Scope**: 1h.

### Orden de merge sugerido

```
PR 1 (staging SQL) → PR 2 → PR 3 → PR 4 → PR 5 → PR 6
```

- PR 1 bloquea PR 4 + PR 6 (necesitan slug en BD de staging para que las landings SEO + e2e renderen).
- PRs 2, 3, 5 pueden merge en paralelo tras PR 1.
- **Merge autónomo por PR con CI verde** (per directiva PO) — excepto PR 1 cuyo aplicación a prod depende del SQL del §5 que ejecuta el PO.

**Ventana estimada total**: ~4-5h implementación + ~1-2h smokes + revisión del PO. Un día de trabajo.

---

## 5. SQL producción listo para el PO

**Proyecto**: Supabase prod `ouezpeeiwjwawauidrqq`.
**Ambiente**: Supabase Studio → SQL Editor (rol `postgres` default, sin `SET LOCAL role`).

### Bloque completo — copiar + pegar + Run en una sola corrida

```sql
-- =========================================================================
-- Sprint SERVICIOS-FUNERARIOS (2026-11-28)
-- INSERT nueva categoría en prod + verificación en un solo envío.
-- SQL Editor de Supabase Studio corre como `postgres` (sin SET LOCAL).
-- =========================================================================

BEGIN;

-- Fase A — Snapshot pre-apply (evidencia P5)
SELECT 'PRE-APPLY · categorias activas actuales' AS fase,
       slug, nombre, activa, orden
FROM public.categorias_servicio
WHERE activa = true
ORDER BY orden NULLS LAST, slug;

-- Fase B — INSERT nueva categoría
INSERT INTO public.categorias_servicio (id, slug, nombre, descripcion, activa, orden)
VALUES (
  gen_random_uuid(),
  'servicios-funerarios',
  'Servicios funerarios',
  'Acompañamiento sobrio y respetuoso cuando tu mascota necesita su despedida. Cremación, velorio y entierro.',
  true,
  100  -- orden alto para aparecer al final hasta validar UX
)
RETURNING 'INSERTED' AS fase, id, slug, nombre, activa, orden;

-- Fase C — Verificación post-apply
SELECT 'POST-APPLY · nueva categoría' AS fase,
       slug, nombre, descripcion, activa, orden
FROM public.categorias_servicio
WHERE slug = 'servicios-funerarios';

-- Fase D — Count total activa (debe ser 10 = 9 previas + 1 nueva)
SELECT 'POST-APPLY · count activas' AS fase, COUNT(*) AS total_activas
FROM public.categorias_servicio
WHERE activa = true;

COMMIT;
```

### Criterios de éxito

- Fase A retorna 9 filas (las 9 categorías pre-existentes).
- Fase B retorna 1 fila con `fase=INSERTED` + `slug=servicios-funerarios`.
- Fase C retorna 1 fila con `activa=true`.
- Fase D retorna `total_activas=10`.

Si cualquiera no cumple → `ROLLBACK;` (en otro bloque) y reporte al PO.

### Rollback (si algo sale mal)

Bloque separado, también desde SQL Editor. **Solo ejecutar si el COMMIT de arriba falló o se decide revertir**:

```sql
BEGIN;

-- Fase R1 — Verificar que la fila existe antes del DELETE
SELECT 'PRE-ROLLBACK · fila a borrar' AS fase, id, slug
FROM public.categorias_servicio
WHERE slug = 'servicios-funerarios';

-- Fase R2 — DELETE la categoría recién creada
DELETE FROM public.categorias_servicio
WHERE slug = 'servicios-funerarios'
RETURNING 'DELETED' AS fase, id, slug;

-- Fase R3 — Verificación post-rollback
SELECT 'POST-ROLLBACK · count activas' AS fase, COUNT(*) AS total_activas
FROM public.categorias_servicio
WHERE activa = true;

COMMIT;
```

### Criterios de éxito del rollback

- Fase R1 retorna 1 fila (la que vamos a borrar).
- Fase R2 retorna 1 fila con `fase=DELETED`.
- Fase R3 retorna `total_activas=9` (estado original).

### Riesgo de FK

**Validado**: `categorias_servicio.id` es FK de `servicios_publicados.categoria_id` (uuid). Si el rollback ocurre **después** de que algún proveedor publicó un servicio con `categoria_id=<nuevo-uuid>`, el DELETE falla con `23503 foreign_key_violation`. Mitigación:
- Rollback debe ocurrir **antes** de merge PR 2 a prod (ventana donde ningún proveedor puede elegir la categoría nueva aún — PRs del código UI no están en main).
- Si el rollback se necesita **después** de merge PR 2+ a prod y ya hay servicios publicados, requiere un mini-sprint migratorio (soft-delete con `activa=false` + reasignación manual de servicios afectados a otra categoría). Decisión del PO al momento.

### SQL para staging (ejecuto yo via MCP post-GO)

Idéntico pero contra `jmtadvdkicyylcwjcmcl` — lo ejecuto con el MCP `supabase-staging-rw` cuando el PO me dé GO.

---

## 6. Verificación anti-voseo del copy

Checklist mental P1 (anti-voseo blacklist):
- "Acompañamiento sobrio y respetuoso cuando **tu** mascota necesita **su** despedida" → tuteo neutro ✓.
- "Encuentra proveedores que **te** acompañan" → tuteo ✓.
- "**Cuéntanos** cómo acompañas a las familias" → tuteo ✓ (imperativo tú).
- "Si **conoces** alguno, **puedes** contarnos" → tuteo ✓.
- Zero emojis en templates, headings, subtitles ✓ (CLAUDE.md § convenciones).

---

## 7. Capturas requeridas en PR final (PR 6)

- Desktop 1280×800:
  - Home con dropdown abierto mostrando "Servicios funerarios".
  - /explorar sin filtro (chip "Servicios funerarios" visible al scroll).
  - /explorar?categoria=servicios-funerarios con sidebar icon + chip activo.
  - /servicios-funerarios landing SEO con H1 + listado.
  - Wizard ServiceFormModal con "Servicios funerarios" seleccionado + campos dinámicos.
- Mobile 360×640:
  - Home dropdown mobile.
  - /explorar mobile filtro.
  - /servicios-funerarios mobile.
  - Wizard mobile campos dinámicos.

**Total**: 9-10 capturas, embedidas en el PR 6 body con `gh pr comment --body-file`.

---

## 8. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Copy del PO queda sensible — alguien del equipo o usuario se incomoda | PO revisa textos §2 antes del PR 1 |
| `Flower2` no transmite el tono — el PO prefiere `Heart` o `HandHeart` | Cambio trivial en PR 3 (una línea en SLUG_ICONS) |
| Campos dinámicos del wizard son demasiados o no capturan la realidad del mercado | PR 5 modular, roll-back liviano (1 archivo); scope 45 min repetible |
| FK violation en rollback por servicios publicados | §5 nota — prefer soft-delete (activa=false) si ya hay data |
| Spec Playwright flake por falta de data en staging | Fixture seed de 1 proveedor + 1 servicio "Servicios funerarios" en staging (idempotente) |
| Google indexa landing vacía antes de que haya proveedores | Meta robots `noindex` condicional cuando el listado está vacío (sprint futuro si crece) |

---

## 9. Checkpoint operacional

**Hoy**:
- [x] Plan entregado (este doc).
- [ ] PO confirma: icon final + 5-7 campos del wizard §1 + copy §2.

**Mañana** (post-GO del PO):
- [ ] SQL producción ejecutado por el PO con el bloque §5.
- [ ] PRs 1-6 implementados (ventana ~4-5h código).
- [ ] Merge autónomo por PR con CI verde (menos PR 1 que depende del SQL prod).
- [ ] PR 6 con capturas desktop + mobile aterrizado como evidencia final.

**Trazabilidad**:
- Doc feasibility origen: [docs/sprints/cat-despedida-duelo-feasibility.md](./cat-despedida-duelo-feasibility.md).
- Deuda BACKLOG origen: `CATEGORIA-DESPEDIDA-Y-DUELO` (PR #200, 2026-11-25).
- Dispatch GO del PO: 2026-11-27 (este sprint).
