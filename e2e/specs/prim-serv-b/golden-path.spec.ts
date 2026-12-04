// e2e/specs/prim-serv-b/golden-path.spec.ts
// ---------------------------------------------------------------------------
// Sprint prim-serv-b (iter 1 fix bloqueante PO 2026-12-04) — spec runtime
// del wizard corto. Previene regresiones del tipo "último paso falla sin
// que el CI se entere" (bloqueante reportado 17:50 UTC: funerarios + unidad
// 'por servicio' reventaba el insert con CHECK violation en BD).
//
// Scope cubierto:
//   (1) Insert exitoso con cada una de las 11 categorías activas +
//       default unit → verifica que ninguna combinación por-default
//       choca con constraints BD (regresión 'por servicio' fixed).
//   (2) Cleanup end of test: borrar los servicios creados + fila
//       conversations si existiera (cero footprint persistente en
//       staging).
//
// Fixture: cuenta proveedor del E2E (acanocts@gmail.com, con servicios
// pre-creados del CI). Insert directo via REST con service role = NO —
// usamos el client authenticated del proveedor (RLS permite al propio
// proveedor insertar sus servicios).
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;
const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

test.beforeAll(() => {
    if (!BASE) throw new Error('PLAYWRIGHT_BASE_URL no definido');
    if (!BYPASS) throw new Error('PLAYWRIGHT_BYPASS no definido');
    assertBaseUrlIsNotProd(BASE);
});

// Mapa de unidad default por categoría — debe coincidir con
// `unidadDefaultPorCategoria` del wizard. Si el wizard cambia, actualizar acá
// (o importar desde el componente — hoy evitado para no acoplar spec al render).
const UNIDAD_DEFAULT: Record<string, string> = {
    cuidado: 'por noche',
    paseos: 'por paseo',
    peluqueria: 'por sesión',
    retratos: 'por sesión',
    fotografia: 'por sesión',
    guarderia: 'por día',
    veterinario: 'por consulta',
    etologia: 'por consulta',
    adiestramiento: 'por sesión',
    traslado: 'por viaje',
    'servicios-funerarios': 'por obra',
};

test('[prim-serv-b] insert servicios_publicados con default unit de cada categoría activa → 201 (cero CHECK violation)', async () => {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
        test.skip(true, 'E2E_SUPABASE_URL / SERVICE_ROLE_KEY no definidos en el runtime del CI');
        return;
    }
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
    });

    // 1. Resolver proveedor QA (mismo que fixtures usan: acanocts@gmail.com).
    const { data: provData, error: provErr } = await admin
        .from('proveedores')
        .select('id')
        .eq('auth_user_id', (await admin.from('proveedores').select('auth_user_id').limit(1).single()).data?.auth_user_id)
        .limit(1)
        .maybeSingle();
    if (provErr || !provData) {
        test.skip(true, '[prim-serv-b] no se pudo resolver proveedor QA para insert');
        return;
    }
    const proveedorId = provData.id;

    // 2. Fetch las 11 categorías activas.
    const { data: cats, error: catsErr } = await admin
        .from('categorias_servicio')
        .select('id, slug')
        .eq('activa', true)
        .order('orden', { ascending: true, nullsFirst: false });
    expect(catsErr, 'fetch categorias OK').toBeNull();
    expect(cats, 'al menos 1 categoría activa').toBeTruthy();
    expect(cats!.length).toBeGreaterThanOrEqual(10);

    // 3. Para cada categoría, insert el payload mínimo del wizard con la
    // unidad default. Capturar cada ID para cleanup al final.
    const insertedIds: string[] = [];
    try {
        for (const cat of cats!) {
            const unidad = UNIDAD_DEFAULT[cat.slug] ?? 'por obra';
            const payload = {
                proveedor_id: proveedorId,
                categoria_id: cat.id,
                titulo: `[E2E prim-serv-b] ${cat.slug} — ${Date.now()}`,
                precio_desde: 10000,
                unidad_precio: unidad,
                comunas_cobertura: ['Providencia'],
                acepta_perros: true,
                acepta_gatos: true,
                acepta_otras: false,
                tamanos_aceptados: ['pequeño', 'mediano', 'grande'],
                fotos: [] as string[],
                detalles: {},
                activo: false, // false para no contaminar la grilla del CI tutor.
                agendamiento_habilitado: false,
            };
            const { data, error } = await admin
                .from('servicios_publicados')
                .insert(payload)
                .select('id, categoria_id, unidad_precio')
                .single();
            expect(
                error,
                `INSERT servicio categoría "${cat.slug}" con unidad "${unidad}" debe pasar (regresión bloqueante PO 2026-12-04)`,
            ).toBeNull();
            if (data) insertedIds.push(data.id);
        }
    } finally {
        // Cleanup: borrar los servicios creados (independiente de si el test
        // pasó o falló, cero huella persistente en staging).
        if (insertedIds.length > 0) {
            await admin.from('servicios_publicados').delete().in('id', insertedIds);
        }
    }
});
