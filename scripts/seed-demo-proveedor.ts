#!/usr/bin/env ts-node
/* eslint-disable @typescript-eslint/no-explicit-any */
// scripts/seed-demo-proveedor.ts
// ---------------------------------------------------------------------------
// Sprint landing-captures Phase 2 (2026-12-10) — crea un proveedor DEMO
// ficticio en staging para capturar perfil, reseñas y pasos 1-3 de la
// landing /publica sin ensuciar con data E2E ni cuentas reales.
//
// USO:
//   npx ts-node -r dotenv/config scripts/seed-demo-proveedor.ts \
//     dotenv_config_path=.env.staging
//
// Idempotente: identifica el demo por email. Re-ejecutar no duplica.
// ---------------------------------------------------------------------------
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('FATAL: faltan env vars.');
    process.exit(1);
}
if (!SUPABASE_URL.includes('jmtadvdkicyylcwjcmcl')) {
    console.error(`FATAL: URL "${SUPABASE_URL}" no es staging. ABORT.`);
    process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

const DEMO = {
    email: 'demo-landing@seed.pawnecta.com',
    password: 'DemoLanding2026!',
    nombre: 'Daniela',
    apellido_p: 'Fuentes',
    bio: 'Cuidadora de mascotas con 6 años de experiencia. Recibo perros y gatos en mi casa con jardín en Providencia. Grupos pequeños para asegurar atención personalizada. Si tu mascota se lleva bien con otros animales y requiere paseos diarios, puedo cuidarlo.',
    comuna: 'Providencia',
};

const DEMO_SERVICIOS = [
    {
        titulo: 'Cuidado en casa de día',
        descripcion: 'Dejo tu perro conmigo durante tu jornada laboral. Grupos pequeños (máx. 3 perros). Patio cerrado, paseos cada 2 horas.',
        precio_desde: 18000,
        precio_hasta: 22000,
        unidad_precio: 'por día',
        comunas: ['Providencia', 'Ñuñoa', 'Las Condes'],
    },
    {
        titulo: 'Paseos vecinales por el día',
        descripcion: 'Paseos de 1 hora en grupos de hasta 3 perros, cerca de tu hogar. Inicio y fin a horario fijo.',
        precio_desde: 8000,
        precio_hasta: 10000,
        unidad_precio: 'por paseo',
        comunas: ['Providencia', 'Ñuñoa'],
    },
];

const TUTORES_FICTICIOS_RESENAS = [
    { nombre: 'Carla Morales', email: 'seed-cap-tut-carla@test.pawnecta.com', password: 'DemoTut2026!', rating: 5, comentario: 'Daniela es cariñosa y profesional. Mi Luna vuelve feliz después de cada día. Puntual y comunicativa.' },
    { nombre: 'Diego Ramírez', email: 'seed-cap-tut-diego@test.pawnecta.com', password: 'DemoTut2026!', rating: 5, comentario: 'Excelente servicio. Mi perro llegó relajado y durmiendo después del paseo. Muy recomendable.' },
    { nombre: 'Valentina Soto', email: 'seed-cap-tut-vale@test.pawnecta.com', password: 'DemoTut2026!', rating: 4, comentario: 'Muy buena experiencia. Daniela nos envió fotos durante el día, me dio mucha tranquilidad.' },
];

async function findAuthUserByEmail(email: string): Promise<string | null> {
    // listUsers bug en staging a partir de page 4 — intentar signInWithPassword que confirma existencia
    const anon = createClient(SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await anon.auth.signInWithPassword({ email, password: 'wrong_password_just_check' });
    // Un error "Invalid login credentials" indica que el user existe; otros errores (invalid_email) no.
    if (data?.user) return data.user.id;
    if (error?.message?.toLowerCase().includes('invalid login credentials')) {
        // Existe. Hacemos login real con el password correcto — pero no lo tenemos acá. Return null y crear.
        // Hack: intentar createUser con mismo email; si retorna "already registered", podemos obtener el id vía otra vía.
        return null;
    }
    return null;
}

async function ensureAuthUser(email: string, password: string): Promise<string> {
    // Intentar createUser directo; si "already registered", fallback a signInWithPassword con password conocido.
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
    });
    if (created?.user) return created.user.id;
    if (createErr?.message?.toLowerCase().includes('registered')) {
        const anon = createClient(SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', { auth: { persistSession: false, autoRefreshToken: false } });
        const { data: signed, error: signErr } = await anon.auth.signInWithPassword({ email, password });
        if (signed?.user) return signed.user.id;
        throw new Error(`Email ${email} ya registrado pero signin con ${password} falló: ${signErr?.message}`);
    }
    throw new Error(`createUser ${email} fail: ${createErr?.message}`);
}

async function ensureProveedor(authUserId: string): Promise<string> {
    const { data: existing } = await admin.from('proveedores').select('id').eq('auth_user_id', authUserId).maybeSingle();
    if (existing) {
        await admin.from('proveedores').update({
            nombre: DEMO.nombre,
            apellido_p: DEMO.apellido_p,
            bio: DEMO.bio,
            comuna: DEMO.comuna,
            estado: 'aprobado',
        }).eq('id', existing.id);
        return existing.id;
    }
    const { data, error } = await admin.from('proveedores').insert({
        auth_user_id: authUserId,
        nombre: DEMO.nombre,
        apellido_p: DEMO.apellido_p,
        apellido_m: 'González',
        bio: DEMO.bio,
        comuna: DEMO.comuna,
        estado: 'aprobado',
        tipo_entidad: 'persona_natural',
        es_ejemplo: false,
    }).select('id').single();
    if (error) throw error;
    return data.id;
}

async function ensureUsuarioBuscador(authUserId: string, nombre: string): Promise<string> {
    const { data: existing } = await admin.from('usuarios_buscadores').select('id').eq('auth_user_id', authUserId).maybeSingle();
    if (existing) return existing.id;
    const { data, error } = await admin.from('usuarios_buscadores').insert({
        auth_user_id: authUserId,
        nombre,
    }).select('id').single();
    if (error) throw error;
    return data.id;
}

async function getCategoriaId(slug: string): Promise<string> {
    const { data } = await admin.from('categorias_servicio').select('id').eq('slug', slug).maybeSingle();
    if (!data) throw new Error(`Categoría ${slug} no encontrada`);
    return data.id;
}

async function ensureServicio(proveedorId: string, categoriaId: string, svcData: typeof DEMO_SERVICIOS[0]): Promise<string> {
    const { data: existing } = await admin.from('servicios_publicados').select('id').eq('proveedor_id', proveedorId).eq('titulo', svcData.titulo).maybeSingle();
    if (existing) return existing.id;
    const { data, error } = await admin.from('servicios_publicados').insert({
        proveedor_id: proveedorId,
        categoria_id: categoriaId,
        titulo: svcData.titulo,
        descripcion: svcData.descripcion,
        precio_desde: svcData.precio_desde,
        precio_hasta: svcData.precio_hasta,
        unidad_precio: svcData.unidad_precio,
        comunas_cobertura: svcData.comunas,
        acepta_perros: true,
        acepta_gatos: true,
        acepta_otras: false,
        tamanos_aceptados: ['pequeño', 'mediano', 'grande'],
        fotos: [],
        detalles: {},
        activo: true,
        agendamiento_habilitado: false,
    }).select('id').single();
    if (error) throw error;
    return data.id;
}

async function ensureEvaluacion(proveedorId: string, servicioId: string, usuarioAuthId: string, rating: number, comentario: string, nombreAutor: string) {
    const { data: existing } = await admin.from('evaluaciones').select('id').eq('proveedor_id', proveedorId).eq('usuario_id', usuarioAuthId).eq('servicio_id', servicioId).maybeSingle();
    if (existing) {
        await admin.from('evaluaciones').update({ rating, comentario, nombre_autor: nombreAutor }).eq('id', existing.id);
        return;
    }
    const { error } = await admin.from('evaluaciones').insert({
        proveedor_id: proveedorId,
        servicio_id: servicioId,
        usuario_id: usuarioAuthId,
        rating,
        comentario,
        estado: 'aprobado',
        nombre_autor: nombreAutor,
    });
    if (error) throw error;
}

async function main() {
    console.log(`→ ${SUPABASE_URL}\n`);
    console.log('== Demo proveedor ==');
    const provAuthId = await ensureAuthUser(DEMO.email, DEMO.password);
    const provId = await ensureProveedor(provAuthId);
    console.log(`  auth_user_id = ${provAuthId}`);
    console.log(`  proveedor.id = ${provId}`);

    const catCuidadoId = await getCategoriaId('cuidado');
    const catPaseosId = await getCategoriaId('paseos');
    const svc1 = await ensureServicio(provId, catCuidadoId, DEMO_SERVICIOS[0]);
    const svc2 = await ensureServicio(provId, catPaseosId, DEMO_SERVICIOS[1]);
    console.log(`  servicio 1 = ${svc1} (${DEMO_SERVICIOS[0].titulo})`);
    console.log(`  servicio 2 = ${svc2} (${DEMO_SERVICIOS[1].titulo})`);

    console.log('\n== Reseñas (3 tutores ficticios) ==');
    for (const r of TUTORES_FICTICIOS_RESENAS) {
        const tutAuthId = await ensureAuthUser(r.email, r.password);
        const tutUsrId = await ensureUsuarioBuscador(tutAuthId, r.nombre);
        await ensureEvaluacion(provId, svc1, tutAuthId, r.rating, r.comentario, r.nombre);
        console.log(`  ${r.nombre} (${r.rating}★) → OK  (usuario_buscador.id=${tutUsrId})`);
    }

    console.log(`\n✓ Demo proveedor listo. Login:`);
    console.log(`  email:    ${DEMO.email}`);
    console.log(`  password: ${DEMO.password}`);
    console.log(`  provId:   ${provId}`);
    console.log(`  Perfil público: /proveedor/${provId}`);
    console.log(`  Servicio 1 ficha: /servicio/${svc1}`);
}

main().catch(e => { console.error('FATAL:', e); process.exit(1); });
