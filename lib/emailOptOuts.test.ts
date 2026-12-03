// lib/emailOptOuts.test.ts
// ---------------------------------------------------------------------------
// Sprint EMAILS-UNSUBSCRIBE-UNIFIED PR 1 — tests unit del helper.
// Corre bajo node --test (sin Jest, mismo patrón que lib/unsubscribeToken.test.ts).
// ---------------------------------------------------------------------------
import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { isValidCategory, hasOptedOut, recordOptOut, recordOptIn, type OptOutCategory } from './emailOptOuts';

// Mock minimal del SupabaseClient que retorna shape de response esperado por el helper.
function makeStubClient(options: {
    selectRows?: Array<{ id: string }>;
    selectError?: { message: string; code?: string } | null;
    insertError?: { message: string; code?: string } | null;
    deleteError?: { message: string; code?: string } | null;
}) {
    const chainStub = (final: any) => ({
        from: () => ({
            select: () => ({
                eq: () => ({
                    in: () => ({
                        limit: () => final.select,
                    }),
                }),
            }),
            insert: () => final.insert,
            delete: () => ({
                eq: () => ({
                    eq: () => final.delete,
                }),
            }),
        }),
    });
    return chainStub({
        select: { data: options.selectRows ?? [], error: options.selectError ?? null },
        insert: { data: null, error: options.insertError ?? null },
        delete: { data: null, error: options.deleteError ?? null },
    }) as any;
}

describe('isValidCategory', () => {
    it('acepta las 6 categorías válidas', () => {
        const validCats: OptOutCategory[] = ['nudges', 'mensajes', 'resenas', 'invitaciones', 'recordatorios', 'all'];
        for (const c of validCats) {
            assert.equal(isValidCategory(c), true, `${c} debería ser válida`);
        }
    });

    it('rechaza categorías inválidas', () => {
        assert.equal(isValidCategory('spam'), false);
        assert.equal(isValidCategory(''), false);
        assert.equal(isValidCategory('NUDGES'), false); // case-sensitive
        assert.equal(isValidCategory('nudges;drop table'), false);
    });
});

describe('hasOptedOut', () => {
    it('retorna true si hay fila match', async () => {
        const client = makeStubClient({ selectRows: [{ id: 'abc' }] });
        const result = await hasOptedOut('user-1', 'nudges', client);
        assert.equal(result, true);
    });

    it('retorna false si no hay fila match', async () => {
        const client = makeStubClient({ selectRows: [] });
        const result = await hasOptedOut('user-1', 'nudges', client);
        assert.equal(result, false);
    });

    it('fail-open: retorna false si la query lanza error', async () => {
        const client = makeStubClient({ selectError: { message: 'BD timeout' } });
        const result = await hasOptedOut('user-1', 'nudges', client);
        assert.equal(result, false);
    });

    it('retorna false con authUserId vacío', async () => {
        const client = makeStubClient({ selectRows: [{ id: 'x' }] });
        const result = await hasOptedOut('', 'nudges', client);
        assert.equal(result, false);
    });
});

describe('recordOptOut', () => {
    it('retorna true en insert exitoso', async () => {
        const client = makeStubClient({ insertError: null });
        const result = await recordOptOut('user-1', 'mensajes', 'email_link', client);
        assert.equal(result, true);
    });

    it('idempotente: retorna true si ya existe (error 23505 unique_violation)', async () => {
        const client = makeStubClient({ insertError: { message: 'duplicate', code: '23505' } });
        const result = await recordOptOut('user-1', 'mensajes', 'email_link', client);
        assert.equal(result, true);
    });

    it('retorna false en error distinto a unique_violation', async () => {
        const client = makeStubClient({ insertError: { message: 'policy violation', code: '42501' } });
        const result = await recordOptOut('user-1', 'mensajes', 'email_link', client);
        assert.equal(result, false);
    });

    it('rechaza authUserId vacío', async () => {
        const client = makeStubClient({ insertError: null });
        const result = await recordOptOut('', 'mensajes', 'email_link', client);
        assert.equal(result, false);
    });
});

describe('recordOptIn', () => {
    it('retorna true en delete exitoso', async () => {
        const client = makeStubClient({ deleteError: null });
        const result = await recordOptIn('user-1', 'mensajes', client);
        assert.equal(result, true);
    });

    it('retorna false en error de BD', async () => {
        const client = makeStubClient({ deleteError: { message: 'policy violation' } });
        const result = await recordOptIn('user-1', 'mensajes', client);
        assert.equal(result, false);
    });
});
