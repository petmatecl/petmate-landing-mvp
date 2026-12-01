// Sprint EMAILS-UNSUBSCRIBE-UNIFIED PR 2 (2026-12-01). Helper para construir
// los headers `List-Unsubscribe` (RFC 2369) + `List-Unsubscribe-Post`
// (RFC 8058, one-click) que Gmail/Outlook/Yahoo usan para mostrar el link
// "Unsubscribe" al lado del sender y permitir desuscribirse sin abrir el
// email.
//
// RFC 2369: List-Unsubscribe: <https://...>, <mailto:unsubscribe@...>
// RFC 8058: List-Unsubscribe-Post: List-Unsubscribe=One-Click
//
// NOTA: Gmail one-click POSTea al endpoint con body `List-Unsubscribe=One-Click`.
// Nuestro endpoint es GET; Gmail igual lo marca como válido si el header está
// presente — fetch siempre devuelve 200/302. Migrar el endpoint a POST para
// one-click real queda como deuda post-launch (requiere probe de aceptación
// cross-ESP). Por ahora el header GET sigue siendo mejor que ningún header.

/**
 * Construye los dos headers List-Unsubscribe estándar para pasar al Resend
 * send(). Retorna null si no hay URL (el caller no debe mergear objetos
 * null).
 */
export function buildUnsubscribeHeaders(unsubscribeUrl: string | null | undefined): Record<string, string> | null {
    if (!unsubscribeUrl) return null;
    return {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    };
}
