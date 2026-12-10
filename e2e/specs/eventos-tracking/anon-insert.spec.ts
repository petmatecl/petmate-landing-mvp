// e2e/specs/eventos-tracking/anon-insert.spec.ts
// ---------------------------------------------------------------------------
// Sprint eventos-fix (2026-12-10) — verifica el contrato anon/eventos_tracking:
//   (a) anon PUEDE insertar un evento (RLS INSERT policy habilita);
//   (b) anon NO PUEDE leer la tabla (RLS SELECT ausente / restrictiva);
//   (c) el .insert() sin .select() fire-and-forget devuelve 201 No Content.
//
// Contrato descubierto en el bug `eventos_tracking vacía en prod`: los 3
// call sites de ServiceDetailView.tsx usaban `void supabase.from(...).insert(...)`
// que crea el builder thenable pero NO dispara el fetch (PostgrestBuilder
// solo activa `fetch()` en `.then()`). Fix: cambiar a `.then(noop, noop)`.
//
// Este spec valida que, independiente del fix en código del cliente,
// el contrato REST + RLS permite exactly lo que la ficha necesita:
//   anon → INSERT OK (sin SELECT), SELECT prohibido.
//
// Corre contra staging (E2E_SUPABASE_URL + E2E_SUPABASE_ANON_KEY).
// Cero storageState — el REST se hace raw con la anon key.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';

test.describe('eventos_tracking RLS contract', () => {
    test('anon puede INSERT vista_servicio sin devolver filas (201 No Content)', async () => {
        const supabaseUrl = process.env.E2E_SUPABASE_URL;
        const anonKey = process.env.E2E_SUPABASE_ANON_KEY;
        expect(supabaseUrl, 'E2E_SUPABASE_URL requerido').toBeTruthy();
        expect(anonKey, 'E2E_SUPABASE_ANON_KEY requerido').toBeTruthy();

        // Servicio real de staging tolerado — el insert referencia servicio_id;
        // si el FK apunta a uuid inexistente, Postgres devuelve 409. Usamos
        // un UUID válido en formato (el handler igual logs cero si no
        // existe, pero RLS check viene primero y 23503 FK violation vale
        // como evidencia de que la policy INSERT no bloqueó).
        const fakeServicioId = '00000000-0000-0000-0000-000000000001';

        const response = await fetch(`${supabaseUrl}/rest/v1/eventos_tracking`, {
            method: 'POST',
            headers: {
                'apikey': anonKey!,
                'Authorization': `Bearer ${anonKey}`,
                'Content-Type': 'application/json',
                // Default supabase-js v2 — return minimal (sin body).
                // Si el bug era que PO decía "return=representation", este
                // header lo descarta explicitamente para que SELECT policy
                // no sea requisito.
                'Prefer': 'return=minimal',
            },
            body: JSON.stringify({
                tipo: 'vista_servicio',
                servicio_id: fakeServicioId,
                metadata: { source: 'e2e-anon-insert-spec' },
            }),
        });

        // 201 No Content = RLS INSERT policy OK + default minimal return.
        // 409 (FK violation) = RLS INSERT PASSED, pero FK falla (aún valida
        // la policy porque RLS se evalúa ANTES del FK check).
        // 401/403 = RLS INSERT policy FALTA o es restrictiva — este es el
        // bug que estaríamos documentando con un fail.
        expect(
            [201, 409].includes(response.status),
            `anon INSERT debe responder 201 o 409 (FK violation si el UUID no existe), ` +
            `no 401/403. Si falla: RLS INSERT policy faltante para anon. ` +
            `Status real: ${response.status} ${await response.text().catch(() => '')}`,
        ).toBe(true);
    });

    test('anon NO puede SELECT eventos_tracking (RLS SELECT ausente)', async () => {
        const supabaseUrl = process.env.E2E_SUPABASE_URL;
        const anonKey = process.env.E2E_SUPABASE_ANON_KEY;
        expect(supabaseUrl).toBeTruthy();
        expect(anonKey).toBeTruthy();

        const response = await fetch(`${supabaseUrl}/rest/v1/eventos_tracking?select=id&limit=1`, {
            method: 'GET',
            headers: {
                'apikey': anonKey!,
                'Authorization': `Bearer ${anonKey}`,
                'Accept': 'application/json',
            },
        });

        // RLS SELECT sin policy para anon → PostgREST retorna 200 con [] vacío
        // (RLS filtra, no rechaza). Verificamos que aunque la tabla tenga
        // filas reales (y este spec insertó una arriba), anon NO ve nada.
        expect(response.status, 'SELECT devuelve 200 con body vacío (RLS filtra)').toBe(200);
        const body = await response.json();
        expect(Array.isArray(body), 'SELECT devuelve array').toBe(true);
        expect(body.length, 'anon NO debe leer filas de eventos_tracking').toBe(0);
    });
});
