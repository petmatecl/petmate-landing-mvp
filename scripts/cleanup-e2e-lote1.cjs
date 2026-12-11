require('dotenv').config({ path: '.env.staging' });
const { createClient } = require('@supabase/supabase-js');
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

(async () => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL.includes('jmtadvdkicyylcwjcmcl')) {
        console.error('NOT STAGING — abort'); process.exit(1);
    }
    console.log('Lote 1: [E2E B4 ficha-visitante]');

    // 1. Get ids
    const { data: svcs, error: svcErr } = await admin.from('servicios_publicados')
        .select('id, titulo').ilike('titulo', '[E2E B4 ficha-visitante]%');
    if (svcErr) { console.error('ERR query:', svcErr); process.exit(1); }
    const ids = (svcs || []).map(s => s.id);
    console.log(`  ${ids.length} servicios a borrar`);

    if (ids.length === 0) { console.log('OK nothing to do.'); return; }

    // 2. Count cascade targets before
    const { count: ag } = await admin.from('agendamientos').select('*', { count: 'exact', head: true }).in('servicio_id', ids);
    const { count: evt } = await admin.from('eventos_tracking').select('*', { count: 'exact', head: true }).in('servicio_id', ids);
    const { count: fav } = await admin.from('favoritos').select('*', { count: 'exact', head: true }).in('servicio_id', ids);
    const { count: cont } = await admin.from('contactos').select('*', { count: 'exact', head: true }).in('servicio_id', ids);
    const { count: conv } = await admin.from('conversations').select('*', { count: 'exact', head: true }).in('servicio_id', ids);
    const { count: eval_ } = await admin.from('evaluaciones').select('*', { count: 'exact', head: true }).in('servicio_id', ids);
    console.log(`  cascade: agendamientos=${ag}, eventos=${evt}, favoritos=${fav}, contactos=${cont}, conversations=${conv}, evaluaciones=${eval_}`);

    // 3. Delete cascade manually (order: deps first)
    // Evaluaciones
    if ((eval_ || 0) > 0) {
        const { error } = await admin.from('evaluaciones').delete().in('servicio_id', ids);
        if (error) console.error('  evaluaciones del fail:', error.message); else console.log('  evaluaciones: deleted');
    }
    // Agendamientos
    if ((ag || 0) > 0) {
        const { error } = await admin.from('agendamientos').delete().in('servicio_id', ids);
        if (error) console.error('  agendamientos del fail:', error.message); else console.log('  agendamientos: deleted');
    }
    // Eventos_tracking
    if ((evt || 0) > 0) {
        const { error } = await admin.from('eventos_tracking').delete().in('servicio_id', ids);
        if (error) console.error('  eventos_tracking del fail:', error.message); else console.log('  eventos_tracking: deleted');
    }
    // Favoritos
    if ((fav || 0) > 0) {
        const { error } = await admin.from('favoritos').delete().in('servicio_id', ids);
        if (error) console.error('  favoritos del fail:', error.message); else console.log('  favoritos: deleted');
    }
    // Contactos
    if ((cont || 0) > 0) {
        const { error } = await admin.from('contactos').delete().in('servicio_id', ids);
        if (error) console.error('  contactos del fail:', error.message); else console.log('  contactos: deleted');
    }
    // Conversations (puede tener messages → let CASCADE on conversations handle, or delete first)
    if ((conv || 0) > 0) {
        const { error } = await admin.from('conversations').delete().in('servicio_id', ids);
        if (error) console.error('  conversations del fail:', error.message); else console.log('  conversations: deleted');
    }
    // Servicios
    const { error: svcDelErr, count: svcDeleted } = await admin.from('servicios_publicados').delete({ count: 'exact' }).in('id', ids);
    if (svcDelErr) { console.error('  servicios del FAIL:', svcDelErr.message); process.exit(1); }
    console.log(`  servicios: deleted ${svcDeleted}`);

    console.log('Lote 1 OK.');
})();
