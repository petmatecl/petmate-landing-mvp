# Fix B — Email de reactivación para proveedores estancados · plan corto

**Fecha**: 2026-12-03.
**Scope**: ítem #6 Bloque C plan nocturno PO 2026-12-02 (Fix B "reactivation email, code behind off flag, SQL P6.3, dryRun with count, NOT lit").
**Written for**: el PO (Aldo). Doc de decisión + draft ejecutable antes de ignición.

---

## 1. Diagnóstico — por qué necesitamos este email

Pool identificado en el histórico (ver BACKLOG § sprint badge-f1 + bitácora 02-12):

- Proveedores aprobados (`estado = 'aprobado'`) sin servicios publicados activos (`servicios_publicados.activo = true`) tras 30+ días desde signup.
- Los 7 proveedores legacy del sprint badge-f1 + similares.
- Perfil ya recibieron el stream estándar de `recordatorio-onboarding` (día 3, 7, 14 — ver `pages/api/cron/recordatorio-onboarding.ts`), pero siguieron sin publicar.

Hipótesis: fricción histórica (sala de espera F1 pre-badge-f1, dudas producto) los sacó del funnel. Email de reactivación con copy fresco + CTA directo al editor de servicios puede recuperar una fracción.

**Precondiciones de este Fix B** (regla PO del plan nocturno):
- Flag `NEXT_PUBLIC_REACTIVACION_EMAIL_ENABLED` default `false`. Cero envío real sin GO.
- SQL P6.3 draft entregado al PO para ejecutar dryRun + contar target users antes de encender.
- Copy: tuteo estricto (CLAUDE.md), cero emojis, invite explícito a "publica tu primer servicio" con link directo.

## 2. Alcance (implementación, no incluida en este doc)

Este doc entrega el plan + drafts. La implementación va en PR separado con GO explícito PO.

### 2a. Template React Email nuevo

`components/Emails/ReactivacionProveedorEmail.tsx`. Patrón mismo que los 11 templates existentes (ver `components/Emails/`). Props mínimos:
- `nombre: string` (del proveedor).
- `ctaUrl: string` (URL al editor de servicios).

**Copy draft** (tuteo, cero emojis, cero jerga):

> **Asunto**: Pawnecta — ¿Te ayudamos a publicar tu primer servicio?
>
> **Preview text**: Tu cuenta está activa y lista. Falta solo tu primer servicio para que tutores de Chile puedan conocerte.
>
> **Body**:
> Hola {nombre},
>
> Vimos que creaste tu cuenta en Pawnecta hace un tiempo y aún no publicaste tu primer servicio. Queremos acompañarte en ese paso.
>
> Tu cuenta ya está activa. Lo único que falta es tu primer servicio para que los tutores de tu comuna puedan encontrarte y contactarte.
>
> [Publica tu primer servicio] ← CTA primario botón, href={ctaUrl}
>
> Si tienes dudas sobre qué datos incluir, mira [ejemplos reales de servicios publicados](https://www.pawnecta.com/explorar).
>
> Si decides no continuar con Pawnecta, puedes dejar de recibir estos recordatorios desde el link del final de este email.
>
> Nos vemos,
> Equipo Pawnecta

**Footer legal**: reusar el footer común de templates existentes (unsubscribe + contacto + dirección legal).

**Verificación pre-envío real**: render del template en staging con el helper `scripts/render-emails-diff.ts` (ya existe) para validar look mobile + desktop + spam score con mail-tester.com.

### 2b. Endpoint cron + feature flag

`pages/api/cron/reactivacion-proveedores.ts` nuevo. Patrón idéntico a `recordatorio-onboarding.ts`:

```ts
// Gate flag al tope del handler:
const enabled = process.env.NEXT_PUBLIC_REACTIVACION_EMAIL_ENABLED === 'true';
if (!enabled) {
    return res.status(200).json({
        skipped: true,
        reason: 'flag_off',
        env: process.env.NEXT_PUBLIC_VERCEL_ENV || 'unknown',
    });
}

// skipIfNonProd igual que los demás crons.
const skipResp = skipIfNonProd(res);
if (skipResp) return skipResp;

// Guard validateCronRequest + withCronRun (sprint cron-health + cron-runs).
// Query target users (SQL de la sección 4).
// dryRun flag: ?dryRun=1 cuenta sin enviar.
// Si !dryRun: por cada proveedor del pool, fire Resend send + log cron_runs.
```

**Gates**:
- `NEXT_PUBLIC_REACTIVACION_EMAIL_ENABLED !== 'true'` → cero envío.
- `?dryRun=1` → solo cuenta.
- `skipIfNonProd` → cero envío en staging/preview.
- `validateCronRequest` → CRON_SECRET header (regla permanent).

**Schedule en vercel.json**: NO agregar schedule hasta GO explícito PO. El endpoint queda invocable solo por `workflow_dispatch` o curl manual con el secret durante dryRun.

### 2c. Tabla `email_opt_outs` (ya existe)

Reusar la tabla del sprint EMAILS-UNSUBSCRIBE-UNIFIED (mergeado 2026-12-01). Pre-fetch de los users opt-out antes del envío + filtrado inline del pool:

```ts
const { data: optOuts } = await supabaseAdmin
    .from('email_opt_outs')
    .select('user_id')
    .eq('category', 'reactivacion');  // nueva category — ver 2d
const optOutSet = new Set((optOuts ?? []).map(r => r.user_id));
// filtrar pool excluyendo optOutSet.
```

### 2d. Category `reactivacion` en `email_opt_outs`

Agregar la category en el enum / check constraint si existe. Verificar schema:

```sql
-- Cómo está definido hoy el campo category?
SELECT column_name, data_type, column_default, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public' AND table_name = 'email_opt_outs' AND column_name = 'category';

-- Y las categories permitidas (si hay CHECK constraint):
SELECT conname, pg_get_constraintdef(oid)
  FROM pg_constraint
 WHERE conrelid = 'public.email_opt_outs'::regclass AND contype = 'c';
```

Si hay CHECK con whitelist → migration ALTER para sumar `'reactivacion'`. Si es texto libre → cero migration necesaria.

## 3. SQL P6.3 draft para dryRun (ejecución PO en prod, solo SELECT)

**Verificación previa obligatoria** (regla P6):

```sql
-- Confirmar columnas usadas en el query target + tipos esperados.
SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND table_name = 'proveedores'
   AND column_name IN ('id', 'auth_user_id', 'nombre', 'email', 'estado', 'created_at',
                       'email_onboarding_at', 'nudge_count', 'motivo_suspension')
 ORDER BY column_name;

SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND table_name = 'servicios_publicados'
   AND column_name IN ('proveedor_id', 'activo')
 ORDER BY column_name;
```

**Query de target (count del pool, solo SELECT, cero envío)**:

```sql
-- Pool target: proveedores aprobados, 30+ días desde signup, sin servicios
-- activos, sin opt-out de reactivacion, con email válido.
WITH prov_con_servicio_activo AS (
  SELECT DISTINCT proveedor_id
    FROM public.servicios_publicados
   WHERE activo = true
),
opt_outs AS (
  SELECT user_id
    FROM public.email_opt_outs
   WHERE category = 'reactivacion'
)
SELECT COUNT(*) AS pool_count,
       COUNT(*) FILTER (WHERE created_at < NOW() - INTERVAL '90 days') AS pool_90d,
       COUNT(*) FILTER (WHERE created_at < NOW() - INTERVAL '180 days') AS pool_180d
  FROM public.proveedores p
 WHERE estado = 'aprobado'
   AND email IS NOT NULL
   AND email <> ''
   AND created_at < NOW() - INTERVAL '30 days'
   AND id NOT IN (SELECT proveedor_id FROM prov_con_servicio_activo WHERE proveedor_id IS NOT NULL)
   AND auth_user_id NOT IN (SELECT user_id FROM opt_outs WHERE user_id IS NOT NULL);
```

**Decisión PO esperada**:
- ¿Cuál cohort primero? 90d o 180d? (Trade-off: 90d mayor volumen + riesgo spam; 180d menor volumen + señal "legacy puro").
- Tope por run: 50? 100? Sin tope?
- Cadencia: 1 run único o cron semanal?

**Query de lista (sample primeros 5 del pool, con prefijos de ID para audit sin PII)**:

```sql
-- Sample primeros 5 del pool con ID prefix (sin email en claro ni nombre).
WITH prov_con_servicio_activo AS (
  SELECT DISTINCT proveedor_id FROM public.servicios_publicados WHERE activo = true
),
opt_outs AS (
  SELECT user_id FROM public.email_opt_outs WHERE category = 'reactivacion'
)
SELECT SUBSTRING(p.id::text FROM 1 FOR 8) AS id_prefix,
       SUBSTRING(p.auth_user_id::text FROM 1 FOR 8) AS auth_prefix,
       p.created_at::date AS signup_date,
       EXTRACT(DAY FROM NOW() - p.created_at)::int AS dias_desde_signup,
       p.nudge_count,
       p.email_onboarding_at IS NOT NULL AS welcome_recibido
  FROM public.proveedores p
 WHERE estado = 'aprobado'
   AND email IS NOT NULL AND email <> ''
   AND created_at < NOW() - INTERVAL '30 days'
   AND id NOT IN (SELECT proveedor_id FROM prov_con_servicio_activo WHERE proveedor_id IS NOT NULL)
   AND auth_user_id NOT IN (SELECT user_id FROM opt_outs WHERE user_id IS NOT NULL)
 ORDER BY p.created_at ASC
 LIMIT 5;
```

Cero PII — solo prefix 8-char + fechas + counts. Mismo patrón de los smokes anteriores del repo.

## 4. DryRun del endpoint (post-implementación, con flag OFF todavía)

Después del merge del PR con el código tras flag off:

```bash
# En prod, flag off por default — endpoint retorna skipped.
curl -s -H "x-cron-secret: $CRON_SECRET" \
  "https://www.pawnecta.com/api/cron/reactivacion-proveedores?dryRun=1"
# Expected: {skipped: true, reason: 'flag_off'}
```

Para dryRun con el flag ON temporal:
1. PO setea `NEXT_PUBLIC_REACTIVACION_EMAIL_ENABLED=true` en Vercel (Preview scope, NO prod todavía).
2. Rebuild preview.
3. Curl el endpoint del preview con `?dryRun=1` → response incluye `{pool_count, pool_sample: [prefixes], envio_dryrun: true}`.
4. PO revisa count vs el SQL manual → confirman que el endpoint cuenta lo mismo.
5. Desactiva flag en preview + merge a prod con flag off.

## 5. Ignición (después de dryRun verde del PO)

1. PO ejecuta SQL de la sección 3 en prod SQL Editor → obtiene `pool_count`.
2. Si el count es razonable (ej. 10-30 proveedores), setea `NEXT_PUBLIC_REACTIVACION_EMAIL_ENABLED=true` en Vercel (Production).
3. Rebuild prod.
4. Primer run manual con `curl -s -H "x-cron-secret: $CRON_SECRET" "https://www.pawnecta.com/api/cron/reactivacion-proveedores?dryRun=1"` → confirma count.
5. Si OK, re-ejecuta sin `?dryRun=1` → envía.
6. PO verifica Resend dashboard delivered + Sentry sin errors.
7. Opcional: agregar schedule en `vercel.json` para cron semanal, o dejar como invocación única.

## 6. Decisiones pendientes del PO antes de arrancar implementación

1. **Cohort**: ¿90d o 180d como primer target?
2. **Tope por run**: ¿cap máximo de emails por ejecución? Sugerido 50 para control inicial.
3. **Confirmar copy** del template (sección 2a) — tuteo, sin emojis, link directo. ¿Ajustes?
4. **Scheduler**: ¿run único o cron semanal? Si semanal, día + hora?
5. **Scope de reintento**: si un user ya recibió reactivación y no respondió, ¿recibe de nuevo en 60 días? ¿Nunca?
6. **Metadata en `cron_runs`**: ¿agregar columnas `pool_count` + `enviados` + `skipped` o reusar `details` JSON?

## 7. Trazabilidad

- Origen: ítem #6 Bloque C plan nocturno PO 2026-12-02.
- Contexto pool: BACKLOG § sprint badge-f1 + bitácora bitacora-02-12 mencionan proveedores legacy estancados.
- Patrón código: `pages/api/cron/recordatorio-onboarding.ts` + `lib/cronGuard.ts` + `lib/withCronRun.ts`.
- Template email: conjunto en `components/Emails/`.
- Opt-out: tabla `email_opt_outs` del sprint EMAILS-UNSUBSCRIBE-UNIFIED.

## 8. Lo que este plan NO hace (fuera de scope)

- Email de **re-aprobación** post-suspensión (diferente flow — el user fue suspendido, no está "estancado").
- Reactivación de tutores (foco es proveedores por el pool identificado).
- Analítica post-envío (CTR del CTA → requiere tracking adicional, puede ser fase 2).
- A/B test del copy (requiere infra de split — fase 2).
