# Sprint EMAILS-UNSUBSCRIBE-UNIFIED — plan short (docs-only)

**Trigger**: dispatch PO 2026-11-27 — preparar plan corto con aterrizaje cuando PO lo apruebe.

**Origen de la deuda**: identificada en `docs/sprints/proveedor-perfil-nudge-plan.md:226` como deuda compartida de compliance. El sprint `PROVEEDOR-PERFIL-NUDGE-7D` cubrió solo nudges (`/api/unsubscribe` + `nudge_opt_out` en `proveedores`); el resto de emails transaccionales/marketing sigue sin opt-out del user → gap compliance LPDP Chile.

**Urgencia**: media. Ley 21.096 (envío spam) + Ley 21.719 (vigencia 2026-12-01) exigen opción de desuscripción clara en correos de **marketing**. Los **transaccionales** (confirmación reserva, nuevo mensaje, aprobación cuenta) están exentos.

## Inventario de los 13 templates vigentes

Clasificación por naturaleza (transaccional vs marketing/notificación):

| Template | Naturaleza | ¿Requiere unsubscribe LPDP? | Header `List-Unsubscribe` RFC 2369 |
|---|---|---|---|
| `WelcomeEmail.tsx` | transaccional | NO | opcional |
| `AprobacionProveedorEmail.tsx` | transaccional | NO | opcional |
| `RechazoProveedorEmail.tsx` | transaccional | NO | opcional |
| `NuevoProveedorPendienteEmail.tsx` | admin-internal | NO | n/a |
| `AgendamientoProveedorEmail.tsx` | transaccional | NO | opcional |
| `AgendamientoTutorEmail.tsx` | transaccional | NO | opcional |
| `AgendamientoCancelacionTutorEmail.tsx` | transaccional | NO | opcional |
| `ReservaConfirmadaTutorEmail.tsx` | transaccional | NO | opcional |
| `RecordatorioReservaEmail.tsx` | semi-transaccional | **SÍ, suave** | **SÍ** |
| `NewMessageEmail.tsx` | notificación | **SÍ** | **SÍ** |
| `NewEvaluationEmail.tsx` | notificación | **SÍ** | **SÍ** |
| `InvitacionResenaEmail.tsx` | marketing-suave | **SÍ** | **SÍ** |
| `NudgePerfilEmail.tsx` | marketing-suave | SÍ (YA cubierto) | **SÍ** (falta agregar) |

**Conclusión**: 5 templates requieren opt-out visible al pie del body + `List-Unsubscribe` header; 1 (nudge) ya lo tiene, 4 por agregar. Transaccionales puros (8) pueden tener opt-out cosmético pero no es exigencia legal.

## Arquitectura propuesta

### Opción A — expandir el esquema actual (nudge_opt_out) a múltiples flags

- Agregar columnas `proveedores.<campo>_opt_out BOOLEAN DEFAULT false` para cada categoría (`mensajes_opt_out`, `resenas_opt_out`, `invitacion_resenas_opt_out`, `recordatorios_opt_out`).
- idem para `usuarios_buscadores` (tutor).
- `/api/unsubscribe` expandido con query param `c=<category>`.

**Trade-off**: simple, cero schema nuevo. Pero escala pobre (cada categoría nueva = columna nueva en 2 tablas), no separa semánticamente, hard scope.

### Opción B — tabla dedicada `email_opt_outs`

```sql
CREATE TABLE email_opt_outs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL,            -- 'nudges' | 'mensajes' | 'resenas' | 'invitaciones' | 'recordatorios' | 'all'
  opted_out_at timestamptz DEFAULT now(),
  source text,                        -- 'email_link' | 'settings_ui' | 'admin_manual'
  UNIQUE (auth_user_id, category)
);
CREATE INDEX idx_email_opt_outs_user ON email_opt_outs(auth_user_id);
```

Helper `hasOptedOut(authUserId, category)`: `SELECT 1 FROM email_opt_outs WHERE auth_user_id=? AND category IN (?,'all')`. Antes de cada send(), el cron consulta este helper + skips si opt-out.

**Trade-off**: clean schema, escala bien, categoría nueva = 0 cambios de schema. Query extra por envío (cacheable). Match con GDPR patterns industry.

### Mi recomendación

**Opción B**. Costo marginal del query extra es trivial (indexado por user), ganancia estructural considerable cuando escalemos a más tipos de email (marketing, encuestas, notifs push post-email).

## Scope por fase

### Fase 1 — Backend (~6h código + migration)

1. **Migration** `migrations/<fecha>_email_opt_outs_table.sql`: crea tabla + índice + RLS policies.
2. **Lib helper** `lib/emailOptOuts.ts` con `hasOptedOut()` + `recordOptOut()` + `recordOptIn()`.
3. **Endpoint `/api/unsubscribe` generalizado**: `GET /api/unsubscribe?u=<id>&t=<token>&c=<category>` — token sigue HMAC-SHA256 pero firma `(authUserId + category)` en vez de solo `authUserId`. Backward-compat: si `c` falta, default = `nudges` + opt-out en `proveedores.nudge_opt_out` (legacy) **durante ventana de 90 días**, luego deprecated.
4. **Endpoint `/api/me/email-preferences`**: GET + POST para que el user gestione preferencias desde su UI (bonus — no bloquea).
5. **Ajuste `lib/unsubscribeToken.ts`**: firma payload con category + TTL (reusa H2 TTL 30d del sprint `unsubscribe-token-ttl`).

### Fase 2 — Templates (~2h código)

1. Agregar al footer de los 4 templates que requieren LPDP (`RecordatorioReservaEmail`, `NewMessageEmail`, `NewEvaluationEmail`, `InvitacionResenaEmail`): link "No deseo recibir más <categoría>" con `?u=<id>&t=<token>&c=<category>` + copy.
2. Agregar header `List-Unsubscribe` (RFC 2369) en los envíos vía `lib/resend.ts` wrapper. Formato: `<mailto:unsubscribe@send.pawnecta.com?subject=unsubscribe&body=<token>>, <https://pawnecta.com/api/unsubscribe?u=...&t=...>`.
3. Shared footer component `components/Emails/_shared/UnsubscribeFooter.tsx` reusable entre los 4 templates.

### Fase 3 — Caller sites (~2h código)

1. Cada endpoint/cron que envía los 4 emails sensibles: antes del `send()`, `if (await hasOptedOut(userId, category)) return { skipped: true, reason: 'opted_out' };`
   - `pages/api/notifications/notify-message.ts` (NewMessageEmail).
   - `pages/api/notifications/notify-evaluation.ts` (NewEvaluationEmail).
   - `pages/api/cron/recordatorio-reserva.ts` (RecordatorioReservaEmail).
   - `pages/api/cron/invitacion-resenas.ts` (InvitacionResenaEmail).
   - `pages/api/cron/recordatorio-onboarding.ts` (NudgePerfilEmail — ya cubierto por legacy `nudge_opt_out`, migrar query).

### Fase 4 — Settings UI (~3h código + diseño)

Panel `/usuario/preferencias-email` + `/proveedor/preferencias-email` con 5 toggles (uno por categoría). GET/POST al endpoint de la Fase 1.4.

### Fase 5 — Migration + cleanup (~1h)

1. Migrate `proveedores.nudge_opt_out = true` → `INSERT INTO email_opt_outs (auth_user_id, category, source)` pre-existing opt-outs.
2. Deprecate `nudge_opt_out` tras ventana compat 90d.
3. Legacy endpoint rechaza requests sin `c` tras la ventana.

**Total**: ~14-16h entre backend + templates + callers + UI + migration. Dividible en 2 PRs:
- PR 1 (core): Fases 1 + 2 + 3 (backend + templates + caller sites) — compliance mínima.
- PR 2 (ux + cleanup): Fases 4 + 5 (settings UI + migration cleanup) — post-launch.

## Decisión PO 2026-11-27 (confirmada)

- **Esquema**: Opción B (tabla `email_opt_outs`) con `List-Unsubscribe` header RFC 2369 en los 4 templates.
- **Timing**: el sitio ya está lanzado y esos correos ya salen — **no existe pre/post-launch**, entra en la cola normal después de Servicios funerarios.
- **Migración de datos**: migrar los opt-outs existentes de `proveedores.nudge_opt_out = true` a filas de `email_opt_outs (category='nudges')` **sin perder ninguno**. SQL de migración incluido en §SQL producción abajo.

## SQL producción listo para el PO

**Proyecto**: Supabase prod `ouezpeeiwjwawauidrqq`.
**Ambiente**: Supabase Studio → SQL Editor (rol `postgres` default).

### Bloque principal — DDL + migración de datos existentes + verificación

```sql
-- =========================================================================
-- Sprint EMAILS-UNSUBSCRIBE-UNIFIED (fecha TBD por PO, post-funerarios)
-- Crea tabla email_opt_outs + migra opt-outs existentes de nudge_opt_out.
-- Idempotente: si ya existe, no re-crea; si ya migró, no re-inserta (UNIQUE).
-- =========================================================================

BEGIN;

-- Fase A — Snapshot pre-apply (evidencia P5)
SELECT 'PRE-APPLY · count opt-outs legacy nudge' AS fase,
       COUNT(*) AS total
FROM public.proveedores
WHERE COALESCE(nudge_opt_out, false) = true;

SELECT 'PRE-APPLY · tabla email_opt_outs existe?' AS fase,
       EXISTS(SELECT 1 FROM information_schema.tables
              WHERE table_schema='public' AND table_name='email_opt_outs') AS existe;

-- Fase B — DDL tabla
CREATE TABLE IF NOT EXISTS public.email_opt_outs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL,                     -- 'nudges' | 'mensajes' | 'resenas' | 'invitaciones' | 'recordatorios' | 'all'
  opted_out_at timestamptz NOT NULL DEFAULT now(),
  source text,                                -- 'email_link' | 'settings_ui' | 'admin_manual' | 'migration_legacy'
  CONSTRAINT email_opt_outs_user_cat_unique UNIQUE (auth_user_id, category),
  CONSTRAINT email_opt_outs_category_check CHECK (category IN
    ('nudges','mensajes','resenas','invitaciones','recordatorios','all'))
);
CREATE INDEX IF NOT EXISTS idx_email_opt_outs_user ON public.email_opt_outs(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_email_opt_outs_category ON public.email_opt_outs(category);

-- Fase C — RLS
ALTER TABLE public.email_opt_outs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS email_opt_outs_select_own ON public.email_opt_outs;
CREATE POLICY email_opt_outs_select_own ON public.email_opt_outs
  FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS email_opt_outs_insert_own ON public.email_opt_outs;
CREATE POLICY email_opt_outs_insert_own ON public.email_opt_outs
  FOR INSERT TO authenticated
  WITH CHECK (auth_user_id = auth.uid());

DROP POLICY IF EXISTS email_opt_outs_delete_own ON public.email_opt_outs;
CREATE POLICY email_opt_outs_delete_own ON public.email_opt_outs
  FOR DELETE TO authenticated
  USING (auth_user_id = auth.uid());

-- service_role bypass RLS — reserved for /api/unsubscribe (no auth) + /api/me/email-preferences.

-- Fase D — Migración de datos legacy (idempotente por UNIQUE constraint)
WITH legacy AS (
  SELECT p.auth_user_id
  FROM public.proveedores p
  WHERE COALESCE(p.nudge_opt_out, false) = true
    AND p.auth_user_id IS NOT NULL
)
INSERT INTO public.email_opt_outs (auth_user_id, category, source)
SELECT l.auth_user_id, 'nudges', 'migration_legacy'
FROM legacy l
ON CONFLICT (auth_user_id, category) DO NOTHING
RETURNING 'MIGRATED' AS fase, auth_user_id, category, source;

-- Fase E — Verificación: count migrados === count legacy
SELECT 'POST-APPLY · count migrados' AS fase,
       COUNT(*) AS migrados
FROM public.email_opt_outs
WHERE source = 'migration_legacy' AND category = 'nudges';

SELECT 'POST-APPLY · diff legacy vs migrados (debe ser 0)' AS fase,
       (SELECT COUNT(*) FROM public.proveedores WHERE COALESCE(nudge_opt_out, false) = true AND auth_user_id IS NOT NULL)
       -
       (SELECT COUNT(*) FROM public.email_opt_outs WHERE source = 'migration_legacy' AND category = 'nudges')
       AS diff;

COMMIT;
```

### Criterios de éxito

- Fase A retorna N = count de opt-outs legacy (dato de referencia).
- Fase D retorna N filas insertadas (o 0 si re-ejecutado y ya migradas).
- Fase E: `migrados === N` del snapshot + `diff === 0`.

Si `diff > 0` → algún `auth_user_id` NULL en `proveedores.nudge_opt_out=true` bloqueó la migración → investigar manual, NO re-run ciego.

### Rollback

```sql
BEGIN;

-- Fase R1 — Snapshot pre-rollback
SELECT 'PRE-ROLLBACK · filas a borrar' AS fase, COUNT(*)
FROM public.email_opt_outs;

-- Fase R2 — Borrar tabla completa (opcional si se quiere rollback total)
DROP TABLE IF EXISTS public.email_opt_outs;

COMMIT;
```

**Nota**: rollback total borra opt-outs nuevos que users agregaron post-apply. Si hay actividad, rollback destructivo. Preferir dejar la tabla + unused code paths hasta que haya decisión estratégica.

### Deprecation futura de `proveedores.nudge_opt_out`

**NO borrar** la columna en el mismo PR. La ventana compat 90 días (mantener ambas fuentes de verdad) permite rollback sin perder data. Sprint de cleanup posterior:

```sql
-- 90 días después (sprint futuro):
ALTER TABLE public.proveedores DROP COLUMN IF EXISTS nudge_opt_out;
```

Previo verificar: cero código productivo lee `nudge_opt_out` directo (todo via `hasOptedOut()` helper).

## Cola PR

Branch `emails-unsub-u` (14 chars ✓). Detrás de: #242 (merged), #240 (en CI), cookie-banner-mob, Servicios funerarios (plan hoy, impl mañana). PR #247 + H2 unsubscribe TTL + admin-sidebar-b van antes también.
