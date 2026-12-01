import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { createClient } from '@supabase/supabase-js';
import { skipIfNonProd, validateCronRequest } from '../../../lib/cronGuard';
import { recordCronRunStart, recordCronRunEnd } from '../../../lib/cronRuns';

/**
 * Cron: elimina filas de visitas_tracking con created_at > 7 días.
 * Schedule: "0 3 * * *" (3 AM UTC diario).
 *
 * El TTL de 7 días está alineado con la ventana del rate limit
 * (1 visita por visitor por día UTC) — más allá no aporta valor.
 */
const CRON_NAME = 'cleanup-visitas-tracking';

async function handler(req: NextApiRequest, res: NextApiResponse) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseAdmin = (supabaseUrl && serviceKey) ? createClient(supabaseUrl, serviceKey) : null;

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
        const { data, error } = await supabaseAdmin.rpc('cleanup_visitas_tracking');

        if (error) {
            console.error('[cron/cleanup-visitas-tracking] RPC error:', error);
            await recordCronRunEnd(runId, 'error', { message: error.message }, supabaseAdmin);
            return res.status(500).json({ error: 'Internal error' });
        }

        await recordCronRunEnd(runId, 'success', { rows_deleted: data ?? 0 }, supabaseAdmin);
        return res.status(200).json({ ok: true, rows_deleted: data ?? 0 });
    } catch (err: any) {
        console.error('[cron/cleanup-visitas-tracking] failed:', err);
        await recordCronRunEnd(runId, 'error', { message: String(err?.message || err) }, supabaseAdmin);
        return res.status(500).json({ error: 'Internal error' });
    }
}

export default wrapApiHandlerWithSentry(handler, '/api/cron/cleanup-visitas-tracking');
