// Sprint META-PIXEL (2026-12-03, revisiones 2026-12-04 y 2026-12-05) —
// Pixel de Meta para medir CompleteRegistration de proveedores + tutores
// en producción (base para campañas pagadas).
//
// Alcance (pedido PO + revisiones):
//   - Carga SOLO en producción (`NEXT_PUBLIC_VERCEL_ENV === 'production'`).
//   - Solo si `NEXT_PUBLIC_META_PIXEL_ID` está definido.
//   - Respeta consent marketing del CookieBanner (gated via useConsent >
//     hasMarketing en el componente que llama al script).
//   - `fbq('consent', 'grant')` ANTES del init (al aceptar) +
//     `fbq('consent', 'revoke')` + recarga completa al retirar.
//   - `fbq('set', 'autoConfig', false, <PIXEL_ID>)` para desactivar la
//     recolección automática del pixel: NO envía por su cuenta clicks
//     de botones ni metadatos de la página. Solo salen los eventos que
//     el código dispara explícitamente. autoConfig=false también apaga
//     las coincidencias avanzadas AUTOMÁTICAS (Meta las trae en el mismo
//     switch).
//   - Eventos: PageView (init + routeChange), CompleteRegistration
//     (post-signup server-confirmed con content_category: 'proveedor'|'tutor').
//
// Sprint PIXEL-ADV-MATCH (2026-12-05) — coincidencias avanzadas MANUALES
// solo en CompleteRegistration:
//   Objetivo: mejorar atribución de conversiones a campañas Meta sin
//   reactivar la recolección automática de clics/metadata (autoConfig
//   sigue en false). Flujo:
//     1. El usuario completa el signup (server-confirmed vía /api/auth/signup).
//     2. Antes de `fbq('track', 'CompleteRegistration', ...)`, llamamos
//        `fbq('init', PIXEL_ID, { em: SHA256(email.toLowerCase().trim()) })`
//        para asociar el evento con un hash de correo que Meta usa para
//        matching con perfiles Facebook/Instagram.
//     3. El hash SHA-256 se genera **en el navegador** con `crypto.subtle`
//        — el correo en claro nunca viaja a Meta ni a Pawnecta server.
//     4. Pawnecta NO envía el correo como parámetro del evento; `user_data`
//        va en el init (segundo arg) por el canal que Meta reserva para
//        advanced matching, no como `params` del track.
//   Alcance acotado: SOLO email, SOLO en CompleteRegistration. No se
//   envía teléfono, nombre, ciudad, país ni ningún otro dato. El usuario
//   puede retirar el consentimiento en el banner → `fbq('consent','revoke')`
//   + location.reload(), igual que antes.
//
//   - API de Conversiones (server-side con event_id dedup + hash propio)
//     queda en BACKLOG como `META-CONVERSIONS-API`.

type FbqFn = (
    command: 'init' | 'track' | 'trackCustom' | 'consent' | 'set',
    ...args: unknown[]
) => void;

declare global {
    interface Window {
        fbq?: FbqFn & { queue?: unknown[] };
        _fbq?: FbqFn;
    }
}

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

// Gate compuesto: debe correr solo en producción Vercel y con ID presente.
// Siguiendo el patrón `lib/cronGuard.ts` + `lib/resend.ts` que ya usa el
// repo para VERCEL_ENV === 'production'.
export const META_PIXEL_ENABLED = Boolean(
    META_PIXEL_ID && process.env.NEXT_PUBLIC_VERCEL_ENV === 'production',
);

function hasFbq(): boolean {
    return typeof window !== 'undefined' && typeof window.fbq === 'function';
}

export function trackPageView(): void {
    if (!META_PIXEL_ENABLED) return;
    if (!hasFbq()) return;
    window.fbq!('track', 'PageView');
}

// Revoca el consent Pixel sin recargar la página (el caller debe llamar
// `window.location.reload()` después para que el script deje de estar
// activo en memoria). Ver `components/ConsentScripts.tsx` donde el
// consent-changed event dispara ambos pasos.
export function revokeMetaConsent(): void {
    if (!hasFbq()) return;
    window.fbq!('consent', 'revoke');
}

export type RegistrationRole = 'proveedor' | 'tutor';

// Sprint PIXEL-ADV-MATCH (2026-12-05) — hash SHA-256 hex del email
// normalizado (lowercase + trim). Corre SOLO en el browser; depende de
// `crypto.subtle` (disponible en todos los navegadores modernos sobre
// HTTPS). En contextos sin crypto.subtle (http local, navegadores muy
// viejos) el fallback es tracking sin advanced matching — el evento
// sigue registrándose, pero sin matching mejorado.
async function hashEmailSha256(email: string): Promise<string> {
    const normalized = email.trim().toLowerCase();
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

// Evento estándar Meta "CompleteRegistration". Se dispara SOLO después de
// que el servidor confirmó el signup exitoso (post-fetch `/api/auth/signup`
// con status OK). `content_category` separa canales proveedor vs tutor en
// Meta Business Suite para medir conversions por campaña.
//
// Sprint PIXEL-ADV-MATCH (2026-12-05): acepta email opcional para
// coincidencias avanzadas manuales. El email se HASHEA SHA-256 en el
// navegador antes del init — nunca va en claro a Meta ni como param del
// evento. Sin value/currency (no hay transacción monetaria directa
// asociada al signup).
export function trackRegistration(role: RegistrationRole, email?: string): void {
    if (!META_PIXEL_ENABLED) return;
    if (!hasFbq()) return;

    const doTrack = () => {
        window.fbq!('track', 'CompleteRegistration', {
            content_category: role,
        });
    };

    // Rama con advanced matching manual: hashea email + re-init con user_data
    // + track. El `fbq('init', PIXEL_ID, user_data)` con el mismo ID adjunta
    // el user_data al próximo track (patrón oficial Meta para manual AM).
    // Si falta email, falta crypto.subtle, o el hash tira error, se cae a
    // doTrack() plain — el evento se registra igual, solo sin matching
    // mejorado. Cero crash para el user.
    if (
        email &&
        META_PIXEL_ID &&
        typeof window !== 'undefined' &&
        typeof window.crypto !== 'undefined' &&
        typeof window.crypto.subtle !== 'undefined'
    ) {
        hashEmailSha256(email)
            .then(emailHash => {
                window.fbq!('init', META_PIXEL_ID!, { em: emailHash });
                doTrack();
            })
            .catch(err => {
                // Nunca bloquea el flow del usuario.
                console.warn('[metaPixel] email hash failed, tracking without advanced matching:', err);
                doTrack();
            });
    } else {
        doTrack();
    }
}

// Sprint eventos-pixel-cs (2026-12-07) — 3 eventos estándar Meta del
// embudo (Contact / Schedule / Lead), solo del lado del cliente, sin
// PII ni server-side. Gated por META_PIXEL_ENABLED + hasFbq() igual que
// trackRegistration. Cero params identificables; solo content_category
// discriminador útil para segmentar en Meta Business Suite.

type CanalContact = 'chat' | 'whatsapp' | 'telefono' | 'email_copiado';

// Evento "Contact" — user inicia un canal de contacto con un proveedor.
// Mapea a `contacto_iniciado` del funnel GA4.
export function trackContact(canal: CanalContact): void {
    if (!META_PIXEL_ENABLED) return;
    if (!hasFbq()) return;
    window.fbq!('track', 'Contact', { content_category: canal });
}

type FamiliaReserva = 'F1' | 'F2';

// Evento "Schedule" — user agenda una reserva (envío del modal de
// solicitud, tanto F1 slots como F2 estadía). Mapea a `reserva_confirmada`
// del funnel GA4 (en F1/F2 instant-book el envío es la confirmación).
export function trackSchedule(familia: FamiliaReserva): void {
    if (!META_PIXEL_ENABLED) return;
    if (!hasFbq()) return;
    window.fbq!('track', 'Schedule', { content_category: familia });
}

type TipoLead = 'F1' | 'F2' | 'legacy';

// Evento "Lead" — user click al CTA "Reservar" sin sesión (soft intent;
// se registra antes del login/signup requerido). Mapea a `cta_reservar_click`
// del funnel GA4. Útil para medir top-of-funnel de interés en reservar
// vs. completar.
export function trackLead(tipoReserva: TipoLead): void {
    if (!META_PIXEL_ENABLED) return;
    if (!hasFbq()) return;
    window.fbq!('track', 'Lead', { content_category: tipoReserva });
}
