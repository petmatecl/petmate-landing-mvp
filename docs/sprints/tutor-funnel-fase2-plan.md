# TUTOR-FUNNEL fase 2 — F-TR-10 + F-TR-12

**Origen**: auditoría `docs/auditorias/signup-tutor-20261122.md` § Top 5 (puestos 4 y 5). Fase 1 cerró F-TR-13 (`1502f72` — botón reenviar email con cooldown 60s) + F-TR-17 (`0892550` — preservar URL origen pre-registro) + F-TR-3 (ya era no-op). Fase 2 = los 2 hallazgos restantes.

**Análisis previo**: `docs/analisis/tutor-funnel-fase2-opciones-20261123.md` ya tiene 2 opciones por hallazgo con tradeoffs. Plan corto acá: opción seleccionada + call sites + smoke.

**Esfuerzo total**: ~2 h un PR único.

---

## F-TR-10 — Doble email (Supabase confirm + Welcome propio)

**Problema**: el user recibe 2 emails al signup: (a) el link de confirmación que manda Supabase Auth (asunto "Confirma tu correo"), (b) el Welcome propio que mandamos desde `/api/auth/welcome` (asunto "Bienvenido/a a Pawnecta"). Dos emails distintos en <30s. Confusión y riesgo de clasificar uno como spam.

**Opción seleccionada**: **A — welcome server-side solo cuando confirmación OK**.

**Cambio productivo**:

1. **Mover el `fetch('/api/auth/welcome')` desde pre-confirm a post-confirm.** Hoy el signup del wizard dispara welcome inmediato post-POST `/api/auth/signup`. Mover a `pages/email-confirmado.tsx` — fire welcome solo tras confirmación exitosa del email del user.

2. **Welcome server-side**: el handler `/api/auth/welcome` acepta ahora un `userId` validado via `verifySession` (patrón id-only canónico). Antes recibía `email` vía server-to-server, ahora el cliente autenticado post-confirm dispara el welcome con su propio token.

3. **Fallback**: si el user llega a `/email-confirmado` pero el welcome fetch falla, el fallback de F-TR-12 abajo lo cubre.

**Call sites**:
- `pages/api/auth/signup.ts` — eliminar el `fetch` interno a `/api/auth/welcome`.
- `pages/api/auth/welcome.ts` — reemplazar `verifyInternalSecret` por `verifySession` (patrón id-only — el token Supabase ya identifica al user).
- `pages/email-confirmado.tsx` — agregar `useEffect` post-sessionReady que dispara `fetch('/api/auth/welcome', { headers: Authorization Bearer <token> })`.

**Regresión esperada**: cero emails pre-confirm. User que no confirma nunca recibe el welcome (correcto — welcome solo para users activos, reduce spend Resend sobre inbox que no confirmó).

**Smoke**: signup con email real + ver inbox → solo recibe "Confirma tu correo". Click link → aterriza /email-confirmado → inbox recibe "Bienvenido/a a Pawnecta". Total 2 emails pero secuenciales con intent, no paralelos.

---

## F-TR-12 — Welcome fail silente

**Problema**: si `/api/auth/welcome` falla (red, Resend rate-limit, template error), el signup responde 200 OK pero el user queda sin email de bienvenida. Sin señal en UI ni logs accesibles al PO.

**Opción seleccionada**: **A+C — flag en response + UI tratamiento + retry diferido**.

**Cambio productivo**:

1. **Response enriquecido** (`/api/auth/welcome`): agrega `{ welcome_sent: true | false, reason?: string }` al response. `reason` es un slug acotado (`'resend_rate_limit'`, `'template_error'`, `'auth_invalid'`, `'network'`). Zero detail crudo.

2. **UI tratamiento post-confirm** (`pages/email-confirmado.tsx`):
   - Si `welcome_sent: true` → sigue flow normal.
   - Si `welcome_sent: false` → NO muestra el toast "Te enviamos un correo de bienvenida" (que hoy aparece como feedback positivo). En su lugar, el user ve directamente el CTA siguiente paso del funnel sin la línea del welcome. No hay error visible — degrade graceful.

3. **Retry diferido** (nuevo endpoint `/api/auth/welcome/retry`): cron horario `pages/api/cron/welcome-retry.ts` que busca users con `email_confirmed_at` poblado + `welcome_sent_at IS NULL` + `created_at` entre 1h y 24h atrás → reintenta hasta 3 veces. Columna nueva `usuarios_buscadores.welcome_sent_at timestamptz` (y equivalente en `proveedores`).

**Migration**:
```sql
ALTER TABLE usuarios_buscadores
  ADD COLUMN IF NOT EXISTS welcome_sent_at timestamptz;
ALTER TABLE proveedores
  ADD COLUMN IF NOT EXISTS welcome_sent_at timestamptz;
```

**Smoke**: forzar fail del welcome (mock temporal que devuelve `{welcome_sent: false, reason: 'resend_rate_limit'}`) → UI sigue normal, user NO ve mensaje + log en `cron_runs` cuando el cron retry reintenta y lo manda.

---

## PR suggestion

**Rama**: `tutor-funnel-fase2`. **Arranca**: post-ANALYTICS-FUNNEL fase 2 (según orden PO 2026-12-02).

**Scope único**: F-TR-10 + F-TR-12 combinados (comparten la superficie `/api/auth/welcome` + `/email-confirmado`). Migration + handler + cron + UI tratamiento + smoke.

**Fuera de scope**: toque del wizard de signup (`pages/register.tsx`). F-TR-10 ajusta el flow pero no la UI del wizard.

**Zero merge autónomo** — PO autoriza explícitamente post-smoke.

---

**Pre-requisito**: PR #270 `nudge-skip-counters` ya mergeado (comparte patrón de contadores en `details` del `cron_runs` que el retry cron va a usar).
