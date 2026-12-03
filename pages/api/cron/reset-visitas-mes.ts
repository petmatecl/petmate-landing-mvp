import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { createClient } from '@supabase/supabase-js';
import { skipIfNonProd, validateCronRequest } from '../../../lib/cronGuard';
import { recordCronRunStart, recordCronRunEnd } from '../../../lib/cronRuns';

/**
 * Cron: resetea visitas_mes a 0 en servicios_publicados y proveedores.
 * Schedule: "0 0 1 * *" (1ro de cada mes a las 00:00 UTC).
 *
 * Pattern de auth idéntico a los otros crons del proyecto:
 *   Authorization: Bearer ${CRON_SECRET}  (Vercel cron)
 *   o x-cron-secret: ${CRON_SECRET}        (manual / external scheduler)
 */
const CRON_NAME = 'reset-visitas-mes';

async function handler(req: NextApiRequest, res: NextApiResponse) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseAdmin = (supabaseUrl && serviceKey) ? createClient(supabaseUrl, serviceKey) : null;

    // Record start aunque los guards rechacen — para distinguir
    // "no corrió" de "corrió + skipped" en cron_runs.
    const runId = supabaseAdmin ? await recordCronRunStart(CRON_NAME, supabaseAdmin) : null;

    if (!validateCronRequest(req, res)) {
        if (supabaseAdmin) await recordCronRunEnd(runId, 'skipped_guard', { reason: 'validateCronRequest' }, supabaseAdmin);
        return;
    }
    if (skipIfNonProd(req, res)) {
        if (supabaseAdmin) await recordCronRunEnd(runId, 'skipped_env', { env: process.env.VERCEL_ENV ?? 'unknown' }, supabaseAdmin);
        return;
    }

    if (!supabaseAdmin) {
        return res.status(500).json({ error: 'Missing config' });
    }

    try {
        const { data, error } = await supabaseAdmin.rpc('reset_visitas_mes');

        if (error) {
            console.error('[cron/reset-visitas-mes] RPC error:', error);
            await recordCronRunEnd(runId, 'error', { message: error.message }, supabaseAdmin);
            return res.status(500).json({ error: 'Internal error' });
        }

        await recordCronRunEnd(runId, 'success', { rows_affected: data ?? 0 }, supabaseAdmin);
        return res.status(200).json({ ok: true, rows_affected: data ?? 0 });
    } catch (err: any) {
        console.error('[cron/reset-visitas-mes] failed:', err);
        await recordCronRunEnd(runId, 'error', { message: String(err?.message || err) }, supabaseAdmin);
        return res.status(500).json({ error: 'Internal error' });
    }
}

export default wrapApiHandlerWithSentry(handler, '/api/cron/reset-visitas-mes');
