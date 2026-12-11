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
        // Cascada por tabla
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
        await new Promise(r => setTimeout(r, 500)); // pausa 500ms entre chunks
    }
    return totalDeleted;
}

(async () => {
    const r2 = await deleteBatch('Lote 2: Cuidado de mascota (test F2-3)%', 'Cuidado de mascota (test F2-3)%');
    console.log(`\nLote 2 total deleted: ${r2}`);
})();
