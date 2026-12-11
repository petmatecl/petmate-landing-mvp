#!/usr/bin/env ts-node
/* eslint-disable @typescript-eslint/no-explicit-any */
// scripts/seed-staging-landing-captures.ts
// ---------------------------------------------------------------------------
// Sprint landing-captures (2026-12-10) — seed idempotente de datos ficticios
// para capturar las 7 superficies de /publica pedidas por el PO: agenda,
// chat, stats, perfil, pasos 1-3. Opera SOLO en staging (project ref
// `jmtadvdkicyylcwjcmcl`); abort if URL no es staging.
//
// USO:
//   npx ts-node -r dotenv/config scripts/seed-staging-landing-captures.ts \
//     dotenv_config_path=.env.staging
//
// Requisitos env (de .env.staging):
//   - NEXT_PUBLIC_SUPABASE_URL = https://jmtadvdkicyylcwjcmcl.supabase.co
//   - SUPABASE_SERVICE_ROLE_KEY
//
// Idempotencia: cada INSERT usa un `titulo`/`contenido` con prefijo
// `Seed-Cap-` identificable. Al re-ejecutar: SELECT first → skip si existe.
//
// Cleanup manual (si necesitás regen):
//   DELETE FROM agendamientos WHERE mensaje ILIKE 'Seed-Cap-%';
//   DELETE FROM messages WHERE contenido ILIKE 'Seed-Cap-%';
//   DELETE FROM conversations WHERE last_message ILIKE 'Seed-Cap-%';
//   DELETE FROM evaluaciones WHERE comentario ILIKE 'Seed-Cap-%';
//   DELETE FROM servicios_publicados WHERE titulo ILIKE 'Seed-Cap-%';
//
// NOTA 2026-12-11: durante el cleanup de 504 servicios E2E en staging
// (scripts/cleanup-e2e-lote[1-3].cjs), la cascada sobre `conversations`
// pudo borrar también la conversación de ejemplo de este seed porque el
// script borraba conversations por `servicio_id IN (...)` sin filtrar
// por `last_message ILIKE 'Seed-Cap-%'`. Si la captura de chat
// (public/landing/seccion3-chat.webp) se vuelve a regenerar y la
// conversación ya no existe, re-correr este seed → `seedConversation`
// re-crea la conv + mensajes idempotentes.
// ---------------------------------------------------------------------------
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('FATAL: faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el env.');
    process.exit(1);
}
if (!SUPABASE_URL.includes('jmtadvdkicyylcwjcmcl')) {
    console.error(`FATAL: URL "${SUPABASE_URL}" no es staging (jmtadvdkicyylcwjcmcl). ABORT.`);
    process.exit(1);
}

const QA_PROVEEDOR_EMAIL = 'acanocts@gmail.com';
const QA_TUTOR_EMAIL = 'acanocts+tutor@gmail.com';

const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

// Tutores ficticios para agendamientos (sin PII real).
const TUTORES_FICTICIOS = [
    { nombre: 'Carla M.', email_prefix: 'seed-carla' },
    { nombre: 'Diego R.', email_prefix: 'seed-diego' },
    { nombre: 'Valentina S.', email_prefix: 'seed-vale' },
    { nombre: 'Matías F.', email_prefix: 'seed-matias' },
    { nombre: 'Josefa P.', email_prefix: 'seed-jose' },
    { nombre: 'Gonzalo T.', email_prefix: 'seed-gonza' },
];

function startOfWeek(d: Date = new Date()): Date {
    const day = d.getDay(); // 0 sun .. 6 sat
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // lunes
    const monday = new Date(d);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
}

async function findAuthUserByEmail(email: string): Promise<{ id: string; email: string } | null> {
    // Staging auth.admin.listUsers tiene bug "Database error finding users"
    // en pages 4+. Fallback: usar signInWithPassword con un anon client para
    // obtener el user.id sin paginar.
    // Passwords comunes de las cuentas QA staging (match e2e/.env.test).
    const QA_PASSWORDS: Record<string, string> = {
        'acanocts@gmail.com': 'acc112416',
        'acanocts+tutor@gmail.com': 'acc112416',
    };
    const password = QA_PASSWORDS[email.toLowerCase()];
    if (!password) return null;

    const { createClient: createClientInner } = await import('@supabase/supabase-js');
    const anon = createClientInner(SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await anon.auth.signInWithPassword({ email, password });
    if (error) throw new Error(`Signin ${email} failed: ${error.message}`);
    return { id: data.user!.id, email: data.user!.email! };
}

async function getQAProveedor() {
    const authUser = await findAuthUserByEmail(QA_PROVEEDOR_EMAIL);
    if (!authUser) throw new Error(`Auth user ${QA_PROVEEDOR_EMAIL} no encontrado en staging.`);
    const { data: prov, error } = await admin
        .from('proveedores')
        .select('id, nombre, apellido_p, bio, foto_perfil, es_ejemplo')
        .eq('auth_user_id', authUser.id)
        .maybeSingle();
    if (error) throw error;
    if (!prov) throw new Error(`Proveedor con auth_user_id=${authUser.id} no encontrado.`);
    return { auth_user_id: authUser.id, ...prov };
}

async function getQATutor() {
    const authUser = await findAuthUserByEmail(QA_TUTOR_EMAIL);
    if (!authUser) throw new Error(`Auth user ${QA_TUTOR_EMAIL} no encontrado.`);
    const { data: tutor, error } = await admin
        .from('usuarios_buscadores')
        .select('id, nombre')
        .eq('auth_user_id', authUser.id)
        .maybeSingle();
    if (error) throw error;
    if (!tutor) throw new Error(`Tutor con auth_user_id=${authUser.id} no encontrado.`);
    return { auth_user_id: authUser.id, ...tutor };
}

async function pickAServicio(proveedorId: string) {
    const { data, error } = await admin
        .from('servicios_publicados')
        .select('id, titulo, unidad_precio, precio_desde, categoria_id, visitas_mes, visitas_total')
        .eq('proveedor_id', proveedorId)
        .eq('activo', true)
        .limit(5);
    if (error) throw error;
    if (!data || data.length === 0) {
        console.warn(`[WARN] Proveedor ${proveedorId} no tiene servicios activos. Agenda captures requieren al menos 1.`);
        return null;
    }
    return data[0];
}

async function seedAgendamientos(proveedorId: string, servicio: any, tutorId: string) {
    const monday = startOfWeek();
    const seeded: any[] = [];
    for (let i = 0; i < 6; i++) {
        const tut = TUTORES_FICTICIOS[i];
        const fecha = new Date(monday);
        fecha.setDate(monday.getDate() + i); // L..S
        fecha.setHours(10 + (i % 6), 0, 0, 0);

        const mensaje = `Seed-Cap-Reserva ${tut.nombre} ${i + 1}`;
        const { data: existing } = await admin
            .from('agendamientos')
            .select('id')
            .eq('mensaje', mensaje)
            .maybeSingle();
        if (existing) { seeded.push(existing); continue; }

        const estados = ['confirmada', 'confirmada', 'pendiente', 'confirmada', 'pendiente', 'confirmada'];
        const { data, error } = await admin.from('agendamientos').insert({
            servicio_id: servicio.id,
            proveedor_id: proveedorId,
            tutor_id: tutorId,
            fecha_preferida: fecha.toISOString(),
            mensaje,
            estado: estados[i],
        }).select('id').single();
        if (error) {
            console.error(`[agendamiento ${i + 1}] INSERT fail:`, error.message);
            continue;
        }
        seeded.push(data);
    }
    console.log(`[agendamientos] ${seeded.length}/6 listos`);
}

async function seedConversation(proveedorAuthId: string, tutorAuthId: string, servicioId: string) {
    // Schema staging: client_id, sitter_id, servicio_id, proveedor_auth_id.
    // Idempotencia: SELECT por (client, sitter, servicio) exacto antes de INSERT.
    const { data: existing } = await admin
        .from('conversations')
        .select('id')
        .eq('client_id', tutorAuthId)
        .eq('sitter_id', proveedorAuthId)
        .eq('servicio_id', servicioId)
        .maybeSingle();
    let convId = existing?.id;

    if (!convId) {
        const { data: conv, error } = await admin.from('conversations').insert({
            client_id: tutorAuthId,
            sitter_id: proveedorAuthId,
            proveedor_auth_id: proveedorAuthId,
            servicio_id: servicioId,
        }).select('id').single();
        if (error) { console.error('[conv] INSERT fail:', error.message); return; }
        convId = conv.id;
    }

    const msgs = [
        { from: tutorAuthId, body: 'Hola! ¿Tienen disponibilidad para este sábado?' },
        { from: proveedorAuthId, body: 'Hola Carla, sí tenemos cupo el sábado a las 10am.' },
        { from: tutorAuthId, body: 'Perfecto, ¿Puedo dejar a mi perro con snack favorito?' },
        { from: proveedorAuthId, body: 'Claro! Tráelo. También lo paseamos en la mañana.' },
        { from: tutorAuthId, body: 'Genial, nos vemos el sábado. Muchas gracias!' },
    ];
    let seededMsgs = 0;
    for (let i = 0; i < msgs.length; i++) {
        const content = `Seed-Cap-Msg${i + 1}: ${msgs[i].body}`;
        const { data: ex } = await admin.from('messages').select('id').eq('content', content).maybeSingle();
        if (ex) { seededMsgs++; continue; }
        const createdAt = new Date(Date.now() - (msgs.length - i) * 5 * 60 * 1000).toISOString();
        const { error } = await admin.from('messages').insert({
            conversation_id: convId,
            sender_id: msgs[i].from,
            content,
            created_at: createdAt,
        });
        if (error) console.error(`[msg ${i + 1}] INSERT fail:`, error.message);
        else seededMsgs++;
    }
    console.log(`[conversation] 1 conv + ${seededMsgs}/${msgs.length} msgs listos`);
}

async function seedEvaluaciones(proveedorId: string, servicioId: string, tutorAuthId: string) {
    const reviews = [
        { rating: 5, comentario: 'Seed-Cap-Review: Excelente servicio, mi perro quedó feliz y relajado.', autor: 'Carla M.' },
        { rating: 5, comentario: 'Seed-Cap-Review: Muy profesional y cariñoso con las mascotas. Recomendado.', autor: 'Diego R.' },
        { rating: 4, comentario: 'Seed-Cap-Review: Todo muy bien, puntual y atento con los cuidados.', autor: 'Valentina S.' },
    ];
    let seededR = 0;
    for (const r of reviews) {
        const { data: ex } = await admin.from('evaluaciones').select('id').eq('comentario', r.comentario).maybeSingle();
        if (ex) { seededR++; continue; }
        const { error } = await admin.from('evaluaciones').insert({
            servicio_id: servicioId,
            proveedor_id: proveedorId,
            usuario_id: tutorAuthId,
            rating: r.rating,
            comentario: r.comentario,
            estado: 'aprobado',
            nombre_autor: r.autor,
        });
        if (error) console.error(`[eval rating=${r.rating}] INSERT fail:`, error.message);
        else seededR++;
    }
    console.log(`[evaluaciones] ${seededR}/${reviews.length} listas`);
}

async function updateVisitasStats(servicioId: string) {
    // Setear números creíbles solo si son más bajos que los del seed (idempotente: no baja).
    const DESIRED_MES = 234;
    const DESIRED_TOTAL = 1847;
    const { data } = await admin
        .from('servicios_publicados')
        .select('visitas_mes, visitas_total')
        .eq('id', servicioId)
        .maybeSingle();
    const curMes = data?.visitas_mes ?? 0;
    const curTot = data?.visitas_total ?? 0;
    if (curMes < DESIRED_MES || curTot < DESIRED_TOTAL) {
        await admin.from('servicios_publicados').update({
            visitas_mes: Math.max(curMes, DESIRED_MES),
            visitas_total: Math.max(curTot, DESIRED_TOTAL),
        }).eq('id', servicioId);
        console.log(`[stats] visitas_mes=${DESIRED_MES} visitas_total=${DESIRED_TOTAL} (bump desde ${curMes}/${curTot})`);
    } else {
        console.log(`[stats] skip (already ≥ desired ${curMes}/${curTot})`);
    }
}

async function main() {
    console.log(`→ Supabase URL: ${SUPABASE_URL}`);
    console.log('--- lookup QA proveedor + tutor ---');
    const prov = await getQAProveedor();
    const tut = await getQATutor();
    console.log(`proveedor.id=${prov.id} (${prov.nombre})`);
    console.log(`tutor.id=${tut.id} (${tut.nombre})`);

    const servicio = await pickAServicio(prov.id);
    if (!servicio) {
        console.error('No servicio activo — crear uno manual antes de re-ejecutar. ABORT.');
        process.exit(2);
    }
    console.log(`servicio seleccionado: "${servicio.titulo}" (id=${servicio.id})`);

    await seedAgendamientos(prov.id, servicio, tut.id);
    await seedConversation(prov.auth_user_id, tut.auth_user_id, servicio.id);
    await seedEvaluaciones(prov.id, servicio.id, tut.auth_user_id);
    await updateVisitasStats(servicio.id);

    console.log('\n✓ Seed completo. Listas las 4 superficies principales para capturar.');
    console.log('Siguiente paso: Playwright MCP login acanocts@gmail.com + screenshots.');
}

main().catch(e => { console.error(e); process.exit(1); });
