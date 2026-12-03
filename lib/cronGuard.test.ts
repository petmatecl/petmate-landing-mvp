// lib/cronGuard.test.ts
// ---------------------------------------------------------------------------
// Sprint RESEND-STAGING-SPLIT addendum (2026-12-01). Tests del gate
// `isBypassEnvAllowed()`. **Contrato crítico**: en producción la función
// NUNCA retorna true, aunque el query param `bypassEnv=1` esté presente
// y el CRON_SECRET se filtre. Un parámetro que salta chequeos en un
// endpoint cron no puede estar disponible en prod.
//
// Ejecutable: npx tsx lib/cronGuard.test.ts
// ---------------------------------------------------------------------------
/* eslint-disable */
import { strict as assert } from 'node:assert';
import { isBypassEnvAllowed } from './cronGuard';

let passed = 0, failed = 0;
function test(name: string, fn: () => void) {
    try { fn(); console.log(`  OK ${name}`); passed++; }
    catch (err: any) { console.error(`  FAIL ${name}\n    ${err?.message ?? err}`); failed++; }
}

// Guard de env vars para restaurar entre tests.
const ORIG_NEXT_APP = process.env.NEXT_PUBLIC_APP_ENV;
const ORIG_VERCEL = process.env.VERCEL_ENV;

function withEnv(vars: Record<string, string | undefined>, fn: () => void) {
    const prev: Record<string, string | undefined> = {};
    for (const k of Object.keys(vars)) {
        prev[k] = process.env[k];
        if (vars[k] === undefined) delete process.env[k];
        else process.env[k] = vars[k];
    }
    try { fn(); }
    finally {
        for (const k of Object.keys(prev)) {
            if (prev[k] === undefined) delete process.env[k];
            else process.env[k] = prev[k];
        }
    }
}

function main() {
    console.log('cronGuard.test.ts — isBypassEnvAllowed contrato\n');

    // 1. INVARIANTE CRÍTICO: en prod NUNCA permite bypass.
    test('NEXT_PUBLIC_APP_ENV=production → bypass BLOQUEADO', () => {
        withEnv({ NEXT_PUBLIC_APP_ENV: 'production', VERCEL_ENV: undefined }, () => {
            assert.equal(isBypassEnvAllowed(), false);
        });
    });

    test('VERCEL_ENV=production → bypass BLOQUEADO', () => {
        withEnv({ NEXT_PUBLIC_APP_ENV: undefined, VERCEL_ENV: 'production' }, () => {
            assert.equal(isBypassEnvAllowed(), false);
        });
    });

    test('AMBOS en production → bypass BLOQUEADO', () => {
        withEnv({ NEXT_PUBLIC_APP_ENV: 'production', VERCEL_ENV: 'production' }, () => {
            assert.equal(isBypassEnvAllowed(), false);
        });
    });

    // 2. Non-prod: permite el bypass (para smokes legítimos del operador).
    test('NEXT_PUBLIC_APP_ENV=staging → bypass permitido', () => {
        withEnv({ NEXT_PUBLIC_APP_ENV: 'staging', VERCEL_ENV: 'preview' }, () => {
            assert.equal(isBypassEnvAllowed(), true);
        });
    });

    test('NEXT_PUBLIC_APP_ENV=preview + VERCEL_ENV=preview → bypass permitido', () => {
        withEnv({ NEXT_PUBLIC_APP_ENV: 'preview', VERCEL_ENV: 'preview' }, () => {
            assert.equal(isBypassEnvAllowed(), true);
        });
    });

    test('ambas env vars ausentes (dev local) → bypass permitido', () => {
        withEnv({ NEXT_PUBLIC_APP_ENV: undefined, VERCEL_ENV: undefined }, () => {
            assert.equal(isBypassEnvAllowed(), true);
        });
    });

    test('NEXT_PUBLIC_APP_ENV vacía + VERCEL_ENV=development → bypass permitido', () => {
        withEnv({ NEXT_PUBLIC_APP_ENV: '', VERCEL_ENV: 'development' }, () => {
            assert.equal(isBypassEnvAllowed(), true);
        });
    });

    console.log(`\n${passed} passed, ${failed} failed`);
    if (failed > 0) process.exit(1);
}

main();
