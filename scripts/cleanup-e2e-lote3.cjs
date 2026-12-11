require('dotenv').config({ path: '.env.staging' });
const { createClient } = require('@supabase/supabase-js');
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

async function deleteBatch(label, pattern, batchSize = 50) {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL.includes('jmtadvdkicyylcwjcmcl')) { console.error('NOT STAGING'); process.exit(1); }
    console.log(`\n=== ${label} ===`);
    const { data: all } = await admin.from('servicios_publicados').select('id').ilike('titulo', pattern);
    const allIds = (all || []).map(r => r.id);
    console.log(`  total: ${allIds.length}`);
    if (allIds.length === 0) return 0;
    let totalDeleted = 0;
    for (let i = 0; i < allIds.length; i += batchSize) {
        const chunk = allIds.slice(i, i + batchSize);
        await admin.from('evaluaciones').delete().in('servicio_id', chunk);
        await admin.from('agendamientos').delete().in('servicio_id', chunk);
        await admin.from('eventos_tracking').delete().in('servicio_id', chunk);
        await admin.from('favoritos').delete().in('servicio_id', chunk);
        await admin.from('contactos').delete().in('servicio_id', chunk);
        await admin.from('conversations').delete().in('servicio_id', chunk);
        const { count, error } = await admin.from('servicios_publicados').delete({ count: 'exact' }).in('id', chunk);
        if (error) { console.error(`  chunk ${i}-${i + chunk.length} del err:`, error.message); break; }
        totalDeleted += count || 0;
        console.log(`  chunk ${i}-${i + chunk.length - 1}: deleted ${count}`);
        await new Promise(r => setTimeout(r, 500));
    }
    return totalDeleted;
}

(async () => {
    const r3 = await deleteBatch('Lote 3: e2e-f2-3-%', 'e2e-f2-3-%');
    console.log(`\nLote 3 total deleted: ${r3}`);
    const r4 = await deleteBatch('Lote 4: esto es una prueba%', 'esto es una prueba%');
    console.log(`\nLote 4 total deleted: ${r4}`);

    // Verify remaining
    console.log('\n=== Post-cleanup counts (deberían ser 0) ===');
    for (const pat of ['Cuidado de mascota (test F2-3)%', '[E2E B4 ficha-visitante]%', 'e2e-f2-3-%', 'esto es una prueba%']) {
        const { count } = await admin.from('servicios_publicados').select('*', { count: 'exact', head: true }).ilike('titulo', pat);
        console.log(`  "${pat}": ${count}`);
    }
    const { count: totalServ } = await admin.from('servicios_publicados').select('*', { count: 'exact', head: true });
    console.log(`\n  Total servicios en staging ahora: ${totalServ}`);
})();
