// pages/api/health/cron-runs.ts
// ----------------------------------------------------------------------------
// Endpoint de salud para observabilidad de crons.
// Sprint cron-health (2026-12-02, pedido PO 2026-12-02) — extensión al
// workflow `.github/workflows/smoke-prod-diario.yml` para alertar via
// Telegram si un cron diario no registró corrida en las últimas 26 horas.
//
// Diseño:
// - Lee `public.cron_runs` con service role (credenciales viven solo en
//   Vercel runtime, nunca expuestas al GitHub runner).
// - Retorna por cada cron canónico:
//     {name, last_run_at, hours_ago, is_stale (hours_ago >= 26 OR null)}
// - Protegido por CRON_SECRET bearer (mismo que ya protege los crons
//   productivos — cero env var nueva).
// - Zero PII. Solo nombres de cron + timestamps + boolean.
//
// Lista canónica de crons diarios: hardcoded en CRONES_DIARIOS. Cuando se
// agrega un cron nuevo al `vercel.json` con frecuencia diaria o menor,
// agregarlo acá para que el watchdog lo cubra. `reset-visitas-mes` NO va
// porque es mensual (schedule `0 0 1 * *` — primer día del mes); su ausencia
// 25 de los 30 días es esperada y alertar sería ruido.
// ----------------------------------------------------------------------------
import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { validateCronRequest } from '../../../lib/cronGuard';

const CRONES_DIARIOS = [
    'invitacion-resenas',
    'recordatorio-mensajes',
    'recordatorio-onboarding',
    'recordatorio-reserva',
    'cleanup-visitas-tracking',
] as const;

const STALE_UMBRAL_HORAS = 26;

type CronHealth = {
    name: string;
    last_run_at: string | null;
    hours_ago: number | null;
    is_stale: boolean;
};

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!validateCronRequest(req, res)) return;
    // NO aplicamos skipIfNonProd: este endpoint debe funcionar en producción
    // (donde los crons registran) para que el workflow smoke-prod-diario pueda
    // consultarlo contra pawnecta.com. En staging devuelve datos de staging,
    // sin alarma — el workflow solo apunta a prod.

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
        return res.status(500).json({ error: 'Missing Supabase config' });
    }
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    // Una sola query: MAX(started_at) agrupado por cron_name. Rápida — la tabla
    // cron_runs tiene índice sobre (cron_name, started_at DESC) implícito por
    // el patrón de uso (ver migrations/20261201_cron_runs.sql).
    const { data, error } = await supabaseAdmin
        .from('cron_runs')
        .select('cron_name, started_at')
        .in('cron_name', CRONES_DIARIOS as unknown as string[])
        .order('started_at', { ascending: false });

    if (error) {
        return res.status(500).json({ error: 'cron_runs query failed', detail: error.message });
    }

    // Agrupar en memoria: el order DESC de arriba nos da el last_run_at con el
    // primer hit por cron_name.
    const lastByName = new Map<string, string>();
    for (const row of (data || [])) {
        if (!lastByName.has(row.cron_name)) {
            lastByName.set(row.cron_name, row.started_at);
        }
    }

    const nowMs = Date.now();
    const crons: CronHealth[] = CRONES_DIARIOS.map((name) => {
        const lastIso = lastByName.get(name) ?? null;
        if (!lastIso) {
            return { name, last_run_at: null, hours_ago: null, is_stale: true };
        }
        const hoursAgo = (nowMs - new Date(lastIso).getTime()) / 36e5;
        return {
            name,
            last_run_at: lastIso,
            hours_ago: Math.round(hoursAgo * 10) / 10,
            is_stale: hoursAgo >= STALE_UMBRAL_HORAS,
        };
    });

    const staleCount = crons.filter((c) => c.is_stale).length;

    return res.status(200).json({
        crons,
        stale_count: staleCount,
        umbral_horas: STALE_UMBRAL_HORAS,
        checked_at: new Date().toISOString(),
    });
}

export default handler;
