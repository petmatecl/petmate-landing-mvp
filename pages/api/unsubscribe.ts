// pages/api/unsubscribe.ts
// ---------------------------------------------------------------------------
// Sprint EMAILS-UNSUBSCRIBE-UNIFIED PR 1 (2026-12-01) — endpoint ampliado
// para soportar múltiples categorías via tabla `email_opt_outs` (migrada
// por PO 2026-12-01 ~15:10 UTC).
//
// Legacy (original Sprint PROVEEDOR-PERFIL-NUDGE-7D 2026-11-26):
//   GET /api/unsubscribe?u=<auth_user_id>&t=<token>
//   → UPDATE proveedores SET nudge_opt_out=true + redirect /unsubscribe-ok.
//
// Nuevo (unificado):
//   GET /api/unsubscribe?u=<auth_user_id>&t=<token>&c=<category>
//   → INSERT en email_opt_outs (auth_user_id, category, source='email_link')
//     + redirect /unsubscribe-ok.
//   Categorías válidas: nudges | mensajes | resenas | invitaciones |
//     recordatorios | all.
//
// Compat ventana 90d (hasta 2027-03-01):
//   Si `c` falta o es 'nudges' → double-write: legacy UPDATE + nuevo INSERT
//   con source='migration_legacy_link'. Mantiene los 2 paths funcionando
//   para links ya enviados sin `c` + nuevos emails ya con `c=nudges`.
//
// Seguridad: el link en el email carga `token` = HMAC-SHA256 del
// auth_user_id con secret `UNSUBSCRIBE_SECRET` (env). El endpoint
// verifica el token antes de updater. Previene que attacker enumere
// auth_user_ids para desuscribir en masa.
//
// Spec: docs/planes/emails-unsubscribe-unified-20261127.md.
// Compat token V2 TTL 30d: H2 cutoff legacy 2026-12-27 (lib/unsubscribeToken.ts).
// ---------------------------------------------------------------------------
import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { createClient } from '@supabase/supabase-js';
import { logSupabaseError } from '../../lib/logSupabaseError';
import { verifyUnsubscribeToken } from '../../lib/unsubscribeToken';
import { recordOptOut, isValidCategory } from '../../lib/emailOptOuts';

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { u, t, c } = req.query;
    if (typeof u !== 'string' || typeof t !== 'string' || !u || !t) {
        return res.status(400).json({ error: 'Missing u or t params' });
    }

    // Category param opcional. Si viene, debe ser válido (whitelist).
    // Si no viene, default = 'nudges' (compat legacy).
    const categoryParam = typeof c === 'string' ? c : 'nudges';
    if (!isValidCategory(categoryParam)) {
        return res.status(400).json({ error: 'Invalid category' });
    }
    const category = categoryParam;

    const secret = process.env.UNSUBSCRIBE_SECRET;
    if (!secret) {
        console.error('[unsubscribe] UNSUBSCRIBE_SECRET env missing');
        return res.status(500).json({ error: 'Server misconfigured' });
    }

    if (!verifyUnsubscribeToken(u, t, secret)) {
        return res.status(403).json({ error: 'Invalid token' });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
        return res.status(500).json({ error: 'Missing supabase config' });
    }
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    // Flow unificado: INSERT en email_opt_outs (idempotente por UNIQUE).
    const sourceLabel = c ? 'email_link' : 'migration_legacy_link';
    const optOutOk = await recordOptOut(u, category, sourceLabel, supabaseAdmin);
    if (!optOutOk) {
        console.error('[unsubscribe] recordOptOut failed', { authUserId: u, category });
        // Fall through — intentamos legacy update igual para no dejar user sin opt-out.
    }

    // Compat legacy: si category='nudges', también UPDATE proveedores.nudge_opt_out=true.
    // Ventana 90d (hasta 2027-03-01) — permite que los crons que aún leen
    // `proveedores.nudge_opt_out` directo sigan skippeando al user. Cuando
    // el cron migre a leer vía hasOptedOut() y la ventana cierre, este
    // double-write se puede eliminar.
    if (category === 'nudges') {
        const { data, error } = await supabaseAdmin
            .from('proveedores')
            .update({ nudge_opt_out: true })
            .eq('auth_user_id', u)
            .select('id');
        logSupabaseError('api:unsubscribe:legacy_update', error, { authUserId: u });
        // Si no hay provider con ese auth_user_id, igual seguimos — puede ser
        // un tutor o un auth_user_id válido sin fila en proveedores. El
        // registro en email_opt_outs cubre ambos casos.
        if (error && !data) {
            // Error de BD en legacy update: igual redirigimos, el email_opt_outs
            // ya quedó registrado.
            console.error('[unsubscribe] legacy update error:', error.message);
        }
    }

    // Idempotency + no enumeration disclosure: siempre redirect 302 a /unsubscribe-ok.
    return res.redirect(302, '/unsubscribe-ok');
}

export default wrapApiHandlerWithSentry(handler, '/api/unsubscribe');
