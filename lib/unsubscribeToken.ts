// lib/unsubscribeToken.ts
// ---------------------------------------------------------------------------
// Sprint PROVEEDOR-PERFIL-NUDGE-7D Sprint A PR 4 (nudge-unsub). Helper
// compartido entre el cron (que genera el token para el unsubscribe link
// del email) y el endpoint /api/unsubscribe (que lo verifica).
//
// Reusable para futuros flows de email con unsubscribe link (deuda
// EMAILS-UNSUBSCRIBE-UNIFIED cubre centralización completa).
//
// Formatos soportados por verifyUnsubscribeToken():
//
//   LEGACY (hex64, sin punto):
//     HMAC-SHA256(authUserId, secret) → hex 64 chars.
//     Usado por emails emitidos antes del sprint h2-unsub-ttl (2026-11-27).
//     Verify acepta este formato por compatibilidad 30 días hasta
//     2026-12-27, luego el soporte se remueve en sprint de deprecación.
//
//   V2 (expiresAtMs.hex64, con punto):
//     Payload = `${authUserId}.${expiresAtMs}`.
//     Token = `${expiresAtMs}.${HMAC-SHA256(payload, secret).digest('hex')}`.
//     Tiene TTL — expirado → verify rechaza.
//
// Sprint h2-unsub-ttl (2026-11-27) — AUDIT-SEC-H2 de
// docs/planes/security-audit-20261126.md § 2. Agrega TTL + compat 30 días
// con tokens legacy ya enviados en emails pre-merge.
// ---------------------------------------------------------------------------
import { createHmac, timingSafeEqual } from 'crypto';

/**
 * TTL default para tokens V2: 30 días en ms. El nudge cron corre máximo 2
 * veces por proveedor (nudge 1 día 7, nudge 2 día 14) → 30 días cubre
 * holgado el tiempo entre emisión y uso real por el proveedor.
 */
const DEFAULT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Deadline de soporte legacy: 2026-12-27 00:00 UTC. Después de esta fecha,
 * verifyUnsubscribeToken REJECT tokens legacy (hex64 sin punto). Sprint de
 * deprecación remueve el branch legacy del verify.
 *
 * Ventana de 30 días desde el merge (2026-11-27) cubre el TTL de los
 * tokens legacy ya enviados en emails pre-sprint (sin TTL embebido, pero
 * los proveedores los usan dentro de los primeros días del email).
 */
export const LEGACY_SUPPORT_UNTIL_MS = Date.parse('2026-12-27T00:00:00.000Z');

/**
 * Firma un token V2 con TTL embebido. Retorna `${expiresAtMs}.${hex64}`.
 *
 * - expiresAtMs = ahora + ttlMs (default 30 días).
 * - payload para HMAC = `${authUserId}.${expiresAtMs}` (ambos campos → el
 *   token NO es re-usable con otro userId).
 */
export function signUnsubscribeToken(authUserId: string, secret: string, ttlMs: number = DEFAULT_TTL_MS): string {
    const expiresAtMs = Date.now() + ttlMs;
    const payload = `${authUserId}.${expiresAtMs}`;
    const sig = createHmac('sha256', secret).update(payload).digest('hex');
    return `${expiresAtMs}.${sig}`;
}

/**
 * Firma un token legacy (hex64 puro sin TTL). SOLO para tests que
 * reproducen el formato pre-H2. **No usar en código productivo** — el
 * sprint h2-unsub-ttl reemplazó el default.
 */
export function signUnsubscribeTokenLegacy(authUserId: string, secret: string): string {
    return createHmac('sha256', secret).update(authUserId).digest('hex');
}

/**
 * Verify timing-safe. Acepta:
 *   - V2 tokens (`expiresAtMs.hex64`): check TTL + HMAC del payload.
 *   - Legacy tokens (`hex64` sin punto): HMAC puro, aceptado hasta
 *     LEGACY_SUPPORT_UNTIL_MS (2026-12-27).
 *
 * Retorna true si el token es válido y no expiró (si es V2).
 */
export function verifyUnsubscribeToken(
    authUserId: string,
    token: string,
    secret: string,
): boolean {
    if (!token || typeof token !== 'string') return false;

    const dotIdx = token.indexOf('.');
    if (dotIdx === -1) {
        // Legacy format: hex64 puro, sin TTL. Solo aceptado durante la
        // ventana de compatibilidad.
        if (Date.now() >= LEGACY_SUPPORT_UNTIL_MS) return false;
        const expected = signUnsubscribeTokenLegacy(authUserId, secret);
        return safeHexEqual(expected, token);
    }

    // V2 format: expiresAtMs.hex64
    const expiresAtStr = token.slice(0, dotIdx);
    const sigHex = token.slice(dotIdx + 1);
    const expiresAtMs = Number(expiresAtStr);
    if (!Number.isFinite(expiresAtMs) || expiresAtMs <= 0) return false;
    if (Date.now() > expiresAtMs) return false;

    const payload = `${authUserId}.${expiresAtMs}`;
    const expected = createHmac('sha256', secret).update(payload).digest('hex');
    return safeHexEqual(expected, sigHex);
}

function safeHexEqual(expected: string, actual: string): boolean {
    if (expected.length !== actual.length) return false;
    try {
        return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(actual, 'hex'));
    } catch {
        return false;
    }
}
