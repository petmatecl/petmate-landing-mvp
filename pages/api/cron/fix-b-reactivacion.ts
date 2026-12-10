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
 * Sprint Fix B — correo de reactivación. Actualizado 2026-12-09 al copy
 * aprobado por PO (dispatch vespertino) con segmentación A/B.
 *
 * Diseño:
 *   - Query vía RPC `proveedores_candidatos_reactivacion(p_dias_antiguedad=14)`:
 *     retorna proveedores aprobados con ≥14 días desde signup, sin servicios
 *     activos, email_reactivacion_at IS NULL, agrupados por segmento:
 *       - A: last_sign_in_at NOT NULL → ingresó alguna vez pero no publicó.
 *       - B: last_sign_in_at IS NULL → nunca ingresó después del signup.
 *   - Idempotencia: UPDATE email_reactivacion_at al enviar (un solo correo
 *     por proveedor en este tramo del journey).
 *   - Feature flag `FIX_B_ENABLED` (server-only, NO NEXT_PUBLIC_). Default
 *     'false'. El PO lo pone 'true' en Vercel scope Production tras GO.
 *   - dryRun mode (?dryRun=1): retorna lista enmascarada + conteo + breakdown
 *     por segmento. Cero resend.emails.send, cero UPDATE.
 *   - Live mode (flag ON + dryRun=0): envía con Reply-To contacto@pawnecta.com,
 *     CTA /proveedor?abrirServicio=1&src=reactivacion_{a|b}, segmento B incluye
 *     párrafo recuperar clave con link a /forgot-password (sin PII en URL).
 *
 * PRECONDICIÓN SQL (migration 20261208 — aplicar antes del primer live):
 *   - ALTER proveedores ADD COLUMN email_reactivacion_at timestamptz.
 *   - CREATE OR REPLACE RPC proveedores_candidatos_reactivacion(integer, integer)
 *     con search_path=public,auth + REVOKE PUBLIC/anon/authenticated + GRANT
 *     service_role (SECURITY DEFINER).
 *   - Ver migrations/20261208_fix_b_reactivacion_column_rpc.sql.
 *
 * Schedule: pendiente agregar a vercel.json cuando el PO encienda. Alternativa:
 * disparo único manual con GO explícito del PO.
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
            { p_dias_antiguedad: 14, p_limit: 30 }
        );
        if (rpcErr) throw rpcErr;

        const lista = (candidatos || []) as Array<{
            id: string;
            auth_user_id: string;
            nombre: string;
            email: string;
            last_sign_in_at: string | null;
            segmento: 'A' | 'B';
            dias_desde_signup: number;
        }>;

        // Modo dryRun: devolver lista enmascarada + conteo + breakdown por segmento, cero envío.
        if (isDryRun) {
            const enmascarados = lista.map(c => ({
                nombre: c.nombre,
                email: maskEmailLocal(c.email),
                segmento: c.segmento,
                dias_desde_signup: c.dias_desde_signup,
            }));
            const porSegmento = {
                A: lista.filter(c => c.segmento === 'A').length,
                B: lista.filter(c => c.segmento === 'B').length,
            };
            await ctx.recordEnd('success', {
                mode: 'dryRun',
                count: lista.length,
                por_segmento: porSegmento,
                flag_enabled: FIX_B_ENABLED,
            });
            return res.status(200).json({
                ok: true,
                mode: 'dryRun',
                flag_enabled: FIX_B_ENABLED,
                count: lista.length,
                por_segmento: porSegmento,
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
                const srcSuffix = c.segmento.toLowerCase();
                const panelUrl = `${siteUrl}/proveedor?abrirServicio=1&src=reactivacion_${srcSuffix}`;
                const recuperarUrl = `${siteUrl}/forgot-password`;

                const html = await render(
                    ReactivacionEmail({
                        nombre: c.nombre,
                        segmento: c.segmento,
                        panelUrl,
                        recuperarUrl,
                        unsubscribeUrl,
                    })
                );

                const { error: sendErr } = await resend.emails.send({
                    from: 'Pawnecta <noreply@send.pawnecta.com>',
                    replyTo: 'contacto@pawnecta.com',
                    to: c.email,
                    subject: `${c.nombre}, tu perfil en Pawnecta está listo. Solo falta tu servicio`,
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

        const porSegmentoLive = {
            A: lista.filter(c => c.segmento === 'A').length,
            B: lista.filter(c => c.segmento === 'B').length,
        };
        await ctx.recordEnd('success', { mode: 'live', sent, errors, candidatos_total: lista.length, por_segmento: porSegmentoLive });
        return res.status(200).json({ ok: true, mode: 'live', sent, errors, candidatos_total: lista.length, por_segmento: porSegmentoLive });
    } catch (err) {
        await ctx.recordEnd('error', { reason: 'catch_outer', message: (err as Error).message });
        return res.status(500).json({ error: (err as Error).message });
    }
}

export default wrapApiHandlerWithSentry(withCronRun('fix-b-reactivacion', handler), '/api/cron/fix-b-reactivacion');
