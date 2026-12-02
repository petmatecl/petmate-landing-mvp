// lib/cronRuns.ts
// ---------------------------------------------------------------------------
// Sprint CRON-RUNS (2026-12-01). Helper para registrar ejecuciones de cron
// en la tabla `public.cron_runs`.
//
// Patrón recomendado — `withCronRun` wrapper (para crons complejos):
//
//   export default wrapApiHandlerWithSentry(
//       withCronRun('nombre-del-cron', async (req, res, { recordEnd }) => {
//           if (!validateCronRequest(req, res)) { recordEnd('skipped_guard'); return; }
//           ...
//       }),
//       '/api/cron/nombre',
//   );
//
// Patrón directo (para crons simples con lógica inline):
//   const runId = await recordCronRunStart('nombre', supabaseAdmin);
//   try { ...; await recordCronRunEnd(runId, 'success', { count }, supabaseAdmin); }
//   catch (err) { await recordCronRunEnd(runId, 'error', { ... }, supabaseAdmin); throw err; }
//
// Fail-safe: si la BD falla (RLS, red, timeout), los helpers NO tiran —
// el cron productivo sigue. El log se pierde solo para esa invocación.
// Prioriza correctitud del cron sobre observabilidad propia.
// ---------------------------------------------------------------------------
import type { NextApiRequest, NextApiResponse } from 'next';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

export type CronRunStatus = 'success' | 'error' | 'skipped_env' | 'skipped_guard';

/**
 * INSERT `status='started'`. Retorna el id de la fila (uuid) para que el
 * caller pueda cerrarla después con `recordCronRunEnd`. Si el INSERT falla,
 * retorna null — el caller puede ignorar `null` y seguir (los crons no
 * dependen del registro).
 */
export async function recordCronRunStart(
    cronName: string,
    supabaseAdmin: SupabaseClient,
): Promise<string | null> {
    try {
        const { data, error } = await supabaseAdmin
            .from('cron_runs')
            .insert({ cron_name: cronName, status: 'started' })
            .select('id')
            .single();
        if (error) {
            console.warn(`[cronRuns] start insert failed for ${cronName}:`, error.message);
            return null;
        }
        return data?.id ?? null;
    } catch (err) {
        console.warn(`[cronRuns] start threw for ${cronName}:`, err);
        return null;
    }
}

/**
 * UPDATE con status final + ended_at + details. Si `runId` es null (porque
 * el start falló), no hace nada. Si el UPDATE falla, log y return silente.
 */
export async function recordCronRunEnd(
    runId: string | null,
    status: CronRunStatus,
    details: Record<string, unknown> | null,
    supabaseAdmin: SupabaseClient,
): Promise<void> {
    if (!runId) return;
    try {
        const { error } = await supabaseAdmin
            .from('cron_runs')
            .update({
                status,
                ended_at: new Date().toISOString(),
                details: details ?? null,
            })
            .eq('id', runId);
        if (error) {
            console.warn(`[cronRuns] end update failed for ${runId}:`, error.message);
        }
    } catch (err) {
        console.warn(`[cronRuns] end threw for ${runId}:`, err);
    }
}

/**
 * Wrapper que instrumenta un cron handler con start/end automáticos. El
 * handler recibe un `{ recordEnd }` helper para marcar skipped_guard /
 * skipped_env cuando los guards rechazan. Si el handler cierra la
 * response (res.writableEnded) sin llamar a recordEnd, el wrapper
 * registra success por default.
 *
 * Se recomienda llamar `recordEnd(...)` explícitamente antes de cada
 * `return` del handler para que `details` lleve payload útil.
 *
 * Fail-safe: el helper NO depende de que la BD responda. Si Supabase
 * config falta, degrada a no-op.
 */
export type CronHandler = (
    req: NextApiRequest,
    res: NextApiResponse,
    ctx: {
        supabaseAdmin: SupabaseClient | null;
        recordEnd: (status: CronRunStatus, details?: Record<string, unknown> | null) => Promise<void>;
    },
) => Promise<void> | void;

export function withCronRun(cronName: string, handler: CronHandler) {
    return async function wrappedCronHandler(req: NextApiRequest, res: NextApiResponse) {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
        const supabaseAdmin = (supabaseUrl && serviceKey)
            ? createClient(supabaseUrl, serviceKey)
            : null;

        const runId = supabaseAdmin ? await recordCronRunStart(cronName, supabaseAdmin) : null;
        let endedByHandler = false;
        const recordEnd = async (status: CronRunStatus, details: Record<string, unknown> | null = null) => {
            if (endedByHandler) return;
            endedByHandler = true;
            if (supabaseAdmin) await recordCronRunEnd(runId, status, details, supabaseAdmin);
        };

        try {
            await handler(req, res, { supabaseAdmin, recordEnd });
            // Si el handler cerró response sin llamar recordEnd, asumimos
            // success con payload mínimo (status code del response).
            if (!endedByHandler) {
                const code = res.statusCode;
                await recordEnd(code >= 200 && code < 300 ? 'success' : 'error', { statusCode: code });
            }
        } catch (err: any) {
            await recordEnd('error', { message: String(err?.message || err), stack: err?.stack?.split('\n').slice(0, 3).join(' | ') });
            throw err;
        }
    };
}
