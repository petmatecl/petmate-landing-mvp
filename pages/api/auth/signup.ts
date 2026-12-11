import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { createClient } from '@supabase/supabase-js';
import * as Sentry from '@sentry/nextjs';
import { authLimiter } from '../../../lib/rateLimit';
import { buildProtectionBypassHeaders } from '../../../lib/withProtectionBypass';
import { z } from 'zod';
import { COMUNAS_CHILE } from '../../../lib/comunas';

// Sprint COMUNA-STRICT (2026-12-10) — comuna del proveedor debe ser miembro
// exacto de COMUNAS_CHILE. Se preserva `optional()` para compat con rol=usuario
// (donde comuna no aplica) y con el sprint futuro COMUNA-ONLINE-FLAG donde un
// proveedor con cobertura nacional guardará `comuna=null`. Valores "texto libre"
// como "Pte alto", "Santiago de Chile y online" son rechazados hard por Zod.
const comunaStrictRefine = z.string().refine(
  (v) => v === '' || COMUNAS_CHILE.includes(v),
  { message: 'Comuna no válida: debe ser una comuna oficial de Chile.' }
);

const signupSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  rol: z.enum(['usuario', 'proveedor']),
  nombre: z.string().min(1).max(100),
  apellido_p: z.string().min(1).max(100),
  apellido_m: z.string().max(100).optional(),
  rut: z.string().min(3).max(12).optional(),
  // Provider-specific (optional)
  comuna: comunaStrictRefine.optional(),
  tipo_entidad: z.enum(['persona_natural', 'empresa']).optional(),
  razon_social: z.string().max(200).optional(),
  rut_empresa: z.string().max(12).optional(),
  nombre_fantasia: z.string().max(200).optional(),
  giro: z.string().max(200).optional(),
  // Sprint 4 Fase 1 / Commit 3: datos_especificos deprecado. El cliente ya no
  // lo manda desde register.tsx; el schema deja de aceptarlo (cualquier client
  // viejo que lo envie sera ignorado silenciosamente por Zod en modo strict).
  descripcion: z.string().max(500).optional(),
  // Sprint TIENDAS opción A PR C (2026-12-01) — campos tienda. Opcionales
  // para preservar compat del endpoint con callers viejos. Si tipo_perfil
  // = 'tienda' | 'ambos', los campos abajo se persisten vía UPDATE post-RPC
  // (ver más abajo). Default aplicado por BD si no se envía (`tipo_perfil='servicios'`).
  tipo_perfil: z.enum(['servicios', 'tienda', 'ambos']).optional(),
  tienda_tipo: z.enum(['fisica', 'virtual', 'ambas']).optional(),
  tienda_direccion: z.string().max(200).optional(),
  tienda_sitio_web: z.string().max(500).optional(),
  tienda_zona_despacho: z.array(z.string().max(100)).max(50).optional(),
  // Sprint COMUNA-ONLINE-FLAG (2026-12-10) — booleano "Atiendo online o en
  // todo Chile". Persisted via UPDATE post-RPC. NO cambia la búsqueda por
  // comuna; solo renderiza etiqueta en perfil + ficha.
  atiende_online: z.boolean().optional(),
  // Sprint ORIGEN-DE-REGISTROS (2026-12-08) — atribución campaña. Cinco
  // campos opcionales capturados en el cliente desde sessionStorage
  // (ver lib/campaignAttribution.ts). Regex coincide con la validación
  // client-side para rechazar inputs con chars de control.
  utm_source: z.string().max(100).regex(/^[\w\-.]+$/).optional(),
  utm_medium: z.string().max(100).regex(/^[\w\-.]+$/).optional(),
  utm_campaign: z.string().max(100).regex(/^[\w\-.]+$/).optional(),
  utm_content: z.string().max(100).regex(/^[\w\-.]+$/).optional(),
  src_interno: z.string().max(100).regex(/^[\w\-.]+$/).optional(),
});

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Rate limit: 5 signups per minute per IP
  if (!(await authLimiter(req, res))) return;

  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Datos inválidos', details: parsed.error.flatten() });
  }

  const { email, password, rol, nombre, apellido_p, apellido_m, rut,
    comuna, tipo_entidad, razon_social, rut_empresa, nombre_fantasia, giro, descripcion,
    tipo_perfil, tienda_tipo, tienda_direccion, tienda_sitio_web, tienda_zona_despacho,
    atiende_online,
    utm_source, utm_medium, utm_campaign, utm_content, src_interno } = parsed.data;

  // Sprint ORIGEN-DE-REGISTROS (2026-12-08) — helper que arma el objeto
  // UPDATE con solo los campos atribución presentes. Si todos son
  // undefined, retorna null (no se emite UPDATE). Compartido entre
  // proveedores y usuarios_buscadores.
  const buildAttributionUpdate = (): Record<string, string> | null => {
    const upd: Record<string, string> = {};
    if (utm_source) upd.utm_source = utm_source;
    if (utm_medium) upd.utm_medium = utm_medium;
    if (utm_campaign) upd.utm_campaign = utm_campaign;
    if (utm_content) upd.utm_content = utm_content;
    if (src_interno) upd.src_interno = src_interno;
    return Object.keys(upd).length > 0 ? upd : null;
  };

  // Use service role key server-side for admin operations
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(500).json({ error: 'Server configuration error' });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  try {
    // 1. Create auth user (email_confirm: false — we'll send confirmation manually)
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: false,
    });

    if (authError) {
      if (authError.message?.includes('already been registered') || authError.message?.includes('already exists')) {
        return res.status(409).json({ error: 'Este correo ya está registrado.' });
      }
      throw authError;
    }

    const userId = authData.user?.id;
    if (!userId) throw new Error('No user ID returned');

    // 1b. Generate email confirmation link.
    // Sprint email-landing (2026-08-20) — `redirectTo` explícito a
    // /email-confirmado. Sin este parámetro, Supabase usa Site URL
    // default del Dashboard (raíz `https://www.pawnecta.com`), y el
    // fragment #access_token del confirm signup lo consumía el JS SDK
    // en la home sin mensaje — usuario aterrizaba logueado en portada
    // pública sin saber que la verificación funcionó.
    //
    // Ventaja de pasarlo explícito acá vs cambiar Site URL en Dashboard:
    // el Site URL es fallback GLOBAL de TODOS los emails Auth (magic
    // link, change email, invite user, recovery). Si apuntábamos Site
    // URL a /email-confirmado, cambio de correo también aterrizaba en
    // una página que dice "¡Correo confirmado!" — copy incorrecto para
    // ese flujo. Redirect por-tipo mantiene Site URL neutro.
    //
    // Recovery/reset password ya pasa `redirectTo` propio desde
    // pages/forgot-password.tsx:31-32. Este redirect es solo para el
    // link inicial de confirmación post-signup.
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    let confirmationUrl: string | null = null;
    try {
      const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
        type: 'signup',
        email,
        password,
        options: {
          redirectTo: `${siteUrl}/email-confirmado`,
        },
      });
      if (linkError) {
        console.warn('Failed to generate confirmation link:', linkError.message);
      } else if (linkData?.properties?.action_link) {
        confirmationUrl = linkData.properties.action_link;
      }
    } catch (linkErr) {
      console.warn('Confirmation link generation failed (non-blocking):', linkErr);
    }

    // 2. Insert profile (rollback auth user if this fails)
    try {
      if (rol === 'usuario') {
        const { error: insertError } = await supabaseAdmin.from('usuarios_buscadores').insert([{
          auth_user_id: userId,
          nombre: `${nombre.trim()} ${apellido_p.trim()}${apellido_m ? ' ' + apellido_m.trim() : ''}`,
        }]);
        if (insertError) throw new Error('Error guardando datos de usuario: ' + insertError.message);

        // Sprint ORIGEN-DE-REGISTROS (2026-12-08) — UPDATE con atribución
        // post-INSERT (no-op si no hay campos). Non-blocking para el signup.
        const attUpd = buildAttributionUpdate();
        if (attUpd) {
          const { error: attErr } = await supabaseAdmin
            .from('usuarios_buscadores')
            .update(attUpd)
            .eq('auth_user_id', userId);
          if (attErr) {
            console.warn('Failed attribution UPDATE (non-blocking tutor):', attErr.message);
          }
        }
      } else {
        const { error: insertError } = await supabaseAdmin.rpc('registrar_proveedor', {
          p_auth_user_id: userId,
          p_nombre: nombre.trim(),
          p_apellido_p: apellido_p.trim(),
          p_apellido_m: apellido_m?.trim() || null,
          p_rut: rut || null,
          p_comuna: comuna?.trim() || null,
          p_tipo_entidad: tipo_entidad || 'persona_natural',
          p_razon_social: tipo_entidad === 'empresa' ? razon_social?.trim() || null : null,
          p_rut_empresa: tipo_entidad === 'empresa' ? rut_empresa || null : null,
          p_nombre_fantasia: tipo_entidad === 'empresa' ? nombre_fantasia?.trim() || null : null,
          p_giro: tipo_entidad === 'empresa' ? giro?.trim() || null : null,
          // Deuda BD 2026-08-18: datos_especificos deprecado desde Sprint 4
          // Fase 1. Ya NO se envía como parámetro — la RPC vieja
          // `registrar_proveedor` lo tenía con `DEFAULT NULL`, así que
          // omitirlo produce INSERT con `datos_especificos = NULL`
          // (comportamiento idéntico al `p_datos_especificos: null`
          // explícito previo). Esta remoción del cliente permite que la
          // migration SQL de `DROP COLUMN datos_especificos` + `CREATE OR
          // REPLACE FUNCTION registrar_proveedor(...)` sin ese parámetro
          // se ejecute sin romper el cliente en el orden
          // (a) deploy código nuevo (este commit),
          // (b) Aldo ejecuta la migration SQL,
          // (c) cero disruption de signup en el intervalo.
        });
        if (insertError) throw new Error('Error guardando datos de proveedor: ' + insertError.message);

        // Persistir descripcion como bio inicial. Se hace via UPDATE
        // post-RPC porque el RPC registrar_proveedor (definido server-side
        // en Supabase, no en migrations/) no acepta p_bio. Workaround
        // pragmatico para no tocar el RPC remoto.
        if (descripcion && descripcion.trim()) {
          const { error: bioErr } = await supabaseAdmin
            .from('proveedores')
            .update({ bio: descripcion.trim() })
            .eq('auth_user_id', userId);
          if (bioErr) {
            // No bloqueante: el proveedor puede editar bio despues desde
            // su dashboard. Solo logueamos para visibilidad.
            console.warn('Failed to set initial bio (non-blocking):', bioErr.message);
          }
        }

        // Sprint COMUNA-ONLINE-FLAG (2026-12-10) — persistir atiende_online
        // vía UPDATE post-RPC. La migration
        // `migrations/20261210_atiende_online.sql` agrega la columna con
        // default FALSE, así que el UPDATE es idempotente si llega true;
        // si false (default), el UPDATE es no-op y se omite.
        if (atiende_online === true) {
            const { error: onlineErr } = await supabaseAdmin
                .from('proveedores')
                .update({ atiende_online: true })
                .eq('auth_user_id', userId);
            if (onlineErr) {
                // No bloqueante: puede editar desde su panel. Si la columna
                // no existe aún en la BD (migration pendiente de apply),
                // PostgREST devuelve 42703 y seguimos sin romper el signup.
                console.warn('Failed to set atiende_online (non-blocking):', onlineErr.message);
            }
        }

        // Sprint TIENDAS opción A PR C (2026-12-01) — persistir campos
        // tienda post-RPC. Mismo patrón que bio: el RPC no acepta estos
        // parámetros, así que UPDATE directo con service_role bypassando
        // RLS. tipo_perfil tiene DEFAULT 'servicios' en BD (migration v2
        // aplicada 2026-12-01 ~19:54 UTC) → solo UPDATE cuando el cliente
        // mandó un valor != 'servicios'.
        if (tipo_perfil && tipo_perfil !== 'servicios') {
          const tiendaUpdate: Record<string, unknown> = { tipo_perfil };
          if (tienda_tipo) tiendaUpdate.tienda_tipo = tienda_tipo;
          if (tienda_direccion && tienda_direccion.trim()) tiendaUpdate.tienda_direccion = tienda_direccion.trim();
          if (tienda_sitio_web && tienda_sitio_web.trim()) tiendaUpdate.tienda_sitio_web = tienda_sitio_web.trim();
          if (tienda_zona_despacho && tienda_zona_despacho.length > 0) {
            tiendaUpdate.tienda_zona_despacho = tienda_zona_despacho.map(s => s.trim()).filter(Boolean);
          }
          const { error: tiendaErr } = await supabaseAdmin
            .from('proveedores')
            .update(tiendaUpdate)
            .eq('auth_user_id', userId);
          if (tiendaErr) {
            // No bloqueante: el signup del user ya es exitoso. El dueño
            // completa los campos faltantes desde su dashboard post-login.
            console.warn('Failed to set initial tienda data (non-blocking):', tiendaErr.message);
            Sentry.captureMessage('signup-tienda-update-failed', {
              level: 'warning',
              tags: { tipo_perfil, tienda_tipo: tienda_tipo ?? 'unknown' },
              extra: { error: tiendaErr, userId },
            });
          }
        }

        // Sprint badge-f1 (2026-08-18) — auto-aprobación.
        // `estado='aprobado'` de entrada, sin intervención admin.
        // La RPC registrar_proveedor inserta con default `estado='pendiente'`;
        // hacemos UPDATE inmediato post-RPC por el mismo motivo que bio
        // (no podemos tocar el RPC server-side). aprobado_por=NULL marca
        // "auto-aprobación" (revisión humana histórica dejaba el uuid del
        // admin — NULL distingue el nuevo flujo). `verificacion_estado`
        // sigue 'sin_enviar' — es el eje independiente del badge.
        // Ver CLAUDE.md > "Ejes independientes: estado vs verificacion_estado".
        const { error: autoAprobarErr } = await supabaseAdmin
          .from('proveedores')
          .update({
            estado: 'aprobado',
            aprobado_at: new Date().toISOString(),
            aprobado_por: null,
          })
          .eq('auth_user_id', userId);
        if (autoAprobarErr) {
          // No bloqueante: el proveedor queda con estado='pendiente' (default
          // RPC) y sale del flow como antes. Logueamos para detección.
          console.warn('Failed auto-aprobar proveedor (non-blocking):', autoAprobarErr.message);
        }

        // Sprint ORIGEN-DE-REGISTROS (2026-12-08) — UPDATE atribución para
        // proveedores. Mismo criterio no-bloqueante que las otras piezas
        // post-RPC (bio + tienda + auto-aprobar).
        const attUpd = buildAttributionUpdate();
        if (attUpd) {
          const { error: attErr } = await supabaseAdmin
            .from('proveedores')
            .update(attUpd)
            .eq('auth_user_id', userId);
          if (attErr) {
            console.warn('Failed attribution UPDATE (non-blocking proveedor):', attErr.message);
          }
        }
      }
    } catch (profileErr: any) {
      // Rollback: delete the orphaned auth user so the email can be re-registered
      console.error('Profile insert failed, rolling back auth user:', profileErr.message);
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw profileErr;
    }

    // 3. Trigger welcome email server-side (non-blocking).
    //    Sweep #1 finding [88]: fijamos el host con NEXT_PUBLIC_SITE_URL para
    //    evitar host header injection. Antes leíamos `req.headers.host` para
    //    armar la URL del self-call; un atacante que llegara al edge antes
    //    del bind podía redirigir el fetch a su host llevándose el
    //    x-internal-secret. Falla-cerrada si SITE_URL no está seteada.
    //    Nota (sprint email-landing 2026-08-20): `siteUrl` ya se declaró
    //    arriba para el redirectTo del generateLink; reusamos el mismo
    //    binding acá para el self-fetch. No re-declarar.
    // Sprint L1-2 (2026-09-09) — cero fallback literal en el header.
    // Si INTERNAL_API_SECRET no está seteada, Sentry breadcrumb + skip
    // del self-call. Antes: `|| 'pawnecta-internal'` era una llave por
    // defecto en el codebase — cualquier adversario que la leyera podía
    // usarla contra los endpoints internos si el env real nunca fue
    // configurado en Vercel. Ahora sin env, cero self-call.
    const internalSecret = process.env.INTERNAL_API_SECRET;
    if (!internalSecret) {
      Sentry.captureMessage('signup_internal_secret_missing', {
        level: 'error',
        tags: {
          subsystem: 'signup',
          route: '/api/auth/signup',
          env: process.env.VERCEL_ENV || 'unknown',
        },
      });
    }

    // Sprint TUTOR-FUNNEL fase 2 (F-TR-10 Opción A + F-TR-12 A+C combinado,
    // 2026-12-03): tracked `welcomeSent` para surface al client (register
    // Step 4 muestra copy accionable cuando es false) + captureException a
    // Sentry con tag `welcome_email_fail` para detectar patrones de fail
    // sin depender de que el user reporte.
    let welcomeSent = false;
    if (internalSecret) {
      try {
        const welcomeRes = await fetch(`${siteUrl}/api/auth/welcome`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-secret': internalSecret,
            ...buildProtectionBypassHeaders(),
          },
          body: JSON.stringify({ userId, email, nombre: nombre.trim(), rol, confirmationUrl }),
        });
        if (welcomeRes.ok) {
          welcomeSent = true;
        } else {
          // Welcome endpoint devolvió non-2xx: fail accionable (resend rate
          // limit, template issue, auth internal). Captura a Sentry + surface
          // al client via welcome_sent=false.
          const bodyPreview = await welcomeRes.text().catch(() => '');
          Sentry.captureException(
            new Error(`welcome_email_fail: welcome endpoint responded ${welcomeRes.status}`),
            {
              tags: { welcome_email_fail: 'true', route: '/api/auth/signup', rol },
              extra: { status: welcomeRes.status, body_preview: bodyPreview.slice(0, 500) },
            },
          );
        }
      } catch (welcomeErr) {
        // Fetch rechazó (red, DNS, timeout). Captura a Sentry + surface al
        // client. welcomeSent se mantiene en false.
        Sentry.captureException(welcomeErr instanceof Error ? welcomeErr : new Error(String(welcomeErr)), {
          tags: { welcome_email_fail: 'true', route: '/api/auth/signup', rol, error_type: 'fetch_reject' },
        });
      }
    }

    // 4. Sprint Ola-1 A3 (2026-08-14) — notify admin de nueva solicitud de
    //    proveedor. Fire-and-forget, no bloquea el flow del proveedor.
    //    Motivación: hallazgo PO 2026-08-11 de 8 solicitudes acumuladas 6
    //    semanas sin respuesta por ausencia de mecanismo de notificación.
    //
    //    Sprint L1-2 CASE-6 (2026-09-09) — antes: si el lookup del ID fallaba
    //    silente (destructuring de `{ data: newProv }` sin `.error`), el
    //    admin no recibía notificación NUNCA. Silent complete — Tipo D
    //    disfrazado de A (BACKLOG L680). Ahora: destructurar `.error`,
    //    Sentry captureMessage con tags, y disparar la notificación al
    //    admin igual con los datos del signup en memoria (email + nombre)
    //    marcada como DEGRADADA en el subject.
    if (rol === 'proveedor') {
      try {
        // Resolver el ID del proveedor recién insertado para pasarlo al endpoint.
        const { data: newProv, error: lookupErr } = await supabaseAdmin
          .from('proveedores')
          .select('id')
          .eq('auth_user_id', userId)
          .maybeSingle();

        // Sprint L1-2 (2026-09-09) — cero fallback literal. Si la env no
        // está, ya emitimos Sentry arriba en el bloque welcome. Skip el
        // fetch acá también en vez de mandar undefined header (que el
        // endpoint rechazaría 403).
        if (!internalSecret) {
          console.warn('[signup] notify admin skip: INTERNAL_API_SECRET not set');
          throw new Error('internal-secret-missing');
        }

        const notifyBase = {
          method: 'POST' as const,
          headers: {
            'Content-Type': 'application/json',
            'x-internal-secret': internalSecret,
            ...buildProtectionBypassHeaders(),
          },
        };

        if (lookupErr) {
          // Sentry breadcrumb — permite el diagnóstico de aparición de
          // solicitudes sin notif normal en el futuro.
          Sentry.captureMessage('signup_provider_lookup_failed', {
            level: 'warning',
            tags: {
              subsystem: 'signup',
              table: 'proveedores',
              route: '/api/auth/signup',
              errorCode: lookupErr.code || 'unknown',
            },
            extra: {
              errorMessage: lookupErr.message,
              errorDetails: lookupErr.details,
              errorHint: lookupErr.hint,
            },
          });
          // Modo DEGRADADO: mandar la notif con datos del propio signup.
          // El admin ve la solicitud sin providerId (puede resolverlo
          // manualmente por email); mejor que cero notificación.
          fetch(`${siteUrl}/api/admin/notify-nueva-solicitud`, {
            ...notifyBase,
            body: JSON.stringify({
              fallback: {
                email,
                nombre,
                apellido_p,
                rut,
                comuna,
              },
            }),
          }).catch((err) => {
            console.warn('[signup] notify DEGRADADO fire-and-forget failed:', err);
          });
        } else if (newProv?.id) {
          // Modo NORMAL: fire-and-forget con providerId — el endpoint hace
          // el enriquecimiento via FK/join.
          fetch(`${siteUrl}/api/admin/notify-nueva-solicitud`, {
            ...notifyBase,
            body: JSON.stringify({ proveedorId: newProv.id }),
          }).catch((err) => {
            console.warn('[signup] notify-nueva-solicitud fire-and-forget failed:', err);
          });
        } else {
          // Sin error pero sin data — Supabase devuelve `{ data: null,
          // error: null }` para `.maybeSingle()` cuando la query no
          // matchea. Semánticamente: el INSERT del perfil que hicimos
          // antes NO llegó (o llegó y no lo vemos por RLS / race). Es
          // caso extremo — Sentry con tag distinto para poder mirar
          // frecuencia separado del lookup fail.
          Sentry.captureMessage('signup_provider_row_missing', {
            level: 'warning',
            tags: {
              subsystem: 'signup',
              table: 'proveedores',
              route: '/api/auth/signup',
            },
          });
          // Igual notifico al admin con degradado — mismo criterio.
          fetch(`${siteUrl}/api/admin/notify-nueva-solicitud`, {
            ...notifyBase,
            body: JSON.stringify({
              fallback: {
                email,
                nombre,
                apellido_p,
                rut,
                comuna,
              },
            }),
          }).catch((err) => {
            console.warn('[signup] notify DEGRADADO (row missing) fire-and-forget failed:', err);
          });
        }
      } catch (notifyErr) {
        console.warn('Admin notification failed (non-blocking):', notifyErr);
      }
    }

    // Sprint TUTOR-FUNNEL fase 2 (F-TR-10 A + F-TR-12 A+C, 2026-12-03):
    // welcome_sent surface al client → register Step 4 condiciona copy
    // accionable cuando el welcome falló silente.
    return res.status(201).json({ ok: true, userId, welcome_sent: welcomeSent });
  } catch (err: any) {
    console.error('Signup API error:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export default wrapApiHandlerWithSentry(handler, '/api/auth/signup');
