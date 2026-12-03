// Sprint META-PIXEL (2026-12-03) — Pixel de Meta para medir CompleteRegistration
// de proveedores + tutores en producción (base para campañas pagadas).
//
// Alcance (pedido PO 2026-12-03 + enmienda PO sobre Advanced Matching):
//   - Carga SOLO en producción (`NEXT_PUBLIC_VERCEL_ENV === 'production'`).
//   - Solo si `NEXT_PUBLIC_META_PIXEL_ID` está definido.
//   - Respeta consent marketing del CookieBanner (gated via useConsent >
//     hasMarketing en el componente que llama al script).
//   - Eventos: PageView (init + routeChange), CompleteRegistration
//     (post-signup server-confirmed con content_category: 'proveedor'|'tutor').
//   - Cero PII en los PARÁMETROS de evento (ni email, ni teléfono, ni
//     nombre). `content_category` es la única key que viaja en los
//     params desde este módulo.
//
//   Nota Advanced Matching Automática (enmienda PO 2026-12-03): en el
//   Administrador de eventos de Meta están activadas las coincidencias
//   avanzadas automáticas (correo, teléfono, país, ciudad). Ese feature
//   vive en el script oficial de Meta (fbevents.js) + se configura en
//   Events Manager UI, NO acá: el script detecta inputs del DOM (p. ej.
//   `input[name="email"]`, `input[name="tel"]`) + datos de sesión, los
//   hashea SHA-256 en el navegador antes del envío, y Meta recibe solo
//   los hashes. El código de este archivo sigue cumpliendo la regla
//   "cero PII en params" — el hashing + envío lo administra Meta en el
//   navegador del usuario, no nuestros helpers. Política declarada en
//   `pages/privacidad.tsx` sección "Cookies y tecnologías similares".
//
//   - API de Conversiones (server-side con event_id dedup + hash propio)
//     queda en BACKLOG como `META-CONVERSIONS-API`.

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
