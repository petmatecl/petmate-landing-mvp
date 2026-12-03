// lib/unsubscribeToken.test.ts
// ---------------------------------------------------------------------------
// Sprint h2-unsub-ttl (2026-11-27) — AUDIT-SEC-H2. Tests de regresión del
// sign + verify del token de unsubscribe con 2 formatos:
//
//   LEGACY (hex64 puro): tokens pre-sprint, en emails ya enviados. El
//   verify los acepta hasta LEGACY_SUPPORT_UNTIL_MS (2026-12-27).
//
//   V2 (expiresAtMs.hex64): tokens con TTL embebido, default 30 días.
//   Signer default produce este formato.
//
// Ejecutable: npx tsx lib/unsubscribeToken.test.ts
// ---------------------------------------------------------------------------
/* eslint-disable */
import { strict as assert } from 'node:assert';
import {
    signUnsubscribeToken,
    signUnsubscribeTokenLegacy,
    verifyUnsubscribeToken,
    LEGACY_SUPPORT_UNTIL_MS,
} from './unsubscribeToken';

const SECRET = 'test-secret-32-chars-aaaaaaaaaaa';
const USER = '00000000-0000-0000-0000-000000000001';

let passed = 0, failed = 0;
function test(name: string, fn: () => void) {
    try { fn(); console.log(`  OK ${name}`); passed++; }
    catch (err: any) { console.error(`  FAIL ${name}\n    ${err?.message ?? err}`); failed++; }
}

console.log('\nSprint h2-unsub-ttl · unsubscribeToken tests\n');

// ────────── V2 format ──────────
test('V2 sign produce formato expiresAtMs.hex64', () => {
    const token = signUnsubscribeToken(USER, SECRET);
    const dotIdx = token.indexOf('.');
    assert.ok(dotIdx > 0, 'token debe tener punto separador');
    const expiresAt = Number(token.slice(0, dotIdx));
    const sig = token.slice(dotIdx + 1);
    assert.ok(expiresAt > Date.now(), 'expiresAtMs debe ser futuro');
    assert.equal(sig.length, 64, 'firma HMAC-SHA256 hex = 64 chars');
    assert.match(sig, /^[0-9a-f]{64}$/, 'firma solo hex lowercase');
});

test('V2 verify válido antes de expirar', () => {
    const token = signUnsubscribeToken(USER, SECRET);
    assert.equal(verifyUnsubscribeToken(USER, token, SECRET), true);
});

test('V2 verify rechaza userId distinto (no es re-usable cross-user)', () => {
    const token = signUnsubscribeToken(USER, SECRET);
    const otherUser = '00000000-0000-0000-0000-000000000002';
    assert.equal(verifyUnsubscribeToken(otherUser, token, SECRET), false);
});

test('V2 verify rechaza secret incorrecto', () => {
    const token = signUnsubscribeToken(USER, SECRET);
    assert.equal(verifyUnsubscribeToken(USER, token, 'wrong-secret'), false);
});

test('V2 verify rechaza signature tampered', () => {
    const token = signUnsubscribeToken(USER, SECRET);
    const dotIdx = token.indexOf('.');
    const tampered = token.slice(0, dotIdx + 1) + 'f'.repeat(64);
    assert.equal(verifyUnsubscribeToken(USER, tampered, SECRET), false);
});

test('V2 verify rechaza token con expiresAt en el pasado', () => {
    // TTL = -1h → ya expirado.
    const token = signUnsubscribeToken(USER, SECRET, -60 * 60 * 1000);
    assert.equal(verifyUnsubscribeToken(USER, token, SECRET), false);
});

test('V2 verify rechaza expiresAt no-numérico', () => {
    assert.equal(verifyUnsubscribeToken(USER, 'invalid.' + 'f'.repeat(64), SECRET), false);
});

test('V2 verify rechaza expiresAt negativo', () => {
    assert.equal(verifyUnsubscribeToken(USER, '-1.' + 'f'.repeat(64), SECRET), false);
});

// ────────── Legacy format compat ──────────
test('Legacy signer produce hex64 puro (sin punto)', () => {
    const token = signUnsubscribeTokenLegacy(USER, SECRET);
    assert.equal(token.length, 64);
    assert.equal(token.indexOf('.'), -1, 'legacy NO tiene punto');
    assert.match(token, /^[0-9a-f]{64}$/);
});

test('Legacy verify válido durante ventana compat (hoy)', () => {
    // Pre-check: hoy debe estar antes del deadline de compat.
    assert.ok(Date.now() < LEGACY_SUPPORT_UNTIL_MS,
        `test ejecutado post-deadline compat (${new Date(LEGACY_SUPPORT_UNTIL_MS).toISOString()}); debería updatearse al nuevo flow`);
    const legacyToken = signUnsubscribeTokenLegacy(USER, SECRET);
    assert.equal(verifyUnsubscribeToken(USER, legacyToken, SECRET), true);
});

test('Legacy verify rechaza con userId distinto', () => {
    const legacyToken = signUnsubscribeTokenLegacy(USER, SECRET);
    const otherUser = '00000000-0000-0000-0000-000000000002';
    assert.equal(verifyUnsubscribeToken(otherUser, legacyToken, SECRET), false);
});

test('Legacy verify rechaza con secret incorrecto', () => {
    const legacyToken = signUnsubscribeTokenLegacy(USER, SECRET);
    assert.equal(verifyUnsubscribeToken(USER, legacyToken, 'wrong'), false);
});

// ────────── Edge cases ──────────
test('verify rechaza token vacío', () => {
    assert.equal(verifyUnsubscribeToken(USER, '', SECRET), false);
});

test('verify rechaza token no-string', () => {
    // @ts-expect-error — test defensivo contra callers con types erróneos.
    assert.equal(verifyUnsubscribeToken(USER, null, SECRET), false);
    // @ts-expect-error
    assert.equal(verifyUnsubscribeToken(USER, 123, SECRET), false);
});

test('verify rechaza V2 con sig de longitud incorrecta (post-split)', () => {
    const now = Date.now() + 1000;
    assert.equal(verifyUnsubscribeToken(USER, `${now}.shortsig`, SECRET), false);
});

console.log(`\n${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
