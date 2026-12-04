// Sprint META-PIXEL (2026-12-03, revisión PO 2026-12-04) — Pixel de Meta
// para medir CompleteRegistration de proveedores + tutores en producción
// (base para campañas pagadas).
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
//     el código dispara explícitamente.
//   - Eventos: PageView (init + routeChange), CompleteRegistration
//     (post-signup server-confirmed con content_category: 'proveedor'|'tutor').
//   - Cero PII en los PARÁMETROS de evento (ni email, ni teléfono, ni
//     nombre). `content_category` es la única key que viaja en los
//     params desde este módulo.
//
//   Nota Advanced Matching Automática (revisión PO 2026-12-04):
//   la función de «coincidencias avanzadas automáticas» del Events
//   Manager queda APAGADA por default en el proyecto. Si el PO
//   la enciende después, este archivo NO cambia, pero
//   `pages/privacidad.tsx` sí (ver párrafo alternativo comentado en
//   esa sección).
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

// Evento estándar Meta "CompleteRegistration". Se dispara SOLO después de
// que el servidor confirmó el signup exitoso (post-fetch `/api/auth/signup`
// con status OK). `content_category` separa canales proveedor vs tutor en
// Meta Business Suite para medir conversions por campaña.
//
// Sin value/currency (no hay transacción monetaria directa asociada al
// signup) y sin email/teléfono/nombre (regla PO cero PII).
export function trackRegistration(role: RegistrationRole): void {
    if (!META_PIXEL_ENABLED) return;
    if (!hasFbq()) return;
    window.fbq!('track', 'CompleteRegistration', {
        content_category: role,
    });
}
