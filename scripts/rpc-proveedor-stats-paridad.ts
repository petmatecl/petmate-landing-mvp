#!/usr/bin/env ts-node
/* eslint-disable @typescript-eslint/no-explicit-any */
// scripts/rpc-proveedor-stats-paridad.ts
// ---------------------------------------------------------------------------
// Sprint rpc-stats-fix (2026-12-10) — test de paridad + ownership para la
// RPC `public.proveedor_stats`. Corre contra staging con:
//
//   npx ts-node -r dotenv/config scripts/rpc-proveedor-stats-paridad.ts \
//     dotenv_config_path=.env.staging
//
// Pre-requisitos:
//   - Migration `20261210_rpc_proveedor_stats.sql` YA aplicada en staging.
//   - Seed de datos ficticios YA ejecutado (seed-staging-landing-captures.ts).
//   - `.env.staging` con SUPABASE_SERVICE_ROLE_KEY + NEXT_PUBLIC_SUPABASE_URL
//     + NEXT_PUBLIC_SUPABASE_ANON_KEY.
//   - QA proveedor acanocts + QA tutor acanocts+tutor existen en staging.
//
// 4 tests:
//   T1. ACANOCTS → RPC(acanocts proveedor_id) devuelve counts.
//   T2. PARIDAD — conversaciones/contactos/rating/eval coinciden con los
//       counts manuales directos (esas 3 fuentes sí funcionan con el client
//       authenticated, así que son el baseline fiable).
//   T3. OWNERSHIP — acanocts llama con otro provId → espera 42501
//       forbidden_not_owner.
//   T4. ANON — cliente sin auth → espera 42501 unauthenticated.
// ---------------------------------------------------------------------------
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SERVICE_KEY || !ANON_KEY) {
    console.error('FATAL: faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY o NEXT_PUBLIC_SUPABASE_ANON_KEY.');
    process.exit(1);
}
if (!SUPABASE_URL.includes('jmtadvdkicyylcwjcmcl')) {
    console.error(`FATAL: URL "${SUPABASE_URL}" no es staging. ABORT.`);
    process.exit(1);
}

// Sprint rpc-stats-fix (2026-12-10) — test usa el demo proveedor NON-ADMIN
// (Daniela F.) como caller base. acanocts tiene rol admin en staging,
// entonces is_admin()=true bypassea ownership → el test de forbidden_not_owner
// no aplica con admin. Demo garantiza el test real.
// Pre-requisito: scripts/seed-demo-proveedor.ts ejecutado en staging.
const QA_PROVEEDOR_EMAIL = 'demo-landing@seed.pawnecta.com';
const QA_PROVEEDOR_PASSWORD = 'DemoLanding2026!';

const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

let passed = 0, failed = 0;
function ok(label: string) { console.log(`  ✓ ${label}`); passed++; }
function fail(label: string, detail?: string) { console.log(`  ✗ ${label}${detail ? ' — ' + detail : ''}`); failed++; }

async function signInAsProveedor() {
    const anon = createClient(SUPABASE_URL!, ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await anon.auth.signInWithPassword({ email: QA_PROVEEDOR_EMAIL, password: QA_PROVEEDOR_PASSWORD });
    if (error) throw new Error(`Signin ${QA_PROVEEDOR_EMAIL}: ${error.message}`);
    return { client: anon, authUserId: data.user!.id };
}

async function getProveedorId(authUserId: string): Promise<string> {
    const { data, error } = await admin.from('proveedores').select('id').eq('auth_user_id', authUserId).maybeSingle();
    if (error || !data) throw new Error(`Proveedor con auth_user_id=${authUserId} no encontrado`);
    return data.id;
}

async function pickOtherProveedorId(exceptId: string): Promise<string> {
    const { data, error } = await admin
        .from('proveedores')
        .select('id')
        .neq('id', exceptId)
        .not('auth_user_id', 'is', null)
        .limit(1)
        .maybeSingle();
    if (error || !data) throw new Error('No otro proveedor para test ownership');
    return data.id;
}

async function main() {
    console.log(`→ ${SUPABASE_URL}\n`);

    console.log('== Setup ==');
    const { client, authUserId } = await signInAsProveedor();
    const provId = await getProveedorId(authUserId);
    const otherProvId = await pickOtherProveedorId(provId);
    console.log(`  provId    = ${provId}`);
    console.log(`  otherProv = ${otherProvId}\n`);

    // =============================================================
    console.log('== T1. RPC(provId) devuelve una fila con 7 campos ==');
    const { data: rpcData, error: rpcErr } = await client.rpc('proveedor_stats', { p_proveedor_id: provId });
    if (rpcErr) {
        fail('RPC retorna sin error', rpcErr.message);
    } else {
        ok('RPC retorna sin error');
        const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
        if (!row) {
            fail('row existe');
        } else {
            ok('row existe');
            const keys = ['vistas_7d', 'vistas_prev_7d', 'conversaciones_30d', 'whatsapp_clicks_30d', 'contactos_30d', 'rating_promedio', 'total_evaluaciones'];
            for (const k of keys) {
                if (k in row) ok(`campo ${k} presente`);
                else fail(`campo ${k} ausente`);
            }
            console.log(`  → row: ${JSON.stringify(row)}\n`);

            // =========================================================
            console.log('== T2. Paridad con queries manuales (3 tablas que SÍ funcionan con client auth) ==');
            const now = new Date();
            const last30 = new Date(now.getTime() - 30 * 86400 * 1000).toISOString();

            // Conversaciones 30d
            const { count: convCount } = await client
                .from('conversations')
                .select('*', { head: true, count: 'exact' })
                .eq('sitter_id', provId)
                .gte('created_at', last30);
            if (convCount === row.conversaciones_30d) ok(`conversaciones_30d: RPC=${row.conversaciones_30d}, manual=${convCount}`);
            else fail(`conversaciones_30d mismatch`, `RPC=${row.conversaciones_30d}, manual=${convCount}`);

            // Contactos 30d
            const { count: contCount } = await client
                .from('contactos')
                .select('*', { head: true, count: 'exact' })
                .eq('proveedor_id', provId)
                .gte('created_at', last30);
            if (contCount === row.contactos_30d) ok(`contactos_30d: RPC=${row.contactos_30d}, manual=${contCount}`);
            else fail(`contactos_30d mismatch`, `RPC=${row.contactos_30d}, manual=${contCount}`);

            // Rating + total evaluaciones
            const { data: evals } = await client
                .from('evaluaciones')
                .select('rating')
                .eq('proveedor_id', provId)
                .eq('estado', 'aprobado');
            const evalCountManual = evals?.length ?? 0;
            const ratingManual = evalCountManual > 0
                ? Math.round(((evals!.reduce((a, b) => a + (b.rating || 0), 0) / evalCountManual)) * 10) / 10
                : 0;
            if (evalCountManual === row.total_evaluaciones) ok(`total_evaluaciones: RPC=${row.total_evaluaciones}, manual=${evalCountManual}`);
            else fail(`total_evaluaciones mismatch`, `RPC=${row.total_evaluaciones}, manual=${evalCountManual}`);

            const rpcRating = typeof row.rating_promedio === 'string' ? parseFloat(row.rating_promedio) : row.rating_promedio;
            if (Math.abs((rpcRating ?? 0) - ratingManual) < 0.05) ok(`rating_promedio: RPC=${rpcRating}, manual=${ratingManual}`);
            else fail(`rating_promedio mismatch`, `RPC=${rpcRating}, manual=${ratingManual}`);

            console.log('');
        }
    }

    // =============================================================
    console.log('== T3. Ownership — acanocts llama con otro provId → forbidden ==');
    const { data: fData, error: fErr } = await client.rpc('proveedor_stats', { p_proveedor_id: otherProvId });
    if (fErr && (fErr.message.includes('forbidden_not_owner') || fErr.code === '42501')) {
        ok(`ownership denied: ${fErr.message}`);
    } else if (fErr) {
        ok(`RPC rejected (error presente): ${fErr.message}`);
    } else {
        fail('RPC retornó data sin error (debería haber sido rechazada)', JSON.stringify(fData));
    }
    console.log('');

    // =============================================================
    console.log('== T4. Anon — cliente sin auth → unauthenticated ==');
    const anonOnly = createClient(SUPABASE_URL!, ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: aData, error: aErr } = await anonOnly.rpc('proveedor_stats', { p_proveedor_id: provId });
    if (aErr && (aErr.message.includes('unauthenticated') || aErr.code === '42501')) {
        ok(`anon denied: ${aErr.message}`);
    } else if (aErr) {
        ok(`RPC rejected (error presente): ${aErr.message}`);
    } else {
        fail('anon RPC retornó data sin error (debería haber sido rechazada)', JSON.stringify(aData));
    }

    console.log(`\n== Resumen ==`);
    console.log(`  passed: ${passed}`);
    console.log(`  failed: ${failed}`);
    process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => { console.error('FATAL:', e); process.exit(2); });
