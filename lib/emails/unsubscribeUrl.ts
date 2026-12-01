import { signUnsubscribeToken } from '../unsubscribeToken';
import type { OptOutCategory } from '../emailOptOuts';

// Sprint EMAILS-UNSUBSCRIBE-UNIFIED PR 2 (2026-12-01). Helper compartido
// para construir la URL completa del link opt-out que va en el footer
// de los templates + como `List-Unsubscribe` header.
//
// Flow:
//   signUnsubscribeToken(authUserId, UNSUBSCRIBE_SECRET, TTL 30d)
//   → `${APP_URL}/api/unsubscribe?u=<authUserId>&t=<token>&c=<category>`
//
// Retorna null si falta `UNSUBSCRIBE_SECRET` o `authUserId` — el caller
// debe omitir el footer/header en ese caso (fail-safe: mejor sin link
// que con link roto que lleva a 500).

export function buildUnsubscribeUrl(
    authUserId: string | null | undefined,
    category: OptOutCategory,
): string | null {
    if (!authUserId) return null;
    const secret = process.env.UNSUBSCRIBE_SECRET;
    if (!secret) {
        console.warn('[unsubscribeUrl] UNSUBSCRIBE_SECRET env missing — omitiendo link opt-out');
        return null;
    }
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.pawnecta.com';
    const token = signUnsubscribeToken(authUserId, secret);
    const qs = new URLSearchParams({
        u: authUserId,
        t: token,
        c: category,
    });
    return `${baseUrl}/api/unsubscribe?${qs.toString()}`;
}
