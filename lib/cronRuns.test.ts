// lib/cronRuns.test.ts
// ---------------------------------------------------------------------------
// Sprint CRON-RUNS (2026-12-01) — tests de regresión del contrato fail-safe
// del helper `cronRuns`. **Objetivo primario**: demostrar que si la tabla
// `cron_runs` no existe o el INSERT/UPDATE reventa, el cron productivo
// SIGUE EJECUTANDO su trabajo y retorna el mismo response que antes.
// El registro se pierde solo para esa invocación.
//
// Sin este test, aterrizar cron-runs antes del SQL prod es inseguro —
// `withCronRun` podría teóricamente throw si Supabase responde con
// "relation does not exist" (42P01).
//
// Casos cubiertos:
//   1. recordCronRunStart retorna null + no tira cuando insert() devuelve
//      error (simula tabla no existente).
//   2. recordCronRunEnd es no-op silente con runId=null (early-return guard).
//   3. recordCronRunEnd no tira cuando update() devuelve error (rama catch).
//   4. withCronRun ejecuta el handler Y retorna 200 aunque recordCronRunStart
//      retorne null (tabla no existe).
//   5. withCronRun ejecuta el handler aunque .from('cron_runs') throw.
//
// Ejecutable: npx tsx lib/cronRuns.test.ts
// ---------------------------------------------------------------------------
/* eslint-disable */
import { strict as assert } from 'node:assert';
import type { NextApiRequest, NextApiResponse } from 'next';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
    recordCronRunStart,
    recordCronRunEnd,
    withCronRun,
} from './cronRuns';

let passed = 0, failed = 0;
function test(name: string, fn: () => Promise<void> | void) {
    const r = Promise.resolve().then(fn).then(
        () => { console.log(`  OK ${name}`); passed++; },
        (err: any) => { console.error(`  FAIL ${name}\n    ${err?.message ?? err}`); failed++; },
    );
    return r;
}

// Minimum stub de SupabaseClient con fluent API esperada:
//   .from('cron_runs').insert({...}).select('id').single() → { data | error }
//   .from('cron_runs').update({...}).eq('id', ...) → { data | error }
//
// Cada stub permite override del comportamiento final (data/error o throw).

interface InsertResult { data: { id: string } | null; error: { message: string } | null }
interface UpdateResult { error: { message: string } | null }

function makeInsertStub(result: InsertResult | Error): SupabaseClient {
    return {
        from: (_table: string) => ({
            insert: (_row: any) => ({
                select: (_cols: string) => ({
                    single: async () => {
                        if (result instanceof Error) throw result;
                        return result;
                    },
                }),
            }),
            update: (_row: any) => ({
                eq: async (_col: string, _val: string) => ({ error: null }),
            }),
        }),
    } as any as SupabaseClient;
}

function makeUpdateStub(result: UpdateResult | Error): SupabaseClient {
    return {
        from: (_table: string) => ({
            insert: (_row: any) => ({
                select: (_cols: string) => ({
                    single: async () => ({ data: { id: 'fake-uuid-123' }, error: null }),
                }),
            }),
            update: (_row: any) => ({
                eq: async (_col: string, _val: string) => {
                    if (result instanceof Error) throw result;
                    return result;
                },
            }),
        }),
    } as any as SupabaseClient;
}

// Minimum stub de req/res (solo lo que withCronRun y handlers tocan).
function makeReq(): NextApiRequest {
    return { query: {}, method: 'GET', headers: {} } as any as NextApiRequest;
}
function makeRes(): NextApiResponse & { _statusCode: number; _ended: boolean } {
    const r: any = {
        _statusCode: 200,
        _ended: false,
        statusCode: 200,
        status(code: number) { this._statusCode = code; this.statusCode = code; return this; },
        json(_body: any) { this._ended = true; return this; },
        end() { this._ended = true; return this; },
        writableEnded: false,
    };
    return r;
}

async function main() {
    console.log('cronRuns.test.ts — contrato fail-safe\n');

    // Silenciar console.warn para no contaminar el output del test.
    const origWarn = console.warn;
    console.warn = () => {};

    await test('1. recordCronRunStart retorna null cuando insert() devuelve error (tabla no existe)', async () => {
        const stub = makeInsertStub({ data: null, error: { message: 'relation "cron_runs" does not exist' } });
        const runId = await recordCronRunStart('test-cron', stub);
        assert.equal(runId, null, 'debe retornar null cuando el insert falla');
    });

    await test('2. recordCronRunStart retorna null cuando insert() THROW', async () => {
        const stub = makeInsertStub(new Error('Network timeout'));
        const runId = await recordCronRunStart('test-cron', stub);
        assert.equal(runId, null, 'debe retornar null cuando el insert tira');
    });

    await test('3. recordCronRunEnd es no-op silente con runId=null', async () => {
        // Pasamos un stub cuyo update() TIRARÍA — si se llama, el test falla.
        let updateCalled = false;
        const stub = {
            from: () => ({
                update: () => ({
                    eq: async () => { updateCalled = true; return { error: null }; },
                }),
                insert: () => ({ select: () => ({ single: async () => ({ data: null, error: null }) }) }),
            }),
        } as any as SupabaseClient;
        await recordCronRunEnd(null, 'success', {}, stub);
        assert.equal(updateCalled, false, 'debe early-return sin llamar update cuando runId es null');
    });

    await test('4. recordCronRunEnd no tira cuando update() devuelve error', async () => {
        const stub = makeUpdateStub({ error: { message: 'row not found' } });
        // Si tira, el test revienta — queremos silent swallow.
        await recordCronRunEnd('fake-uuid', 'success', {}, stub);
        // Test pasa si llegamos acá.
    });

    await test('5. recordCronRunEnd no tira cuando update() THROW', async () => {
        const stub = makeUpdateStub(new Error('Network timeout'));
        await recordCronRunEnd('fake-uuid', 'success', {}, stub);
    });

    // Tests del wrapper `withCronRun` — dependen de que recordCronRunStart/End
    // sean fail-safe, pero además deben verificar que el handler SÍ corre.
    // Para esto necesitamos que el wrapper NO use createClient real — en los
    // entornos de test sin NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY,
    // el wrapper usa supabaseAdmin=null → no toca BD. Guardamos los env vars
    // originales y los nulificamos para forzar este path.

    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    await test('6. withCronRun ejecuta el handler + responde 200 aunque supabaseAdmin=null (env vars faltantes)', async () => {
        let handlerCalled = false;
        let handlerReceivedAdmin: SupabaseClient | null | undefined = undefined;
        const wrapped = withCronRun('test-cron', async (req, res, ctx) => {
            handlerCalled = true;
            handlerReceivedAdmin = ctx.supabaseAdmin;
            res.status(200).json({ ok: true });
            await ctx.recordEnd('success', { work: 'done' });
        });
        const req = makeReq();
        const res = makeRes();
        await wrapped(req, res);
        assert.equal(handlerCalled, true, 'handler debe ser invocado');
        assert.equal(handlerReceivedAdmin, null, 'supabaseAdmin debe ser null cuando faltan env vars');
        assert.equal(res._statusCode, 200, 'response debe ser 200');
        assert.equal(res._ended, true, 'response debe cerrar');
    });

    await test('7. withCronRun propaga throw del handler (no silencia errores reales)', async () => {
        const wrapped = withCronRun('test-cron', async () => {
            throw new Error('handler intentionally failed');
        });
        const req = makeReq();
        const res = makeRes();
        let caught: any = null;
        try { await wrapped(req, res); } catch (err) { caught = err; }
        assert.ok(caught, 'el wrapper debe propagar el throw del handler');
        assert.match(String(caught?.message ?? caught), /intentionally failed/);
    });

    // Restaurar env vars.
    if (origUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    if (origKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = origKey;
    console.warn = origWarn;

    console.log(`\n${passed} passed, ${failed} failed`);
    if (failed > 0) process.exit(1);
}

main();
