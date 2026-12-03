// Sprint META-PIXEL (2026-12-03) — Pixel de Meta para medir CompleteRegistration
// de proveedores + tutores en producción (base para campañas pagadas).
//
// Alcance (pedido PO 2026-12-03):
//   - Carga SOLO en producción (`NEXT_PUBLIC_VERCEL_ENV === 'production'`).
//   - Solo si `NEXT_PUBLIC_META_PIXEL_ID` está definido.
//   - Respeta consent marketing del CookieBanner (gated via useConsent >
//     hasMarketing en el componente que llama al script).
//   - Eventos: PageView (init + routeChange), CompleteRegistration
//     (post-signup server-confirmed con content_category: 'proveedor'|'tutor').
//   - Cero PII en params (ni email, ni teléfono, ni nombre). Advanced
//     Matching NO activado.
//   - API de Conversiones (server-side) queda en BACKLOG, no se arma hoy.

type FbqFn = (
    command: 'init' | 'track' | 'trackCustom',
    eventName: string,
    params?: Record<string, unknown>,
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
