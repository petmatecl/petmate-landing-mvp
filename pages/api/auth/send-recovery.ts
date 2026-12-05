// pages/api/auth/send-recovery.ts
// ---------------------------------------------------------------------------
// Sprint fix-forgot-pw (2026-12-04) — recuperación de contraseña por el
// mismo canal que el signup (admin.generateLink server-side + envío via
// lib/resend.ts). Beneficios:
//
//   (1) Dominio verificado: el correo sale de `noreply@send.pawnecta.com`
//       con DKIM/SPF OK. El SMTP default de Supabase tiene delivery más
//       bajo (puede caer en spam de Gmail strict).
//   (2) AUDIT_INBOX redirect en staging/preview: `lib/resend.ts > safeSend`
//       reemplaza `to` por `AUDIT_INBOX` en non-prod. Ahora el reset
//       llega al inbox del operador en staging, no al Gmail de la cuenta
//       de prueba.
//   (3) Monitoreo: errores del fetch a Resend + de admin.generateLink
//       pasan por `Sentry.captureException` (wrapApiHandlerWithSentry +
//       captures explícitos). Antes, fallos de SMTP Supabase eran
//       completamente opacos (UI mostraba "si existe, recibirás enlace"
//       tanto si enviaba como si fallaba).
//   (4) Rate limit controlado en servidor (authLimiter — Upstash Redis
//       cross-invocation, 5 req/60s). Antes dependía del rate limit del
//       SMTP default de Supabase (4 emails/hora) que es compartido con
//       signup + magic link + invites.
//
// Anti-enumeration: response es 200 tanto si el email existe como si no.
// Solo devuelve 502 cuando hay un fallo global del servicio (Supabase
// admin.generateLink down, Resend rechaza por quota/DNS/template, etc.)
// que afectaría a cualquier user. En ese caso el UI muestra "problema
// del servicio, intenta en unos minutos" — no revela información del
// email específico porque el fallo es global.
// ---------------------------------------------------------------------------

import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { createClient } from '@supabase/supabase-js';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';
import { authLimiter } from '../../../lib/rateLimit';
import { resend } from '../../../lib/resend';
import { escapeHtml } from '../../../lib/sanitize';

const recoverySchema = z.object({
    email: z.string().email().max(254),
});

function recoveryEmailHtml({ ctaUrl }: { ctaUrl: string }): string {
    return `
    <div style="font-family: sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #047857; font-size: 24px; margin-bottom: 16px;">
            Recuperar tu contraseña
        </h1>
        <p style="font-size: 16px; line-height: 1.5; margin-bottom: 16px;">
            Recibimos una solicitud para restablecer la contraseña de tu cuenta en Pawnecta. Haz clic en el botón de abajo para elegir una nueva.
        </p>
        <a
            href="${escapeHtml(ctaUrl)}"
            style="display: inline-block; background-color: #047857; color: white; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: bold; margin-bottom: 24px; font-size: 16px;"
        >
            Restablecer contraseña
        </a>
        <p style="font-size: 14px; color: #64748b; line-height: 1.5; margin-bottom: 8px;">
            El enlace es válido por una hora. Si no funciona, solicita uno nuevo desde
            <a href="https://www.pawnecta.com/forgot-password" style="color: #047857;">pawnecta.com/forgot-password</a>.
        </p>
        <p style="font-size: 14px; color: #64748b; line-height: 1.5; margin-bottom: 24px;">
            Si no fuiste tú, puedes ignorar este correo: tu contraseña actual sigue siendo válida.
        </p>
        <p style="font-size: 14px; color: #64748b;">
            Saludos cordiales,<br/>El equipo de Pawnecta
        </p>
    </div>
    `;
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    // Rate limit: 5 req/min por IP (mismo authLimiter que signup).
    if (!(await authLimiter(req, res))) return;

    const parsed = recoverySchema.safeParse(req.body);
    if (!parsed.success) {
        // Entrada inválida: 400 con details. NO revela existencia — el
        // email aún no se consultó.
        return res.status(400).json({ error: 'Datos inválidos', details: parsed.error.flatten() });
    }
    const { email } = parsed.data;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.pawnecta.com';

    if (!supabaseUrl || !supabaseServiceKey) {
        Sentry.captureMessage('send-recovery: missing Supabase env vars', { level: 'error' });
        // Server config faltante = fallo global. 502 "servicio con problemas"
        // (no revela existencia del email).
        return res.status(502).json({ error: 'service_unavailable' });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    try {
        // 1. Generar recovery link via admin API.
        const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
            type: 'recovery',
            email,
            options: {
                redirectTo: `${siteUrl}/reset-password`,
            },
        });

        if (linkError) {
            // Supabase admin.generateLink devuelve error cuando el email NO
            // existe en auth.users ("User not found" con status 422 o similar).
            // Ese caso NO es un fallo del servicio — es anti-enumeration:
            // respondemos 200 igual que si hubiéramos enviado el email.
            const isUserNotFound = /user.*not.*found|user.*doesn.*exist|no.*user/i.test(linkError.message || '');
            if (isUserNotFound) {
                return res.status(200).json({ ok: true });
            }
            // Otros errores de admin.generateLink (rate limit del admin,
            // transient 5xx de Supabase, etc.) son fallos del servicio.
            Sentry.captureException(linkError, {
                tags: { subsystem: 'send-recovery', stage: 'generate-link' },
                extra: { statusCode: (linkError as { status?: number }).status },
            });
            return res.status(502).json({ error: 'service_unavailable' });
        }

        const actionLink = linkData?.properties?.action_link;
        if (!actionLink) {
            Sentry.captureMessage('send-recovery: admin.generateLink returned no action_link', {
                level: 'error',
                extra: { linkDataKeys: Object.keys(linkData?.properties || {}) },
            });
            return res.status(502).json({ error: 'service_unavailable' });
        }

        // 2. Enviar via Resend (lib/resend.ts aplica redirect a AUDIT_INBOX
        // en staging/preview).
        const response = await resend.emails.send({
            from: 'Pawnecta <noreply@send.pawnecta.com>',
            to: email,
            subject: 'Recupera tu contraseña — Pawnecta',
            html: recoveryEmailHtml({ ctaUrl: actionLink }),
        });

        // Patrón WELCOME-EMAIL-SILENT-FAIL-GUARD (2026-11-24): Resend v4
        // devuelve {data:null, error:{...}} sin throw ante rechazo
        // (cuota, dominio, destinatario). Capturar + 502 al cliente.
        if (response.error) {
            Sentry.captureMessage('recovery-email-send-failed', {
                level: 'warning',
                tags: { subsystem: 'send-recovery', email_error_name: response.error.name ?? 'unknown' },
                extra: { error: response.error },
            });
            return res.status(502).json({ error: 'service_unavailable' });
        }

        return res.status(200).json({ ok: true });
    } catch (err) {
        Sentry.captureException(err, {
            tags: { subsystem: 'send-recovery', stage: 'catch-outer' },
        });
        return res.status(502).json({ error: 'service_unavailable' });
    }
}

export default wrapApiHandlerWithSentry(handler, '/api/auth/send-recovery');
