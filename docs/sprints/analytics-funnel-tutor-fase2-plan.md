# ANALYTICS-FUNNEL-TUTOR fase 2 — 3 eventos pendientes

**Origen**: commit `1b475bf` (2026-11-22) aterrizó 7 de 10 eventos de la taxonomía del funnel tutor pre-campañas. Los 3 restantes quedaron fuera de ese PR por razones de scope (requerían tocar múltiples componentes).

**Estado**: residuo abierto. Pedido PO 2026-12-02 como primer item post-Tiendas.

**Esfuerzo total estimado**: ~3-5 h en un PR único.

---

## Evento 1 — `cta_contacto_click`

**Dispara**: click al botón "Contactar" en cualquier superficie que ofrezca el CTA, **antes** de abrir el modal de login-gate o la conversación.

**Parámetros**: `{ service_id, provider_id, source }` donde `source ∈ {'ficha', 'card_explorar', 'card_home', 'card_perfil_proveedor', 'mobile_action_sheet'}`.

**Call sites a tocar** (grep previo confirma el conjunto):
- `components/Servicio/ServiceDetailView.tsx` — botón "Contactar" desktop.
- `components/Servicio/MobileActionSheet.tsx` — CTA mobile.
- `components/Explore/ServiceCard.tsx` — card en `/explorar` + home.
- `pages/proveedor/[id].tsx` — botón "Contactar al proveedor" dentro del perfil.

**Patrón código**: fire ANTES del `onClick` handler existente. Si hay login gate, va antes del `setShowLoginGate(true)`. No mide intention cuando el CTA está oculto (a11y).

**Smoke post-aterrizaje**: 1 click desde cada superficie → GA4 Realtime → 5 events con `source` distinto.

---

## Evento 2 — `cta_reservar_click`

**Dispara**: click al botón "Reservar" en ficha, antes de abrir `SolicitarAgendamientoModal`.

**Parámetros**: `{ service_id, tipo, source }` donde `tipo ∈ {'F1', 'F2'}` (detectable via `servicio.duracion_slot_min != null` ⇒ F1, `capacidad_estadia != null` ⇒ F2) y `source ∈ {'ficha', 'mobile_action_sheet'}`.

**Call sites a tocar**:
- `components/Servicio/ServiceDetailView.tsx` — botón "Reservar" desktop + hero mobile.
- `components/Servicio/MobileActionSheet.tsx` — CTA mobile "Reservar".

**Patrón código**: mismo criterio que evento 1, antes del `onClick` que abre modal o login gate.

**Smoke**: 1 click F1 ficha + 1 click F2 ficha + 1 click desde action sheet → 3 eventos con `tipo` y `source` coherentes.

---

## Evento 3 — `primera_accion_post_login`

**Dispara**: primera acción productiva del tutor **inmediatamente tras** confirmar email + aterrizar en una ruta de app con sesión activa. "Acción productiva" = una de las 4: `contacto`, `reserva`, `favorito`, `exploracion_filtrada`.

**Parámetros**: `{ action_type, time_since_confirm_min, target_service_id? }`.

**Mecanismo técnico** (lo que hace este evento más caro que los otros 2):

1. **Al confirmar email** (`pages/email-confirmado.tsx`): si el user llega con `returnUrl` o si existe un intento pre-login guardado en `localStorage` (clave `pawnecta-pre-login-intent`), setear `localStorage.setItem('pawnecta-pending-post-login-action', JSON.stringify({ since: Date.now(), intent: 'confirmado_sin_intent' }))`.

2. **Al crear un login gate** (`components/Shared/LoginRequiredModal.tsx`): el gate ya conoce `action_intent` (contacto/reserva/favorito). Setear `pre-login-intent` en localStorage con el intent específico ANTES de redirigir a `/login` o `/register`.

3. **En el primer mount post-confirmación de cualquier página productiva** (`pages/servicio/[id].tsx`, `pages/explorar.tsx`, `pages/proveedor/[id].tsx`): al confirmar que `user != null` y `sessionReady`, chequear `pawnecta-pending-post-login-action` en localStorage. Si existe:
   - `trackEvent('primera_accion_post_login', { action_type: 'exploracion_filtrada', time_since_confirm_min: elapsed, target_service_id: route.id })`.
   - `localStorage.removeItem('pawnecta-pending-post-login-action')` (one-shot).

4. **Al disparar `contacto_iniciado` / `reserva_creada` / `favorito_agregado`** (eventos ya emitidos): si existe `pending-post-login-action` en localStorage y `time_since_confirm < 30 min`, dispararlo con `action_type` correcto y limpiar localStorage. Esto captura el caso "confirmé email y fui directo a reservar" vs "confirmé email y exploré 10 min antes de reservar".

**Call sites a tocar**: `pages/email-confirmado.tsx`, `components/Shared/LoginRequiredModal.tsx`, `pages/servicio/[id].tsx`, `pages/explorar.tsx`, `pages/proveedor/[id].tsx`, + los endpoints de contacto/reserva/favorito.

**Edge cases**:
- User borra localStorage entre registro y confirm → no se dispara (ok, degrade graceful).
- User confirma en móvil y luego sigue en desktop → cross-device NO se instrumenta (localStorage es per-device). Aceptable para esta fase.
- Doble confirmación (user cae de refresh justo en `/email-confirmado` dos veces) → el one-shot localStorage.removeItem lo cubre.

**Smoke**: registro + confirm + click en Reservar → GA4 Realtime 1 event con `action_type: 'reserva'` y `time_since_confirm_min` < 5.

---

## PR suggestion

**Rama**: `analytics-fase2`. **Arranca**: post-Tiendas (según orden PO 2026-12-02).

**Scope único PR**: 3 eventos + pruebas manuales + 1 línea en `BACKLOG.md > Sprints Pre-Campañas > Cola activa > item 2` cerrando el residuo.

**Fuera de scope**: refactor del helper `trackEvent` (ya es declarativo en `lib/gtag.ts`), cambios en cardinalidad de dimensions (sprint aparte).

**Gate PL2** (NEXT_PUBLIC_APP_ENV === 'production'): hereda del helper, cero contaminación non-prod.

**Zero merge autónomo** — el PO autoriza explícitamente post-smoke manual (viendo los 3 eventos aterrizar en GA4 Realtime).
