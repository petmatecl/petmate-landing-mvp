import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { createClient } from '@supabase/supabase-js';
import { resend } from '../../../lib/resend';
import { skipIfNonProd, validateCronRequest } from '../../../lib/cronGuard';
import { withCronRun } from '../../../lib/cronRuns';
import { signUnsubscribeToken } from '../../../lib/unsubscribeToken';
import { render } from '@react-email/render';
import { ReactivacionEmail } from '../../../components/Emails/ReactivacionEmail';

/**
 * Sprint Fix B — correo de reactivación (2026-12-07, cola activa C3).
 *
 * Diseño:
 *   - Query: proveedores con estado='aprobado' + auth.users.last_sign_in_at
 *     < now() - 30 días + proveedores.email_reactivacion_at IS NULL.
 *   - Idempotencia: por proveedor el email sale UNA sola vez (flag
 *     email_reactivacion_at al enviar). Re-envíos futuros requieren
 *     otra pieza del journey (sprint aparte).
 *   - Feature flag: `FIX_B_ENABLED` (server-only, NO prefijo
 *     NEXT_PUBLIC_ — el flag no debe quedar expuesto al bundle del
 *     cliente). Default 'false'. Mientras 'false': el endpoint
 *     responde `flag_off` sin tocar BD ni enviar. El PO lo pone
 *     'true' en Vercel env vars (scope Production) tras GO explícito
 *     post-review.
 *   - dryRun mode (?dryRun=1 default): corre SELECTs idénticos al modo
 *     real + retorna lista de candidatos enmascarados + count.
 *     NO llama resend.emails.send ni UPDATE. Útil para que el PO vea
 *     a cuántos afectaría antes de encender la flag.
 *   - Live mode (flag ON + dryRun=0): envía + UPDATE
 *     email_reactivacion_at.
 *
 * PRECONDICIÓN SQL (ejecuta el PO antes del primer live run):
 *
 *   ALTER TABLE proveedores
 *     ADD COLUMN IF NOT EXISTS email_reactivacion_at timestamptz;
 *
 *   -- RPC que cruza auth.users.last_sign_in_at con proveedores (el
 *   -- schema auth NO es accesible vía REST, por eso un RPC SECURITY
 *   -- DEFINER con SET search_path TO 'public, auth' + GRANT EXECUTE
 *   -- a service_role).
 *   CREATE OR REPLACE FUNCTION public.proveedores_candidatos_reactivacion(
 *     p_dias_inactivo integer DEFAULT 30,
 *     p_limit integer DEFAULT 30
 *   )
 *   RETURNS TABLE (
 *     id uuid, auth_user_id uuid, nombre text, email text,
 *     last_sign_in_at timestamptz, dias_inactivo integer
 *   )
 *   LANGUAGE plpgsql
 *   SECURITY DEFINER
 *   SET search_path TO 'public, auth'
 *   AS $$
 *   BEGIN
 *     RETURN QUERY
 *     SELECT
 *       p.id, p.auth_user_id, p.nombre, u.email,
 *       u.last_sign_in_at,
 *       GREATEST(0, EXTRACT(DAY FROM (now() - u.last_sign_in_at)))::integer AS dias_inactivo
 *     FROM public.proveedores p
 *     JOIN auth.users u ON u.id = p.auth_user_id
 *     WHERE p.estado = 'aprobado'
 *       AND p.email_reactivacion_at IS NULL
 *       AND u.last_sign_in_at IS NOT NULL
 *       AND u.last_sign_in_at < now() - (p_dias_inactivo || ' days')::interval
 *     ORDER BY u.last_sign_in_at ASC
 *     LIMIT p_limit;
 *   END; $$;
 *
 *   GRANT EXECUTE ON FUNCTION public.proveedores_candidatos_reactivacion(integer, integer)
 *     TO service_role;
 *
 * Schedule: pendiente agregar a vercel.json cuando el PO encienda la
 * flag. Propuesta inicial: `0 14 * * 1` (lunes 14:00 UTC = 11:00 CLT
 * — ventana laboral, no spam fin de semana).
 */

const FIX_B_ENABLED = process.env.FIX_B_ENABLED === 'true';

async function handler(
    req: NextApiRequest,
    res: NextApiResponse,
    ctx: { recordEnd: (status: 'success' | 'error' | 'skipped_env' | 'skipped_guard', details?: Record<string, unknown> | null) => Promise<void> }
) {
    if (!validateCronRequest(req, res)) {
        await ctx.recordEnd('skipped_guard', { reason: 'validateCronRequest' });
        return;
    }
    if (skipIfNonProd(req, res)) {
        await ctx.recordEnd('skipped_env', { env: process.env.VERCEL_ENV ?? 'unknown' });
        return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
        await ctx.recordEnd('error', { reason: 'missing_config' });
        return res.status(500).json({ error: 'Missing config' });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey);
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.pawnecta.com';

    const isDryRun = req.query.dryRun === '1' || req.query.dryRun === 'true';

    // Masker local — primer char + *** + @dominio.
    const maskEmailLocal = (email: string | null | undefined): string => {
        if (!email) return '';
        return email.replace(/^(.)([^@]*)(@.*)$/, '$1***$3');
    };

    try {
        // Flag OFF: no toca BD, responde 'flag_off' con count simulado
        // via dryRun del RPC (útil para que el PO vea el universo
        // esperable antes de encender).
        if (!FIX_B_ENABLED && !isDryRun) {
            await ctx.recordEnd('skipped_guard', { reason: 'flag_off' });
            return res.status(200).json({
                ok: true,
                mode: 'flag_off',
                message: 'Fix B flag apagado. Encender FIX_B_ENABLED (server-only) tras GO del PO.',
                sent: 0,
            });
        }

        // RPC retorna hasta 30 candidatos ordenados por inactividad más
        // antigua primero (si existen >30, el próximo run los toma —
        // cron semanal da ventana ancha).
        const { data: candidatos, error: rpcErr } = await supabaseAdmin.rpc(
            'proveedores_candidatos_reactivacion',
            { p_dias_inactivo: 30, p_limit: 30 }
        );
        if (rpcErr) throw rpcErr;

        const lista = (candidatos || []) as Array<{
            id: string;
            auth_user_id: string;
            nombre: string;
            email: string;
            last_sign_in_at: string;
            dias_inactivo: number;
        }>;

        // Modo dryRun: devolver lista enmascarada + conteo, cero envío.
        if (isDryRun) {
            const enmascarados = lista.map(c => ({
                nombre: c.nombre,
                email: maskEmailLocal(c.email),
                dias_inactivo: c.dias_inactivo,
            }));
            await ctx.recordEnd('success', {
                mode: 'dryRun',
                count: lista.length,
                flag_enabled: FIX_B_ENABLED,
            });
            return res.status(200).json({
                ok: true,
                mode: 'dryRun',
                flag_enabled: FIX_B_ENABLED,
                count: lista.length,
                candidatos: enmascarados,
            });
        }

        // Modo live (flag ON + dryRun=0): envía + UPDATE idempotente.
        const unsubSecret = process.env.UNSUBSCRIBE_TOKEN_SECRET;
        let sent = 0;
        let errors = 0;
        for (const c of lista) {
            try {
                const unsubToken = unsubSecret
                    ? signUnsubscribeToken(c.auth_user_id, unsubSecret)
                    : '';
                const unsubscribeUrl = unsubToken
                    ? `${siteUrl}/api/unsubscribe?token=${unsubToken}`
                    : undefined;
                const panelUrl = `${siteUrl}/proveedor`;

                const html = await render(
                    ReactivacionEmail({
                        nombre: c.nombre,
                        diasInactivo: c.dias_inactivo,
                        panelUrl,
                        unsubscribeUrl,
                    })
                );

                const { error: sendErr } = await resend.emails.send({
                    from: 'Pawnecta <noreply@send.pawnecta.com>',
                    to: c.email,
                    subject: `${c.nombre}, tu perfil de Pawnecta te espera`,
                    html,
                });
                if (sendErr) {
                    errors++;
                    continue;
                }

                // Marca enviado (idempotencia).
                await supabaseAdmin
                    .from('proveedores')
                    .update({ email_reactivacion_at: new Date().toISOString() })
                    .eq('id', c.id);
                sent++;
            } catch {
                errors++;
            }
        }

        await ctx.recordEnd('success', { mode: 'live', sent, errors, candidatos_total: lista.length });
        return res.status(200).json({ ok: true, mode: 'live', sent, errors, candidatos_total: lista.length });
    } catch (err) {
        await ctx.recordEnd('error', { reason: 'catch_outer', message: (err as Error).message });
        return res.status(500).json({ error: (err as Error).message });
    }
}

export default wrapApiHandlerWithSentry(withCronRun('fix-b-reactivacion', handler), '/api/cron/fix-b-reactivacion');
