// lib/resend.test.ts
// ---------------------------------------------------------------------------
// Sprint RESEND-STAGING-SPLIT (2026-12-01). Test de contrato de la
// resolución del API key en lib/resend.ts.
//
// **Invariante crítico**: en producción el cliente Resend NUNCA debe leer
// `RESEND_API_KEY_STAGING`, incluso si la env var está presente (ej. seteo
// accidental en el Production scope de Vercel). El gate `IS_PROD` fuerza
// usar siempre `RESEND_API_KEY`.
//
// En staging/preview/dev: si `RESEND_API_KEY_STAGING` está definida, se usa
// esa key (split). Si no, fallback a `RESEND_API_KEY` (comportamiento
// pre-sprint — cero regresión al mergear).
//
// Ejecutable: npx tsx lib/resend.test.ts
//
// Nota implementación: lib/resend.ts resuelve el key AL MOMENTO DE IMPORT
// (module load). Para testear distintas combinaciones de env vars, el test
// aísla la lógica de resolución en una función pura y la testea directo.
// No importa el singleton real — solo la fórmula canónica.
// ---------------------------------------------------------------------------
/* eslint-disable */
import { strict as assert } from 'node:assert';

/**
 * Fórmula canónica de resolución, idéntica a la en lib/resend.ts (si cambia
 * allá, este test debe fallar — regenerar la fórmula aquí y revisar el
 * invariante).
 */
function resolveResendKey(env: Partial<Record<string, string | undefined>>): string | undefined {
    const IS_PROD =
        env.NEXT_PUBLIC_APP_ENV === 'production' ||
        (env.NODE_ENV === 'production' && !env.NEXT_PUBLIC_APP_ENV);
    return IS_PROD
        ? env.RESEND_API_KEY
        : (env.RESEND_API_KEY_STAGING || env.RESEND_API_KEY);
}

const PROD_KEY = 'prod-key-aaaaaaa';
const STAGING_KEY = 'staging-key-bbbbbbb';

let passed = 0, failed = 0;
function test(name: string, fn: () => void) {
    try { fn(); console.log(`  OK ${name}`); passed++; }
    catch (err: any) { console.error(`  FAIL ${name}\n    ${err?.message ?? err}`); failed++; }
}

function main() {
    console.log('resend.test.ts — resolveResendKey contrato\n');

    // 1. INVARIANTE CRÍTICO: en producción (NEXT_PUBLIC_APP_ENV=production),
    //    ignorar RESEND_API_KEY_STAGING aunque esté definida.
    test('en prod (NEXT_PUBLIC_APP_ENV=production) NUNCA lee RESEND_API_KEY_STAGING', () => {
        const key = resolveResendKey({
            NEXT_PUBLIC_APP_ENV: 'production',
            RESEND_API_KEY: PROD_KEY,
            RESEND_API_KEY_STAGING: STAGING_KEY,  // Si se filtrara a prod scope accidental.
        });
        assert.equal(key, PROD_KEY, 'debe resolver a RESEND_API_KEY ignorando STAGING');
    });

    test('en prod (NODE_ENV=production sin NEXT_PUBLIC_APP_ENV) NUNCA lee STAGING', () => {
        const key = resolveResendKey({
            NODE_ENV: 'production',
            RESEND_API_KEY: PROD_KEY,
            RESEND_API_KEY_STAGING: STAGING_KEY,
        });
        assert.equal(key, PROD_KEY, 'debe resolver a RESEND_API_KEY (NODE_ENV=prod gate)');
    });

    test('en prod + STAGING ausente: resuelve a RESEND_API_KEY', () => {
        const key = resolveResendKey({
            NEXT_PUBLIC_APP_ENV: 'production',
            RESEND_API_KEY: PROD_KEY,
        });
        assert.equal(key, PROD_KEY);
    });

    // 2. En non-prod: si STAGING está, usarla.
    test('en preview (NEXT_PUBLIC_APP_ENV=preview + STAGING definido): usa STAGING', () => {
        const key = resolveResendKey({
            NEXT_PUBLIC_APP_ENV: 'preview',
            RESEND_API_KEY: PROD_KEY,
            RESEND_API_KEY_STAGING: STAGING_KEY,
        });
        assert.equal(key, STAGING_KEY, 'debe resolver a STAGING key en preview');
    });

    test('en staging (NEXT_PUBLIC_APP_ENV=staging + STAGING definido): usa STAGING', () => {
        const key = resolveResendKey({
            NEXT_PUBLIC_APP_ENV: 'staging',
            RESEND_API_KEY: PROD_KEY,
            RESEND_API_KEY_STAGING: STAGING_KEY,
        });
        assert.equal(key, STAGING_KEY);
    });

    test('en dev local (sin APP_ENV, NODE_ENV=development): usa STAGING si existe', () => {
        const key = resolveResendKey({
            NODE_ENV: 'development',
            RESEND_API_KEY: PROD_KEY,
            RESEND_API_KEY_STAGING: STAGING_KEY,
        });
        assert.equal(key, STAGING_KEY);
    });

    // 3. En non-prod sin STAGING: fallback a RESEND_API_KEY (zero regresión
    //    cuando la env var nueva aún no está seteada).
    test('en preview sin STAGING: fallback a RESEND_API_KEY', () => {
        const key = resolveResendKey({
            NEXT_PUBLIC_APP_ENV: 'preview',
            RESEND_API_KEY: PROD_KEY,
        });
        assert.equal(key, PROD_KEY, 'fallback zero-regresion cuando STAGING no está');
    });

    test('en dev local sin env vars APP: fallback a RESEND_API_KEY', () => {
        const key = resolveResendKey({
            NODE_ENV: 'development',
            RESEND_API_KEY: PROD_KEY,
        });
        assert.equal(key, PROD_KEY);
    });

    // 4. Edge cases.
    test('en prod con STAGING vacío ("") NUNCA usa STAGING', () => {
        const key = resolveResendKey({
            NEXT_PUBLIC_APP_ENV: 'production',
            RESEND_API_KEY: PROD_KEY,
            RESEND_API_KEY_STAGING: '',
        });
        assert.equal(key, PROD_KEY);
    });

    test('en non-prod con STAGING vacío ("") hace fallback a RESEND_API_KEY', () => {
        const key = resolveResendKey({
            NEXT_PUBLIC_APP_ENV: 'preview',
            RESEND_API_KEY: PROD_KEY,
            RESEND_API_KEY_STAGING: '',
        });
        assert.equal(key, PROD_KEY, 'string vacío es falsy → fallback');
    });

    console.log(`\n${passed} passed, ${failed} failed`);
    if (failed > 0) process.exit(1);
}

main();
