# RESEND-STAGING-SPLIT — plan corto

**Fecha**: 2026-12-01.
**Prioridad**: media (post-launch, backlog aterrizado 2026-11-24 al upgrade plan Pro).
**Motivación**: evitar que el tráfico de preview/staging consuma quota de Resend Pro 50k/mes de prod.

---

## 1. Problema

Hoy `lib/resend.ts` usa `process.env.RESEND_API_KEY` tanto en prod como en todos los previews/staging. El wrapper redirecciona todos los emails non-prod a `AUDIT_INBOX`, pero cada send sigue descontando quota de la **misma** API key.

Volúmenes observados:
- Prod: `recordatorio-reserva` cron diario + `invitacion-resenas` cron + transaccionales (reserva confirmada, chat, evaluaciones). Estimación ~1-2k/mes creciendo con usuarios.
- Staging + previews: CI e2e dispara el cron en cada run (gated por `skipIfNonProd()` pero el bypass con `--allow-non-prod=true` lo ejecuta) + smokes manuales PO + tests de fixtures.

El cálculo por hoy es "cabe sobrado en 50k", pero con lanzamiento + CI frecuente + múltiples previews abiertos el margen cae rápido.

## 2. Fix (ya aplicado en `lib/resend.ts`)

Resolución del API key con fallback:

```ts
const resendApiKey = IS_PROD
    ? process.env.RESEND_API_KEY
    : (process.env.RESEND_API_KEY_STAGING || process.env.RESEND_API_KEY);
```

**Fail-safe**: si la env var `RESEND_API_KEY_STAGING` no existe (estado actual), cae al `RESEND_API_KEY` compartido. Cero regresión. Cuando el PO setee la env, el split es automático al próximo deploy preview.

## 3. Pasos operativos (PO manual)

1. **Resend Dashboard**:
    - Crear API key dedicada: `pawnecta_staging_rw_2026-12-01` (nombre como marcador).
    - Scope: full send (no restringir por domain/env — Resend no soporta sub-scoping granular hoy).
    - Copiar el token.
2. **Vercel Dashboard → Settings → Environment Variables**:
    - Add `RESEND_API_KEY_STAGING` = `<token>`.
    - Scope: **Preview** (y Development si quiere también dev local). **No Production**.
    - Guardar + verificar timestamp "Updated" actualizado (regla P4 CLAUDE.md).
3. **Redeploy** cualquier preview activo (o espera al próximo push). La env var nueva no aplica al deploy actual hasta rebuild.
4. **Smoke inmediato** post-redeploy:
    - Hit a `/api/cron/recordatorio-reserva` con el `?allow-non-prod=true` → ejecutado por CI o PO.
    - Verificar en Resend Dashboard → Logs: el send aparece bajo la API key **staging**, no prod.
    - Si sigue apareciendo bajo prod key → env var no aplicó; recargar Vercel UI, re-guardar, redeploy.

## 4. Verificación programática

Para que un release test valide el split, agregar al endpoint `/api/admin/sentry-smoke` o a un spec e2e nuevo:

```ts
const key = process.env.NEXT_PUBLIC_APP_ENV === 'production'
    ? process.env.RESEND_API_KEY
    : (process.env.RESEND_API_KEY_STAGING || process.env.RESEND_API_KEY);
// Expose en response: { usingStagingKey: key !== process.env.RESEND_API_KEY }
```

Fuera de scope de este sprint — incluir en RESEND-MONITORING futuro cuando aterricen dashboards de observabilidad.

## 5. Impacto + rollback

- **Impacto cero** si el PO no setea la env var (fallback al API key único actual).
- **Rollback**: simplemente borrar `RESEND_API_KEY_STAGING` de Vercel → vuelve al comportamiento previo. No hay dependencia dura.

## 6. Deuda abierta

- **RESEND-MONITORING**: dashboard que cuente sends por key separadamente. Hoy el Resend dashboard ya separa por `api_key_id` en el UI de Logs; falta formalizarlo en alertas.
- Eventual **SMTP dedicado** (Resend Pro add-on): si el volumen crece mucho, dominios dedicados por entorno (`send-staging.pawnecta.com` vs `send.pawnecta.com`). Marginal hoy.

---

**Siguiente**: PR `resend-split` → merge autónomo CI verde + el PO setea la env var cuando quiera activar el split.
