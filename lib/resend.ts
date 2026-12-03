import { Resend } from 'resend';

/**
 * Resend client with staging-safe email redirection.
 *
 * In production (NODE_ENV=production AND NEXT_PUBLIC_APP_ENV=production or unset):
 *   emails go to the real recipient.
 *
 * In staging / dev (NEXT_PUBLIC_APP_ENV !== 'production' OR NODE_ENV !== 'production'):
 *   - `to` is replaced by process.env.AUDIT_INBOX (fallback 'audit_inbox@mail.tm')
 *   - subject is prefixed with "[STAGING] (orig: <original_to>)"
 *   - each send is logged to stdout: { original_to, redirected_to, subject }
 *
 * The wrapper is transparent: `resend.emails.send({...})` signature unchanged.
 *
 * Sprint RESEND-STAGING-SPLIT (2026-12-01) — staging usa su propia API key
 * cuando la env var `RESEND_API_KEY_STAGING` está seteada. Evita que el
 * tráfico de preview/staging consuma quota del plan Pro 50k/mes de prod.
 * Fail-safe: si la env var no existe (estado actual), fallback al
 * `RESEND_API_KEY` compartido sin romper nada. Al setear la env var
 * scope Preview en Vercel + redeploy, el split es automático.
 */

const IS_PROD =
    process.env.NEXT_PUBLIC_APP_ENV === 'production' ||
    (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_APP_ENV);

// Prioridad de resolución del API key:
//   1. Si es prod → siempre `RESEND_API_KEY`.
//   2. Si NO es prod + hay `RESEND_API_KEY_STAGING` → usar staging key (split).
//   3. Si NO es prod + NO hay staging key → fallback `RESEND_API_KEY`
//      (estado actual, cero regresión hasta que el PO setee la env).
const resendApiKey = IS_PROD
    ? process.env.RESEND_API_KEY
    : (process.env.RESEND_API_KEY_STAGING || process.env.RESEND_API_KEY);

const realResend = new Resend(resendApiKey);

const AUDIT_INBOX = process.env.AUDIT_INBOX || 'audit_inbox@mail.tm';

function normalizeTo(to: string | string[]): string[] {
    return Array.isArray(to) ? to : [to];
}

type SendArgs = Parameters<typeof realResend.emails.send>[0];
type SendResult = Awaited<ReturnType<typeof realResend.emails.send>>;

async function safeSend(args: SendArgs): Promise<SendResult> {
    if (IS_PROD) {
        return realResend.emails.send(args);
    }

    const originalTo = normalizeTo(args.to);
    const redirected: SendArgs = {
        ...args,
        to: AUDIT_INBOX,
        subject: `[STAGING] (orig: ${originalTo.join(',')}) ${args.subject ?? ''}`.slice(0, 250),
    };

    // eslint-disable-next-line no-console
    console.log('[resend-wrapper]', JSON.stringify({
        env: process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV,
        original_to: originalTo,
        redirected_to: AUDIT_INBOX,
        from: args.from,
        subject: args.subject,
        template: (args as any).react ? 'react' : 'html',
    }));

    return realResend.emails.send(redirected);
}

// Export a shape-compatible client. The only method used across the app is
// resend.emails.send(...) so we only proxy that. If other methods are needed
// later (batch, domains, etc.), extend here.
export const resend = {
    emails: {
        send: safeSend,
    },
};

// Also expose the raw client for cases that explicitly want to bypass (none today,
// kept for future diagnostics). DO NOT USE FROM APP CODE.
export const __rawResend = realResend;
