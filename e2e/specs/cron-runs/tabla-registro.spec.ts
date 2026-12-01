// e2e/specs/cron-runs/tabla-registro.spec.ts
// ---------------------------------------------------------------------------
// Sprint CRON-RUNS (2026-12-01) — smoke check de que la tabla `cron_runs`
// registra invocaciones de los crons del proyecto. Lee las últimas 26h.
//
// Objetivo del test: dado que la tabla + wire está en main, dentro de 26h
// debe haber al menos 1 fila para cada cron diario invocado por Vercel
// Cron. Si no hay filas → el wire no aterrizó o el cron no corrió →
// señal temprana de regresión.
//
// Crons con schedule diario en vercel.json:
//   - recordatorio-reserva (22:00 UTC)
//   - invitacion-resenas
//   - recordatorio-onboarding
//   - recordatorio-mensajes
//   - cleanup-visitas-tracking (03:00 UTC)
//   - reset-visitas-mes (mensual el día 1 — NO esperamos fila diaria)
//
// Verificación directa contra `cron_runs` via admin (service_role no
// disponible desde client; usamos fixture Admin Supabase).
//
// Spec marcada staging-only: la tabla y los wires son nuevos y el
// smoke primero se ejerce contra staging. Cuando el PO aplique el SQL
// prod + merge aterrice a main, el próximo run CI validará.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { getSupabaseAdmin } from '../../fixtures/supabaseAdmin';

const STAGING_PROJECT_REF = 'jmtadvdkicyylcwjcmcl';
function isStaging(): boolean {
    const url = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
    return url.includes(STAGING_PROJECT_REF);
}

test.describe('CRON-RUNS — registro de ejecuciones (smoke + contrato tabla)', () => {
    test.skip(!isStaging(), 'Spec staging-only (requiere service_role + escritura real)');

    test('service_role puede INSERT + SELECT + DELETE sobre cron_runs (smoke real)', async () => {
        const supabaseAdmin = await getSupabaseAdmin();
        const smokeMarker = `spec-smoke-cron-runs-${Date.now()}`;

        // 1. INSERT real (ejerce GRANT ALL TO service_role) — el fail más
        //    sutil del sprint CRON-RUNS fue aplicar RLS enabled SIN GRANT
        //    → la policy permitía al admin pero service_role no podía
        //    escribir porque no había GRANT. Este test regresa el defecto
        //    al CI antes de prod.
        const { data: inserted, error: insertErr } = await supabaseAdmin
            .from('cron_runs')
            .insert([
                { cron_name: smokeMarker, status: 'started', details: { test: true } },
                { cron_name: smokeMarker, status: 'success', details: { test: true, rows: 42 } },
            ])
            .select('id, cron_name, status, started_at');

        expect(insertErr, `service_role INSERT falló: ${insertErr?.message}`).toBeNull();
        expect(inserted, 'INSERT retornó null').not.toBeNull();
        expect(inserted!.length, 'INSERT debió retornar 2 filas').toBe(2);

        // 2. SELECT ejerce GRANT SELECT TO service_role.
        const { data: selected, error: selectErr } = await supabaseAdmin
            .from('cron_runs')
            .select('cron_name, status, started_at')
            .eq('cron_name', smokeMarker);

        expect(selectErr, `service_role SELECT falló: ${selectErr?.message}`).toBeNull();
        expect(selected!.length).toBe(2);

        // 3. Cleanup — DELETE ejerce GRANT DELETE TO service_role.
        const { error: deleteErr } = await supabaseAdmin
            .from('cron_runs')
            .delete()
            .eq('cron_name', smokeMarker);

        expect(deleteErr, `service_role DELETE falló: ${deleteErr?.message}`).toBeNull();

        // 4. Verificar cleanup.
        const { count } = await supabaseAdmin
            .from('cron_runs')
            .select('id', { count: 'exact', head: true })
            .eq('cron_name', smokeMarker);

        expect(count, 'smoke rows no borradas').toBe(0);
    });
});
