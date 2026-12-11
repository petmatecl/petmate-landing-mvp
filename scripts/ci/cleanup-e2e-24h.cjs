#!/usr/bin/env node
// scripts/ci/cleanup-e2e-24h.cjs
// ---------------------------------------------------------------------------
// Sprint e2e-teardown (2026-12-11) — PO item #1: job al final del CI que
// borra leftovers E2E de staging con más de 24 h. Protege el Disk IO
// Budget de Supabase staging (incidente 2026-12-10/11 cuando se agotó
// por crecimiento acumulado de servicios E2E).
//
// Patrones cubiertos (los que vi crecer en el breakdown 2026-12-11):
//   - servicios_publicados.titulo:
//       Cuidado de mascota (test F2-3)%
//       [E2E B4 ficha-visitante]%
//       e2e-f2-3-%
//       [E2E %
//       esto es una prueba%
//   - usuarios_buscadores.nombre:
//       % Test (incluye "P8Positivo Test", etc.)
//
// Cascada por tabla (orden preserva FKs):
//   evaluaciones → agendamientos → eventos_tracking → favoritos → contactos
//   → conversations → servicios_publicados
//
// Idempotente. Si no hay matches → log + return. Loguea count por DELETE.
//
// ENV requeridas (desde el workflow):
//   NEXT_PUBLIC_SUPABASE_URL (debe contener jmtadvdkicyylcwjcmcl)
//   SUPABASE_SERVICE_ROLE_KEY
// ---------------------------------------------------------------------------
require('dotenv').config({ path: process.env.ENV_FILE || '.env.staging' });
const { createClient } = require('@supabase/supabase-js');

const CUTOFF_HOURS = Number(process.env.CLEANUP_CUTOFF_HOURS || 24);
const DRY_RUN = process.env.CLEANUP_DRY_RUN === '1';

const SERVICIO_PATTERNS = [
    'Cuidado de mascota (test F2-3)%',
    '[E2E B4 ficha-visitante]%',
    'e2e-f2-3-%',
    '[E2E %',
    'esto es una prueba%',
];
const USUARIO_PATTERNS = [
    '% Test',
];

(async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) { console.error('[cleanup-e2e] faltan ENV'); process.exit(1); }
    if (!url.includes('jmtadvdkicyylcwjcmcl')) {
        console.error(`[cleanup-e2e] URL "${url}" NO es staging. ABORT.`);
        process.exit(1);
    }

    const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const cutoffIso = new Date(Date.now() - CUTOFF_HOURS * 60 * 60 * 1000).toISOString();
    console.log(`[cleanup-e2e] staging ${url}`);
    console.log(`[cleanup-e2e] cutoff > ${CUTOFF_HOURS}h (created_at < ${cutoffIso})`);
    console.log(`[cleanup-e2e] dry_run=${DRY_RUN}`);
    console.log('');

    let totalServicios = 0;
    for (const pattern of SERVICIO_PATTERNS) {
        const { data: rows, error } = await admin
            .from('servicios_publicados')
            .select('id')
            .ilike('titulo', pattern)
            .lt('created_at', cutoffIso);
        if (error) { console.error(`[cleanup-e2e] SELECT "${pattern}": ${error.message}`); continue; }
        const ids = (rows || []).map(r => r.id);
        console.log(`  servicios_publicados "${pattern}": ${ids.length} candidatos`);
        if (ids.length === 0) continue;
        if (DRY_RUN) { totalServicios += ids.length; continue; }
        // Cascada
        for (const tbl of ['evaluaciones', 'agendamientos', 'eventos_tracking', 'favoritos', 'contactos', 'conversations']) {
            // Chunks de 50 para no saturar
            let subtotal = 0;
            for (let i = 0; i < ids.length; i += 50) {
                const chunk = ids.slice(i, i + 50);
                const { count: c, error: e } = await admin.from(tbl).delete({ count: 'exact' }).in('servicio_id', chunk);
                if (e) console.warn(`    DELETE ${tbl} chunk ${i}: ${e.message}`);
                else subtotal += c || 0;
            }
            console.log(`    cascade ${tbl}: ${subtotal} rows`);
        }
        // Servicios
        let sdel = 0;
        for (let i = 0; i < ids.length; i += 50) {
            const chunk = ids.slice(i, i + 50);
            const { count: c, error: e } = await admin.from('servicios_publicados').delete({ count: 'exact' }).in('id', chunk);
            if (e) console.warn(`    DELETE servicios chunk ${i}: ${e.message}`);
            else sdel += c || 0;
        }
        console.log(`    servicios_publicados: ${sdel} deleted`);
        totalServicios += sdel;
    }

    let totalUsuarios = 0;
    for (const pattern of USUARIO_PATTERNS) {
        const { data: rows, error } = await admin
            .from('usuarios_buscadores')
            .select('id, auth_user_id')
            .ilike('nombre', pattern)
            .lt('created_at', cutoffIso);
        if (error) { console.error(`[cleanup-e2e] SELECT usuarios "${pattern}": ${error.message}`); continue; }
        const ids = (rows || []).map(r => r.id);
        const authIds = (rows || []).map(r => r.auth_user_id).filter(Boolean);
        console.log(`  usuarios_buscadores "${pattern}": ${ids.length} candidatos`);
        if (ids.length === 0) continue;
        if (DRY_RUN) { totalUsuarios += ids.length; continue; }
        // Cascada por auth_user_id: contactos, favoritos, notifications
        for (const tbl of ['favoritos', 'notifications']) {
            let subtotal = 0;
            for (let i = 0; i < authIds.length; i += 50) {
                const chunk = authIds.slice(i, i + 50);
                const { count: c, error: e } = await admin.from(tbl).delete({ count: 'exact' }).in('user_id', chunk);
                if (e) console.warn(`    DELETE ${tbl} chunk ${i}: ${e.message}`);
                else subtotal += c || 0;
            }
            console.log(`    cascade ${tbl} (user_id): ${subtotal} rows`);
        }
        // contactos usa auth_user_id
        {
            let subtotal = 0;
            for (let i = 0; i < authIds.length; i += 50) {
                const chunk = authIds.slice(i, i + 50);
                const { count: c, error: e } = await admin.from('contactos').delete({ count: 'exact' }).in('auth_user_id', chunk);
                if (e) console.warn(`    DELETE contactos chunk ${i}: ${e.message}`);
                else subtotal += c || 0;
            }
            console.log(`    cascade contactos (auth_user_id): ${subtotal} rows`);
        }
        // usuarios_buscadores
        let udel = 0;
        for (let i = 0; i < ids.length; i += 50) {
            const chunk = ids.slice(i, i + 50);
            const { count: c, error: e } = await admin.from('usuarios_buscadores').delete({ count: 'exact' }).in('id', chunk);
            if (e) console.warn(`    DELETE usuarios_buscadores chunk ${i}: ${e.message}`);
            else udel += c || 0;
        }
        console.log(`    usuarios_buscadores: ${udel} deleted`);
        totalUsuarios += udel;
    }

    console.log('');
    console.log(`[cleanup-e2e] DONE — total servicios: ${totalServicios}, total usuarios: ${totalUsuarios}`);
})();
