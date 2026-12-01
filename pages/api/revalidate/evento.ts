import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { verifySession, isAdmin } from '../../../lib/apiAuth';
import { apiLimiter } from '../../../lib/rateLimit';

// Sprint PERF-EVENTOS-ISR (2026-12-01) — endpoint on-demand revalidation
// para /eventos + /eventos/[id]. Patrón F5 (ver revalidate/servicio.ts +
// revalidate/proveedor.ts).
//
// Diferencia vs servicio.ts: eventos solo los crea/edita/borra ADMIN
// (ver pages/admin/eventos/*). Por eso el gate es simple isAdmin,
// sin ownership check.
//
// Default: revalida ambos — /eventos/{id} + /eventos (lista). La lista
// se re-genera porque cualquier mutación (nuevo, edit nombre/fecha/flag
// publicado) afecta el render del listado. Pasar `cascadeLista: false`
// en el body para saltear la lista (edit de campos que no aparecen en el
// listado; marginal, raro).
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!(await apiLimiter(req, res))) return;

    const userId = await verifySession(req);
    if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!(await isAdmin(userId))) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    const body = (req.body ?? {}) as {
        eventoId?: unknown;
        cascadeLista?: unknown;
    };
    const eventoId = typeof body.eventoId === 'string' ? body.eventoId : '';
    if (!UUID_RE.test(eventoId)) {
        return res.status(400).json({ error: 'eventoId inválido' });
    }
    const cascadeLista = body.cascadeLista !== false;

    const tasks: Promise<unknown>[] = [res.revalidate(`/eventos/${eventoId}`)];
    if (cascadeLista) {
        tasks.push(res.revalidate('/eventos'));
    }

    const results = await Promise.allSettled(tasks);
    const errors = results
        .filter((r) => r.status === 'rejected')
        .map((r) => (r as PromiseRejectedResult).reason?.message ?? 'unknown');

    if (errors.length > 0) {
        console.error('[revalidate/evento] errores:', errors);
        return res.status(200).json({ revalidated: false, errors });
    }
    return res.status(200).json({ revalidated: true, cascadeLista });
}

export default wrapApiHandlerWithSentry(handler, '/api/revalidate/evento');
