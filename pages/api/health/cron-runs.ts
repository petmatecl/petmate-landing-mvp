// pages/api/health/cron-runs.ts
// ----------------------------------------------------------------------------
// Endpoint de salud para observabilidad de crons.
// Sprint cron-health (2026-12-02, pedido PO 2026-12-02 + ajuste PO mismo día
// sobre scope del token) — extensión al workflow
// `.github/workflows/smoke-prod-diario.yml` para alertar via Telegram si un
// cron diario no registró corrida en las últimas 26 horas.
//
// Diseño:
// - Lee `public.cron_runs` con service role (credenciales viven solo en
//   Vercel runtime, nunca expuestas al GitHub runner).
// - Retorna por cada cron canónico: {name, hours_ago}. Nada más. No
//   last_run_at, no is_stale, no checked_at, no umbral. El cliente
//   (workflow smoke-prod-diario) compara contra su propio umbral.
// - Protegido por HEALTH_CHECK_TOKEN **dedicado y de solo lectura** —
//   no reutiliza CRON_SECRET (ese autoriza a disparar crons que envían
//   correos y no debe copiarse a GitHub Secrets).
// - Comparación del token en tiempo constante (timingSafeEqual) para
//   neutralizar oráculo de bytes vía timing.
// - 401 sin cuerpo-pista si el token falta o no coincide. Cero body
//   diferente entre "token ausente" y "token mal". Cero logs del valor
//   recibido — zero oráculo.
// - Zero PII. Solo nombres de cron + horas decimales.
//
// Lista canónica de crons diarios: hardcoded en CRONES_DIARIOS. Cuando se
// agrega un cron nuevo al `vercel.json` con frecuencia diaria o menor,
// agregarlo acá para que el watchdog lo cubra. `reset-visitas-mes` NO va
// porque es mensual (schedule `0 0 1 * *` — primer día del mes); su ausencia
// 25 de los 30 días es esperada y alertar sería ruido.
// ----------------------------------------------------------------------------
import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { timingSafeEqual } from 'crypto';

const CRONES_DIARIOS = [
    'invitacion-resenas',
    'recordatorio-mensajes',
    'recordatorio-onboarding',
    'recordatorio-reserva',
    'cleanup-visitas-tracking',
] as const;

type CronHealth = {
    name: string;
    hours_ago: number | null;
};

function verifyHealthToken(req: NextApiRequest): boolean {
    const expected = process.env.HEALTH_CHECK_TOKEN;
    if (!expected) return false;
    const authHeader = req.headers.authorization;
    const provided = authHeader?.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;
    if (!provided) return false;
    const providedBuf = Buffer.from(provided);
    const expectedBuf = Buffer.from(expected);
    if (providedBuf.length !== expectedBuf.length) return false;
    try {
        return timingSafeEqual(providedBuf, expectedBuf);
    } catch {
        return false;
    }
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(401).end();
    }
    if (!verifyHealthToken(req)) {
        return res.status(401).end();
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
        return res.status(500).end();
    }
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    const { data, error } = await supabaseAdmin
        .from('cron_runs')
        .select('cron_name, started_at')
        .in('cron_name', CRONES_DIARIOS as unknown as string[])
        .order('started_at', { ascending: false });

    if (error) {
        return res.status(500).end();
    }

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
            return { name, hours_ago: null };
        }
        const hoursAgo = (nowMs - new Date(lastIso).getTime()) / 36e5;
        return { name, hours_ago: Math.round(hoursAgo * 10) / 10 };
    });

    return res.status(200).json({ crons });
}

export default handler;
