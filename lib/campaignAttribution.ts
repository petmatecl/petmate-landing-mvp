// lib/campaignAttribution.ts
// ---------------------------------------------------------------------------
// Sprint ORIGEN-DE-REGISTROS (2026-12-08).
//
// Captura first-touch de UTM + src_interno de la URL al primer pageview de
// la sesión + persiste en sessionStorage. El signup lee desde acá y manda
// los valores al endpoint, que los escribe en `proveedores` / `usuarios_buscadores`.
//
// Reglas:
//   - First-touch session: si ya hay atribución en sessionStorage, NO sobrescribir.
//   - Cero PII: solo valores de parámetros UTM estándar + src interno.
//   - Browser close limpia sessionStorage → sin atribución entre sesiones
//     (contrato con el user: no persistimos cross-session sin cookie banner).
//   - SSR-safe: funciones no-op server-side (typeof window === 'undefined').
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'pawnecta-campaign-attribution';
const PARAM_NAMES = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'src'] as const;

export interface CampaignAttribution {
    utm_source: string | null;
    utm_medium: string | null;
    utm_campaign: string | null;
    utm_content: string | null;
    src_interno: string | null;
    first_seen: number;
}

// Sanitiza un valor de parámetro: trim + max 100 chars + solo chars razonables.
function sanitize(raw: string | string[] | undefined): string | null {
    if (!raw) return null;
    const v = Array.isArray(raw) ? raw[0] : raw;
    if (typeof v !== 'string') return null;
    const trimmed = v.trim().slice(0, 100);
    if (!trimmed) return null;
    // Cero chars de control, mantiene alfanuméricos + guiones + underscores + puntos.
    if (!/^[\w\-.]+$/.test(trimmed)) return null;
    return trimmed;
}

/**
 * Captura UTM + src de la URL. First-touch: si ya hay atribución, no
 * sobrescribir. Llamar en el primer pageview de la sesión (ej. en _app.tsx).
 */
export function captureFromQuery(query: Record<string, string | string[] | undefined>): void {
    if (typeof window === 'undefined') return;
    try {
        const existing = window.sessionStorage.getItem(STORAGE_KEY);
        if (existing) return;

        const utm_source = sanitize(query.utm_source);
        const utm_medium = sanitize(query.utm_medium);
        const utm_campaign = sanitize(query.utm_campaign);
        const utm_content = sanitize(query.utm_content);
        const src_interno = sanitize(query.src);

        // Si ningún parámetro UTM/src vino en la URL, no escribimos nada.
        // Dejar sessionStorage limpio para que cualquier navegación posterior
        // CON parámetros sí pueda capturar.
        if (!utm_source && !utm_medium && !utm_campaign && !utm_content && !src_interno) return;

        const attribution: CampaignAttribution = {
            utm_source,
            utm_medium,
            utm_campaign,
            utm_content,
            src_interno,
            first_seen: Date.now(),
        };
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(attribution));
    } catch {
        // sessionStorage bloqueado (modo private estricto): skip silente.
    }
}

/**
 * Devuelve la atribución actual (o null si no hay). Usado por signup para
 * enviar los valores al endpoint.
 */
export function getCurrentAttribution(): CampaignAttribution | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        // Validación mínima: debe tener la shape esperada.
        return {
            utm_source: typeof parsed.utm_source === 'string' ? parsed.utm_source : null,
            utm_medium: typeof parsed.utm_medium === 'string' ? parsed.utm_medium : null,
            utm_campaign: typeof parsed.utm_campaign === 'string' ? parsed.utm_campaign : null,
            utm_content: typeof parsed.utm_content === 'string' ? parsed.utm_content : null,
            src_interno: typeof parsed.src_interno === 'string' ? parsed.src_interno : null,
            first_seen: typeof parsed.first_seen === 'number' ? parsed.first_seen : 0,
        };
    } catch {
        return null;
    }
}

/**
 * Limpia la atribución (post-signup exitoso, por higiene — el user ya se
 * registró, el valor quedó asociado a su perfil; mantenerlo en session
 * puede confundir métricas si re-registra).
 */
export function clearAttribution(): void {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
        // noop
    }
}

// Re-export list of UTM param names para tests.
export { PARAM_NAMES };
