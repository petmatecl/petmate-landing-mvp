# TIENDAS opción A — Plan ejecutable (post-GO modalidad D)

**Fecha**: 2026-12-01.
**Scope**: implementación del directorio de tiendas (opción A — sin catálogo ni pagos).
**Precedente**: factibilidad `docs/planes/tiendas-directorio-opcion-a-20261127.md` (2026-11-27) + GO del PO 2026-12-01 con 7 decisiones + modalidad online D.
**Estado**: migration verificada en staging; SQL prod entregado al PO para GO explícito antes del apply.

---

## 1. Decisiones del PO (resueltas 2026-12-01)

Las 7 preguntas abiertas de §5 del doc de factibilidad se resolvieron así:

| # | Pregunta | Decisión |
|---|---|---|
| 1 | URL de ficha tienda | `/proveedor/[id]` con layout condicional por `tipo_perfil IN ('tienda','ambos')` (v2 post-rechazo — ver §9 Historial) |
| 2 | Dropdown Home | Reemplazado por **SLIDER-CATEGORIAS** (PR #261) — tiendas entra como chip en el slider |
| 3 | Reseñas tienda | **NO** en MVP. Diferir hasta volumen ≥20 tiendas aprobadas |
| 4 | Trust badge | Misma verificación (`verificacion_estado`) con checklist flexible admin |
| 5 | Mapa en ficha | **SÍ** — con `tienda_lat` + `tienda_lng` nullable. Leaflet + Nominatim ya en bundle + CSP |
| 6 | Categorías iniciales | 5 (alimento, accesorios, higiene, juguetes, general) |
| 7 | Convergencia con lugares petfriendly | **Separados**. Tienda ofrece producto; lugar acepta mascota |

## 2. Modalidad online D (decisión PO 2026-12-01)

El modelo de tienda contempla 2 dimensiones independientes:

- **`tipo_perfil`** (nueva columna v2): `servicios` | `tienda` | `ambos`. Describe el **modo de uso** del proveedor. Default `servicios` → flow histórico non-breaking.
- **`tienda_tipo`** (solo para `tipo_perfil IN ('tienda','ambos')`): `fisica` | `virtual` | `ambas`. Describe la **modalidad de operación** de la tienda.

Modalidades:
- **`tienda_tipo='fisica'`**: local físico con dirección + horario. CTA primario: ver ubicación + contactar WhatsApp.
- **`tienda_tipo='virtual'`**: solo online. CTA primario: `tienda_sitio_web` (link externo) + dispara GA4 event `tienda_cta_external_click`. Muestra `tienda_zona_despacho[]` ("Despacho en: Providencia, Ñuñoa, Las Condes…").
- **`tienda_tipo='ambas'`**: ambas formas de contacto. Ficha muestra dirección + horario + CTA externa.

El `tienda_sitio_web` sirve de CTA externa tanto en virtual como en ambas; dispara el mismo evento GA4 al click.

**`tipo_entidad` sigue intacto** (persona_natural | empresa) — describe la **figura legal** del proveedor. Una tienda típica usa `tipo_entidad='empresa'`, pero una tienda pequeña puede ser `tipo_entidad='persona_natural'`. Las dos dimensiones son ortogonales.

## 3. SQL v2 — verificado en staging 2026-12-01 con smoke real

Migration file: `migrations/20261201_tiendas_directorio_opcion_a.sql` (v2 post-rechazo).

**Aplicada en staging** (`jmtadvdkicyylcwjcmcl`) con resultado:

| Verificación | Esperado | Real |
|---|---|---|
| Columna `tipo_perfil` + CHECK whitelist | 1 | **1** ✅ |
| Columnas `tienda_*` en `proveedores` | 7 | **7** ✅ |
| Seed `categorias_tienda` | 5 filas | **5** ✅ |
| Policies RLS | 3 | **3** ✅ |
| Indexes (`tipo_perfil` parcial + `zona_despacho` GIN) | 2 | **2** ✅ |
| Vista `proveedores_publicos` con columnas nuevas | 4 | **4** ✅ |
| GRANTs tabla (2 tablas × 3 roles) | 6 | **6** ✅ |

**Smoke real adicional** (post-regla P6.3): INSERT 3 proveedores `tipo_perfil='tienda'` con variantes física/virtual/mixta + 6 vínculos categoría. SELECT como `anon` via `proveedores_publicos` → 3 tiendas con dirección/sitio_web/zona_despacho correctos. SELECT como `authenticated` con `set_config('request.jwt.claims')` del dueño → RLS "Owner full access" filtra a 1 row (el propio). DELETE FROM `auth.users` → cascade: 0 rows restantes en 3 tablas verificadas.

**Bloque prod para GO del PO**: el SQL exacto está en `migrations/20261201_tiendas_directorio_opcion_a.sql` (BEGIN/COMMIT + verificación final). El bloque es idempotente + rollback incluido.

## 4. PRs y dependencias

| PR | Depende de SQL prod? | Scope | Estimación |
|---|---|---|---|
| **A — `tiendas-plan`** (este) | NO | Plan + migration file + types base `lib/types/tienda.ts` (declarativo puro) | 1h ✅ en curso |
| **B — `tiendas-ui-base`** | NO | `TiendaCard.tsx` + `TiendaFichaView.tsx` con props mockables (cero fetch de BD). Storybook-style para GO visual del PO | 2-3h |
| C — `tiendas-wizard` | **SÍ** | Signup wizard fork "¿eres tienda?" | 3-4h |
| D — `tiendas-explorar` | **SÍ** | Chip Tiendas en /explorar + fetch separado + filtros | 2-3h |
| E — `tiendas-ficha` | **SÍ** | `/proveedor/[id]` layout condicional + mapa Leaflet | 2-3h |
| F — `tiendas-admin` | **SÍ** | Edit modal admin con campos tienda + métricas | 1-2h |
| G — `tiendas-seo` | **SÍ** | Landings `/tiendas` + `/tiendas/[comuna]` SSG + sitemap + spec e2e + capturas | 2-3h |

**Total**: ~14-21h con modalidad D incluida.

**Orden de ejecución**:
1. PR A (este) — lleva al main sin SQL. Autónomo CI verde.
2. PR B — autónomo CI verde. Entrega capturas del UI base para GO visual del PO antes de PR C.
3. SQL prod aplicado por PO (acta P5 separada).
4. PRs C → D → E → F → G secuenciales con merge autónomo CI verde.

## 5. Types base — `lib/types/tienda.ts`

Declaración TS para el modelo. Cero dependencia de BD; usable en mocks + componentes antes del apply SQL.

```ts
export type TipoPerfil = 'servicios' | 'tienda' | 'ambos';
export type TiendaTipo = 'fisica' | 'virtual' | 'ambas';

export interface TiendaData {
    id: string;
    nombre_publico: string | null;
    logo?: string | null;
    bio?: string | null;
    comuna?: string | null;
    tipo_perfil: TipoPerfil;
    tienda_tipo: TiendaTipo;
    tienda_direccion?: string | null;
    tienda_horario?: Record<string, string> | null;
    tienda_sitio_web?: string | null;
    tienda_zona_despacho?: string[] | null;
    tienda_lat?: number | null;
    tienda_lng?: number | null;
    categorias_tienda?: Array<{ slug: string; nombre: string }>;
    verificacion_estado?: 'sin_enviar' | 'pendiente' | 'aprobado' | 'rechazado';
}

export function esTienda(tipoPerfil: string | null | undefined): boolean {
    return tipoPerfil === 'tienda' || tipoPerfil === 'ambos';
}

export function ofreceServicios(tipoPerfil: string | null | undefined): boolean {
    return tipoPerfil === 'servicios' || tipoPerfil === 'ambos';
}
```

## 6. GA4 event — `tienda_cta_external_click`

Al click del CTA externo (`tienda_sitio_web`) en la ficha, disparar vía `trackEvent()` existente:

```ts
trackEvent('tienda_cta_external_click', {
    tienda_id: id,
    tienda_tipo,
    destino: new URL(sitioWeb).hostname,
});
```

Implementación en PR E (ficha). `destino` normalizado al hostname para agrupar en GA4 (sin query params).

## 7. SQL prod — bloque para GO PO

**Patrón snapshot/apply/verify/rollback** (como funerarios 2026-12-01).

```sql
-- =============================================================================
-- TIENDAS OPCIÓN A — SQL PROD (ejecutar como `postgres` en SQL Editor Studio)
-- =============================================================================

-- SNAPSHOT (verificar estado pre-apply)
SELECT 'pre_columns_tienda' as metric, COUNT(*)::text as valor
  FROM information_schema.columns
 WHERE table_schema='public' AND table_name='proveedores' AND column_name LIKE 'tienda_%';
-- Esperado pre-apply: 0

SELECT 'pre_categorias_tienda_exists' as metric,
       (CASE WHEN EXISTS(SELECT 1 FROM information_schema.tables
                          WHERE table_schema='public' AND table_name='categorias_tienda')
             THEN 'true' ELSE 'false' END) as valor;
-- Esperado pre-apply: false

-- APPLY (copia el contenido de migrations/20261201_tiendas_directorio_opcion_a.sql)
-- [bloque de 90 líneas — consultar archivo adjunto en PR]

-- VERIFY (misma matriz que staging validó):
SELECT 'post_columns_tienda' as metric, COUNT(*)::text as valor
  FROM information_schema.columns
 WHERE table_schema='public' AND table_name='proveedores' AND column_name LIKE 'tienda_%';
-- Esperado: 7

SELECT 'post_seed' as metric, COUNT(*)::text as valor FROM public.categorias_tienda;
-- Esperado: 5

SELECT 'post_policies' as metric, COUNT(*)::text as valor
  FROM pg_policies
 WHERE schemaname='public'
   AND tablename IN ('categorias_tienda','proveedor_categoria_tienda');
-- Esperado: 3

SELECT 'post_indexes' as metric, COUNT(*)::text as valor
  FROM pg_indexes
 WHERE schemaname='public'
   AND indexname IN ('idx_proveedores_tipo_entidad_estado','idx_proveedores_tienda_zona_despacho_gin');
-- Esperado: 2

SELECT 'post_check' as metric, COUNT(*)::text as valor
  FROM pg_constraint WHERE conname='proveedores_tienda_tipo_check';
-- Esperado: 1

-- ROLLBACK (si algo sale mal; ejecutar como `postgres`):
--   DROP TABLE IF EXISTS public.proveedor_categoria_tienda;
--   DROP TABLE IF EXISTS public.categorias_tienda;
--   DROP INDEX IF EXISTS public.idx_proveedores_tipo_entidad_estado;
--   DROP INDEX IF EXISTS public.idx_proveedores_tienda_zona_despacho_gin;
--   ALTER TABLE public.proveedores
--     DROP COLUMN IF EXISTS tienda_direccion,
--     DROP COLUMN IF EXISTS tienda_horario,
--     DROP COLUMN IF EXISTS tienda_sitio_web,
--     DROP COLUMN IF EXISTS tienda_tipo,
--     DROP COLUMN IF EXISTS tienda_zona_despacho,
--     DROP COLUMN IF EXISTS tienda_lat,
--     DROP COLUMN IF EXISTS tienda_lng,
--     DROP CONSTRAINT IF EXISTS proveedores_tienda_tipo_check;
```

## 8. Siguiente acción

1. **PR A merge** tras CI verde del rediseño v2 (migration file + plan + types ajustados).
2. **PR B `tiendas-ui`** (TiendaCard + TiendaFichaView mockables) local sin push hasta cola CI.
3. **Telegram urgency=decision** al PO con bloque SQL v2 + evidencia smoke real.
4. PO aplica en Studio + confirma verify matrix → acta en `docs/bitacora/incidentes-20261201.md`.
5. Arranque PRs C-G secuencial post-apply.

## 10. Wizard — aviso explícito de privacidad (REQUISITO del PR tiendas-wizard)

**El aviso NO es deuda. Es requisito del PR del wizard de Tiendas. Sin ese texto, el wizard no se mezcla.** (Decisión PO 2026-12-01 PM — review Tiendas v2 item 2.)

El formulario de alta de tienda debe **avisar explícitamente** al dueño en el paso donde captura `tienda_direccion` + `tienda_lat/lng`:

- La **dirección completa** aparece en la ficha pública + en `/explorar` card.
- La **ubicación en el mapa** (lat/lng sin redondear) es pública para el pin en la ficha.
- A diferencia del flow `tipo_perfil='servicios'` (donde `lat/lng` se redondean a 2 decimales en `proveedores_publicos` para preservar privacidad del domicilio del profesional), las tiendas se exponen con **precisión completa** — correcto para local comercial, pero requiere consentimiento explícito.

Copy mínimo requerido en el step correspondiente:

> "Al publicar tu tienda, su **dirección exacta** y **ubicación en el mapa** aparecerán en Pawnecta. Esto es diferente a un proveedor de servicios, donde la ubicación se muestra aproximada."

**Criterio de merge del PR tiendas-wizard** (para el reviewer / auditor):
- [ ] Copy anterior (o equivalente que afirme ambas cosas: dirección exacta + ubicación mapa) visible en el step del wizard.
- [ ] Captura desktop + 360x640 del step mostrando el aviso adjunta al PR.
- [ ] Spec e2e opcional que valide la presencia textual del copy.

Sin estos tres ítems, el PR tiendas-wizard NO se mergea.

---

## 9. Historial — v1 rechazado + rediseño v2

### v1 (2026-12-01 AM, rechazada por el PO)

Usaba `tipo_entidad='tienda'` en el índice parcial sin modificar el CHECK existente (`tipo_entidad IN ('persona_natural','empresa')`). El bloque habría aplicado sin error — pero el primer INSERT real de una tienda con `tipo_entidad='tienda'` habría reventado con `23514 check_violation`.

**La verificación en staging no lo detectó porque solo contó columnas/policies/indexes — no intentó un INSERT real.** Staging y prod tienen el mismo CHECK → el error era de verificación, no divergencia de esquema.

Regla permanente que originó esto: **P6.3** en CLAUDE.md — SQL prod requiere escritura real del caso de uso en staging + comparación de esquema contra prod.

### v2 (2026-12-01 PM, aplicada en staging)

- Columna nueva `tipo_perfil text NOT NULL DEFAULT 'servicios' CHECK IN ('servicios','tienda','ambos')` separada de `tipo_entidad`.
- Índice parcial usa `tipo_perfil IN ('tienda','ambos')`.
- Cubre "negocio tienda que además ofrece servicios" via `tipo_perfil='ambos'`.
- Vista `proveedores_publicos` extendida con las 8 columnas nuevas.
- GRANTs permissive + RLS strict (patrón `categorias_servicio`).
- BEGIN/COMMIT + verificación final + rollback incluido.
- Smoke real staging: insert 3 tiendas + lectura anon/dueño + delete cascade. Evidencia en acta.
