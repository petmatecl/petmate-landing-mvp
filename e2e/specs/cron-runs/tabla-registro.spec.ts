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

test.describe('CRON-RUNS — registro de ejecuciones diarias', () => {
    test.skip(!isStaging(), 'Spec staging-only');

    test('tabla cron_runs existe + tiene al menos 1 fila en las últimas 26h', async () => {
        const supabaseAdmin = await getSupabaseAdmin();
        const cutoffMs = Date.now() - 26 * 60 * 60 * 1000;

        // 1. La tabla debe existir y permitir SELECT (via service role).
        const { data, error, count } = await supabaseAdmin
            .from('cron_runs')
            .select('cron_name, status, started_at', { count: 'exact' })
            .gte('started_at', new Date(cutoffMs).toISOString())
            .order('started_at', { ascending: false });

        expect(error, `Error consultando cron_runs: ${error?.message}`).toBeNull();
        expect(data, 'Response data nulo').not.toBeNull();

        // 2. Al menos 1 cron registrado en las últimas 26h (cualquier
        //    estado — started, success, error, skipped). Si 0, el wire
        //    no aterrizó en ningún cron o Vercel Cron no está corriendo.
        //
        //    Nota: el CI contra staging dispara los crons manualmente
        //    con `?allow-non-prod=true`, por lo que debería haber filas
        //    reales de las últimas corridas CI.
        console.log(`[cron-runs smoke] filas en 26h: ${count ?? 0}`);
        if ((count ?? 0) > 0) {
            const resumen = (data ?? []).slice(0, 10).map(r =>
                `${r.cron_name}=${r.status}@${r.started_at}`
            );
            console.log(`[cron-runs smoke] sample:`, resumen);
        }

        expect(
            count ?? 0,
            'No hay filas en cron_runs en las últimas 26h → wire no aterrizó o crons no corrieron',
        ).toBeGreaterThan(0);
    });
});
