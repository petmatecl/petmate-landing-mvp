import type { NextApiRequest, NextApiResponse } from "next";
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { resend } from '../../../lib/resend';
import { createClient } from "@supabase/supabase-js";
import { emailLimiter } from '../../../lib/rateLimit';
import { escapeHtml } from '../../../lib/sanitize';
import { newMessageSchema } from '../../../lib/validations';
import { verifySession } from '../../../lib/apiAuth';
import { logSupabaseError } from '../../../lib/logSupabaseError';
import { hasOptedOut } from '../../../lib/emailOptOuts';
import { buildUnsubscribeUrl } from '../../../lib/emails/unsubscribeUrl';
import { buildUnsubscribeHeaders } from '../../../lib/emails/unsubscribeHeaders';

/**
 * Notifica por email al recipient de un nuevo mensaje de chat. Disparado
 * desde components/Chat/MessageThread tras el INSERT en `messages`.
 *
 * Sweep 1bc1897: migrado de verifyInternalSecret (403 silenciado en
 * browser) a verifySession + ownership check (caller === message.sender).
 * Patron id-only — server resuelve sender_name, recipient_email,
 * message_content y chat_url desde `messages` + `conversations` por
 * messageId. Defensa contra payload manipulado: contenido del email no
 * es el que el cliente declare, sino el que esta efectivamente en BD.
 */
async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== "POST") return res.status(405).end();
    if (!(await emailLimiter(req, res))) return;

    const userId = await verifySession(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const parsed = newMessageSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
    const { messageId } = parsed.data;

    const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    try {
        // 1. Resolver mensaje + conversacion.
        const { data: msg, error: msgErr } = await supabaseAdmin
            .from('messages')
            .select(`
                id, content, sender_id, conversation_id,
                conversations:conversation_id (id, client_id, sitter_id)
            `)
            .eq('id', messageId)
            .maybeSingle();

        if (msgErr || !msg) {
            console.error('[new-message] mensaje no encontrado:', msgErr);
            return res.status(404).json({ error: 'Mensaje no encontrado' });
        }

        // 2. Authz: caller debe ser el sender del mensaje.
        if (msg.sender_id !== userId) {
            console.warn('[new-message] caller no es el sender', {
                callerUserId: userId,
                senderUserId: msg.sender_id,
            });
            return res.status(403).json({ error: 'Forbidden' });
        }

        const conv = Array.isArray(msg.conversations) ? msg.conversations[0] : msg.conversations;
        if (!conv) {
            return res.status(404).json({ error: 'Conversación no encontrada' });
        }

        // 3. Determinar el recipient (el otro participante de la conv).
        const recipientAuthId = conv.client_id === userId ? conv.sitter_id : conv.client_id;
        if (!recipientAuthId) {
            return res.status(200).json({ skipped: true, reason: 'no_recipient' });
        }

        // 4. Email del recipient via auth.users.
        // Sprint tipo-cd (2026-09-15) v2 — cambio de comportamiento: si la
        // query auth falla, 500 (fail-close). Antes caía en el mismo path
        // que "no_email" natural — perdíamos distinción entre "el user no
        // tiene email registrado" (skipped correcto) y "auth query reventó"
        // (recipient sí tiene email pero no lo pudimos leer).
        const { data: authUser, error: authErr } = await supabaseAdmin.auth.admin.getUserById(recipientAuthId);
        logSupabaseError('api-notify:new-message:auth_lookup', authErr, { recipientAuthId });
        if (authErr) return res.status(500).json({ error: 'auth_lookup_failed' });
        const email = authUser?.user?.email;
        if (!email) return res.status(200).json({ skipped: true, reason: 'no_email' });

        // Sprint EMAILS-UNSUBSCRIBE-UNIFIED PR 2 (2026-12-01) — chequeo
        // opt-out previo al send. Si el destinatario hizo opt-out de
        // 'mensajes' o 'all', skippeamos el envío sin error.
        // Fail-open: si la query de hasOptedOut falla, deja pasar el envío.
        if (await hasOptedOut(recipientAuthId, 'mensajes', supabaseAdmin)) {
            return res.status(200).json({ skipped: true, reason: 'opted_out' });
        }

        // 5. Nombre del sender desde proveedores OR usuarios_buscadores.
        // Sprint hf-name-resolve (2026-11-10, decisión PO) — reemplazamos
        // `getParticipantProfile(userId)` del helper compartido porque usa
        // el cliente `supabase` anon (sin JWT) y la tabla `usuarios_buscadores`
        // solo tiene política `Owner full access [ALL] roles=public`. Resultado:
        // anon NO puede SELECT → el helper devolvía null → fallback "Un usuario"
        // en el correo de aviso. Verificado prod-ro + QA #77 2026-11-10 por PO
        // (ver docs/auditorias/correos-automaticos-20261110.md).
        // Fix: query directa con el `supabaseAdmin` ya instanciado en este
        // endpoint (línea 34). Lee SOLO `nombre` — no se expone otro campo —
        // y mantiene la precedencia proveedores → usuarios_buscadores.
        // Formato "Nombre I." (primer nombre + inicial del primer apellido),
        // decisión PO 2026-11-10 tras smoke del commit 63d2cd8 que aterrizó
        // el nombre completo "Camila Figueroa Mendoza" porque en
        // `usuarios_buscadores` el campo `nombre` concatena nombres+apellidos.
        // Regla: si `nombre_publico` existe se usa literal (el proveedor lo
        // definió como alias público); si no, se compone "Nombre I." desde
        // nombre + apellido_p (proveedores) o desde los tokens del campo
        // nombre (usuarios_buscadores, que no tiene columnas separadas).
        const formatearNombreInicial = (nombreCompleto: string, apellidoSeparado?: string | null): string => {
            const tokens = nombreCompleto.trim().split(/\s+/).filter(Boolean);
            if (tokens.length === 0) return 'Un usuario';
            const nombrePila = tokens[0];
            // Preferencia 1: apellido en columna separada (proveedores).
            const apellidoClean = apellidoSeparado?.trim() || '';
            if (apellidoClean) return `${nombrePila} ${apellidoClean[0]}.`;
            // Preferencia 2: apellido como segundo token del `nombre` (usuarios_buscadores).
            if (tokens.length >= 2 && tokens[1]) return `${nombrePila} ${tokens[1][0]}.`;
            // Solo un token — devolver tal cual, sin inicial.
            return nombrePila;
        };

        const resolveSenderName = async (authUserId: string): Promise<string> => {
            // Precedencia 1: proveedor. Si hay `nombre_publico`, se respeta literal
            // (el proveedor lo definió como alias público). Si no, se compone
            // "Nombre I." con nombre + apellido_p.
            // Decisión PO 2026-11-10: nunca correo ni teléfono en el subject; el
            // apellido se reduce a inicial.
            const { data: prov, error: provErr } = await supabaseAdmin
                .from('proveedores')
                .select('nombre_publico, nombre, apellido_p')
                .eq('auth_user_id', authUserId)
                .maybeSingle();
            if (provErr) {
                // No silenciamos: console.error llega a Sentry via wrap. Seguimos
                // al siguiente nivel de precedencia para no quedar en fallback
                // "Un usuario" por un fallo transitorio de permisos/red.
                console.error('[new-message:resolveSenderName] proveedores query error:', provErr);
            }
            if (prov) {
                if (prov.nombre_publico) return prov.nombre_publico;
                if (prov.nombre) return formatearNombreInicial(prov.nombre, prov.apellido_p);
            }
            // Precedencia 2: usuarios_buscadores — solo tiene `nombre` (concatena
            // nombres+apellidos como texto libre; por eso el formato aplica
            // sobre los tokens).
            const { data: bus, error: busErr } = await supabaseAdmin
                .from('usuarios_buscadores')
                .select('nombre')
                .eq('auth_user_id', authUserId)
                .maybeSingle();
            if (busErr) {
                console.error('[new-message:resolveSenderName] usuarios_buscadores query error:', busErr);
            }
            if (bus?.nombre) return formatearNombreInicial(bus.nombre, null);
            return 'Un usuario';
        };
        const senderName = await resolveSenderName(userId);

        // 6. Preview del contenido (truncado server-side, no del payload).
        const content = msg.content || '';
        const messagePreview = content.substring(0, 80) + (content.length > 80 ? '...' : '');

        // Sufijo para el párrafo del body: si el nombre ya termina en punto
        // (caso "Camila F." o nombre_publico "Constanza B."), no agregamos
        // otro — evita el doble punto ".." reportado en el smoke del commit
        // 0d1a4c8 por el PO (decisión PO 2026-11-10).
        const senderNameDot = senderName.endsWith('.') ? '' : '.';

        // 7. URL del chat — construida server-side desde el conv_id.
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.pawnecta.com';
        const chatUrl = `${baseUrl}/mensajes?id=${conv.id}`;

        // Sprint AUTH-MAIL-PHISH (2026-09-22) — NOTIF-FROM-HARDCODE fix.
        // Antes: hardcode `Pawnecta <notificaciones@pawnecta.com>` — esa
        // casilla rebotaba respuestas ("dirección no encontrada") hasta el
        // 2026-09-22 en que el PO creó el alias en Zoho. Reemplazo por
        // EMAIL_NOTIFICATIONS_FROM con fallback a EMAIL_FROM (la casilla
        // canónica hola@pawnecta.com que ya recibe).
        const notificationsFrom =
            process.env.EMAIL_NOTIFICATIONS_FROM
            || process.env.EMAIL_FROM
            || 'Pawnecta <hola@pawnecta.com>';

        // Sprint EMAILS-UNSUBSCRIBE-UNIFIED PR 2 — link opt-out firmado
        // + header `List-Unsubscribe` RFC 2369 para Gmail/Outlook/Yahoo.
        // El endpoint de new-message usa HTML inline (no NewMessageEmail
        // template); el footer se compone acá a mano consistente con los
        // otros 3 templates React Email.
        const unsubscribeUrl = buildUnsubscribeUrl(recipientAuthId, 'mensajes');
        const unsubscribeHeaders = buildUnsubscribeHeaders(unsubscribeUrl);
        const unsubFooterHtml = unsubscribeUrl
            ? `<p style="color:#94a3b8;font-size:12px;margin-top:8px;text-align:center">¿No quieres recibir más emails de mensajes? <a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b;text-decoration:underline">Dejar de recibir</a></p>`
            : '';

        await resend.emails.send({
            from: notificationsFrom,
            to: email,
            subject: `${escapeHtml(senderName)} te envió un mensaje`,
            ...(unsubscribeHeaders ? { headers: unsubscribeHeaders } : {}),
            html: `
                <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
                    <h2 style="color:#0f172a;margin-bottom:8px">Nuevo mensaje en Pawnecta</h2>
                    <p style="color:#475569">Tienes un nuevo mensaje de <strong>${escapeHtml(senderName)}</strong>${senderNameDot}</p>
                    ${messagePreview ? `<blockquote style="border-left:3px solid #10b981;padding:8px 16px;color:#64748b;font-style:italic;margin:16px 0">${escapeHtml(messagePreview)}</blockquote>` : ''}
                    <a href="${escapeHtml(chatUrl)}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#059669;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">
                        Ver mensaje
                    </a>
                    <p style="color:#94a3b8;font-size:12px;margin-top:24px">Pawnecta · Chile</p>
                    ${unsubFooterHtml}
                </div>
            `,
        });

        return res.status(200).json({ sent: true });
    } catch (error) {
        // Sweep #1 finding [70]: sin `details` en el response.
        console.error('[new-message] catch error:', error);
        return res.status(200).json({
            skipped: true,
            reason: 'send_failed',
        });
    }
}

export default wrapApiHandlerWithSentry(handler, '/api/notifications/new-message');
