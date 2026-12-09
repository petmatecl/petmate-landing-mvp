# ORIGEN-DE-REGISTROS — Plan corto + SQL propuesto

**Sprint**: Bloque D item 9 (cola activa PO 2026-12-07).
**Estado**: Plan + SQL **Pendiente del PO** (SQL prod lo ejecuta PO manual).
**Objetivo**: saber de qué campaña viene cada registro para medir qué anuncio trae proveedores que terminan publicando.

---

## 1. Qué se captura

UTM estándar + src interno:

| Parámetro | Fuente típica | Ejemplo |
|---|---|---|
| `utm_source` | De dónde viene el tráfico | `meta`, `google`, `instagram`, `newsletter` |
| `utm_medium` | Tipo de canal | `cpc`, `cpm`, `social_organic`, `email` |
| `utm_campaign` | Nombre de la campaña | `lanzamiento_nov26`, `black_friday` |
| `utm_content` (opcional) | Variante del anuncio | `ad_v1`, `banner_retargeting` |
| `src` (interno) | Origen interno (deep link, botón home) | `home_hero_b`, `category_cuidado_landing` |

**Regla operativa**: ninguno contiene PII. Son metadata de campaña. Si el PO pone `utm_content=usuario_12345`, es error del PO (no enforce acá, pero documentar en guía campañas).

---

## 2. Dónde se capturan en el navegador

### 2.1 Entry points con UTM esperables

- **Landing proveedores** (`/publica`, item 8 futuro) — ads a este destino.
- **Home** (`/`) — ads genéricos, orgánico.
- **Landing SEO por categoría** (`/cuidado`, `/paseos`, etc.).
- **Deep link al registro** (`/register?utm_source=...&utm_campaign=...&rol=proveedor`).

### 2.2 Lifecycle

1. **Primer pageview** de la sesión: Next router lee `router.query.utm_*` + `router.query.src`.
2. **Persistencia**: `sessionStorage.setItem('pawnecta-campaign-attribution', JSON.stringify({utm_source, utm_medium, utm_campaign, utm_content, src, first_seen: Date.now()}))`.
3. **Navegación interna**: UTM se mantiene en sessionStorage aunque el user navegue (click home → categoría → ficha → register). Al llegar a `/register`, el signup lee de sessionStorage.
4. **Post-signup**: el endpoint `/api/auth/signup` recibe la atribución en el body + persiste en la BD (columnas nuevas en `proveedores` / `usuarios_buscadores`).
5. **Browser close**: sessionStorage se limpia. **No re-atribución** si el user vuelve en otro día con otra campaña (first-touch attribution).

### 2.3 Alternativa descartada: cookie 30d

`document.cookie` con TTL 30 días sería atribución **last-touch amplia**. Decisión default: **first-touch session** (más preciso + sin requerir cookie banner). Futuro: cookie 30d si el PO prefiere last-touch (requiere consent category = marketing).

---

## 3. SQL propuesto al PO (P6.3 — ejecuta PO en prod + staging)

**Migration** `migrations/YYYYMMDD_add_atribucion_campania.sql`:

```sql
-- Sprint ORIGEN-REGISTROS (2026-12-XX) — columnas de atribución de
-- campaña al signup. First-touch session (sessionStorage → signup
-- endpoint → BD). Cero PII en columnas.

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

-- Índice para consultas típicas de reporte (count por campaign).
CREATE INDEX IF NOT EXISTS idx_proveedores_utm_campaign ON public.proveedores(utm_campaign) WHERE utm_campaign IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_usuarios_buscadores_utm_campaign ON public.usuarios_buscadores(utm_campaign) WHERE utm_campaign IS NOT NULL;

-- Comentarios para documentar intención en la BD.
COMMENT ON COLUMN public.proveedores.utm_source IS 'Atribución campaña — origen del tráfico (meta/google/newsletter/etc). Capturado al signup desde sessionStorage. First-touch session.';
COMMENT ON COLUMN public.proveedores.src_interno IS 'Atribución campaña — origen interno (home_hero_b, category_landing, etc). Capturado al signup.';
-- Repetir COMMENT para usuarios_buscadores.
```

### 3.1 Verificación P6.3 (pre-apply obligatoria)

```sql
-- 1) Nombres de columna disponibles en BD (prod-ro).
SELECT column_name, data_type FROM information_schema.columns
WHERE table_schema='public' AND table_name IN ('proveedores','usuarios_buscadores')
  AND column_name LIKE 'utm%' OR column_name LIKE 'src%';
-- Esperado: 0 filas (no existen todavía).

-- 2) Post-apply: verificar 10 columnas agregadas (5 por tabla).
SELECT table_name, column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name IN ('proveedores','usuarios_buscadores')
  AND column_name IN ('utm_source','utm_medium','utm_campaign','utm_content','src_interno')
ORDER BY table_name, column_name;
-- Esperado: 10 filas.

-- 3) Smoke insert con atribución (staging):
INSERT INTO public.proveedores (auth_user_id, nombre, apellido_p, apellido_m, rut, utm_source, utm_campaign, src_interno)
VALUES (gen_random_uuid(), 'Smoke', 'X', 'Y', '11111111-1', 'meta', 'lanzamiento_dic26', 'home_hero_b')
RETURNING id, utm_source, utm_campaign, src_interno;
DELETE FROM public.proveedores WHERE nombre='Smoke' AND apellido_p='X';
```

### 3.2 RLS

Los grants + policies RLS actuales cubren las columnas nuevas automáticamente (RLS filtra por fila, no por columna). No requiere cambios. Las columnas UTM están protegidas por las mismas policies existentes de `proveedores` / `usuarios_buscadores`.

### 3.3 Idempotencia + rollback

- Migration idempotente (`ADD COLUMN IF NOT EXISTS`).
- Rollback trivial: `ALTER TABLE ... DROP COLUMN IF EXISTS utm_source; ...`
- Aplicar primero staging (via MCP `apply_migration`), smoke INSERT/SELECT, luego prod (PO ejecuta bloque en SQL Editor).

---

## 4. Cambios TS necesarios (post-aplica SQL PO)

### 4.1 Captura client-side

Nuevo módulo `lib/campaignAttribution.ts`:

```ts
// Lee UTM + src de la URL al mount del primer pageview de la sesión + persiste en sessionStorage.
// Expone getCurrentAttribution() que lee del storage para el signup.

const STORAGE_KEY = 'pawnecta-campaign-attribution';

export interface CampaignAttribution {
    utm_source: string | null;
    utm_medium: string | null;
    utm_campaign: string | null;
    utm_content: string | null;
    src_interno: string | null;
    first_seen: number;
}

export function captureFromUrl(query: Record<string, string | string[] | undefined>): void {
    if (typeof window === 'undefined') return;
    // Si ya hay atribución en session, no sobrescribir (first-touch).
    const existing = sessionStorage.getItem(STORAGE_KEY);
    if (existing) return;
    const utm_source = typeof query.utm_source === 'string' ? query.utm_source : null;
    // ... resto de params ...
    if (!utm_source && !utm_medium && !utm_campaign && !src_interno) return;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ /* ... */ }));
}

export function getCurrentAttribution(): CampaignAttribution | null {
    if (typeof window === 'undefined') return null;
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
}
```

### 4.2 Entry points que capturan

- `pages/_app.tsx` o `pages/index.tsx` (home): `useEffect` que llama `captureFromUrl(router.query)` al mount.
- `pages/register.tsx`: `handleFinalSubmit` lee `getCurrentAttribution()` y lo pasa al body del fetch `/api/auth/signup`.

### 4.3 Endpoint

`pages/api/auth/signup.ts` recibe campos extra en el body + los persiste en el INSERT a `proveedores` / `usuarios_buscadores`. Cero cambios al rollback atómico existente.

---

## 5. Política de privacidad — update texto

Agregar párrafo a `pages/privacidad.tsx` sección "Cookies y tecnologías similares":

> **Atribución de campañas**: cuando llegas a Pawnecta desde un anuncio con parámetros en la URL (ej. `?utm_source=meta&utm_campaign=lanzamiento`), guardamos estos valores en el almacenamiento temporal de tu navegador (`sessionStorage`) solo durante la sesión. Al crear tu cuenta, estos valores se guardan en tu perfil para que podamos medir qué anuncios traen usuarios. **No son datos personales**: son metadata de la campaña (fuente, medio, nombre de campaña). No usamos cookies persistentes para esto y los valores se borran al cerrar la pestaña si no te registraste. Si te registras, quedan asociados a tu cuenta.

---

## 6. Dashboard admin propuesto

`pages/admin/embudo.tsx` (ya existe PR #300 merged) se extiende para exponer la atribución cuando las columnas estén pobladas:

- Count registros por `utm_campaign` (top 10).
- Conversion: `utm_campaign → publicaron primer servicio` (ratio).
- Deep link al servicio en Meta Business Suite si `utm_source='meta'`.

Esto queda para después de que haya datos. El panel actual ya tiene el placeholder.

---

## 7. Decisión pendiente del PO

1. **GO al plan** (first-touch sessionStorage vs cookie 30d last-touch).
2. **Aplicar migration SQL** en staging (via MCP) + prod (ejecuta PO).
3. **Scope implementación**: toda la captura + endpoint + privacidad en un sprint único, o dividir en:
   - Sprint A: migration SQL + endpoint actualizado + captura client-side (sin UI cambios).
   - Sprint B: extender PANEL-EMBUDO con breakdown por `utm_campaign`.

**Estimación**: Sprint A ~1 día. Sprint B ~0.5 día.

**Pre-requisito empírico**: campañas activas con UTMs en los ads. El PO controla este input.

---

**No implementar hasta GO explícito del PO + SQL ejecutado en prod.** Este documento es plan + SQL propuesto.
