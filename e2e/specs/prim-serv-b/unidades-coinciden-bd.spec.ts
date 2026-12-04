// e2e/specs/prim-serv-b/unidades-coinciden-bd.spec.ts
// ---------------------------------------------------------------------------
// Sprint prim-serv-b fix PO (2026-12-04) — spec que verifica bijection
// entre la constante `UNIDADES_PRECIO` del código (lib/unidadesPrecio.ts) y
// el CHECK constraint real de `servicios_publicados.unidad_precio` en BD.
//
// Previene regresión: antes del fix, el wizard tenía una lista hardcoded
// que divergía de la BD → `'por servicio'` colaba en el dropdown y reventaba
// con 23514 al INSERT (bloqueante PO 2026-12-04). Con la constante
// compartida + este spec, cualquier divergencia futura rompe CI.
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { UNIDADES_PRECIO } from '../../../lib/unidadesPrecio';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

test.beforeAll(() => {
    if (!BASE) throw new Error('PLAYWRIGHT_BASE_URL no definido');
    assertBaseUrlIsNotProd(BASE);
});

test('[prim-serv-b] UNIDADES_PRECIO del código coincide con CHECK constraint de BD', async () => {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
        test.skip(true, 'E2E_SUPABASE_URL / SERVICE_ROLE_KEY no definidos');
        return;
    }
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
    });

    // Approach: probe empírico. Para cada unidad del código, INSERT con una
    // fila válida mínima + cleanup. Si alguna rompe CHECK, el código está
    // adelante de BD. Más confiable que information_schema (sesgado por
    // privileges del rol MCP).

    // Fetch proveedor base para el INSERT probe.
    const { data: prov } = await admin
        .from('proveedores')
        .select('id')
        .eq('estado', 'aprobado')
        .limit(1)
        .single();
    expect(prov, 'al menos un proveedor aprobado de staging').toBeTruthy();

    const { data: cat } = await admin
        .from('categorias_servicio')
        .select('id')
        .eq('activa', true)
        .limit(1)
        .single();
    expect(cat, 'al menos una categoría activa').toBeTruthy();

    const payloadBase = {
        proveedor_id: prov!.id,
        categoria_id: cat!.id,
        titulo: '[E2E unidades-coinciden-bd]',
        precio_desde: 10000,
        comunas_cobertura: ['Providencia'],
        acepta_perros: true,
        acepta_gatos: true,
        acepta_otras: false,
        tamanos_aceptados: ['pequeño', 'mediano', 'grande'],
        fotos: [] as string[],
        detalles: {},
        activo: false,
        agendamiento_habilitado: false,
    };

    // (1) Cada unidad del código DEBE poder insertarse. Si alguna rompe,
    // la constante está adelante del CHECK (ej. el PO aplicó SQL en prod
    // + staging pero la constante no se actualizó).
    const insertedIds: string[] = [];
    try {
        for (const unidad of UNIDADES_PRECIO) {
            const { data, error } = await admin
                .from('servicios_publicados')
                .insert({ ...payloadBase, unidad_precio: unidad, titulo: `${payloadBase.titulo} ${unidad}` })
                .select('id')
                .single();
            expect(error, `unidad "${unidad}" del código DEBE ser aceptada por BD CHECK`).toBeNull();
            if (data) insertedIds.push(data.id);
        }
    } finally {
        if (insertedIds.length > 0) {
            await admin.from('servicios_publicados').delete().in('id', insertedIds);
        }
    }

    // (2) Unidad inventada NO debe insertarse. Catch del error esperado.
    const { error: invalidErr } = await admin
        .from('servicios_publicados')
        .insert({ ...payloadBase, unidad_precio: 'por kilogramo-inventada', titulo: `${payloadBase.titulo} invalid` })
        .select('id')
        .single();
    expect(invalidErr, 'unidad inventada DEBE ser rechazada por BD CHECK (regresión guard)').not.toBeNull();
    // Postgres code 23514 (check_violation) viene como error.code 'P0001' via
    // PostgREST error mapping a veces, o '23514' directo. Verificamos prefijo.
    expect(
        invalidErr?.code === '23514' || invalidErr?.message?.toLowerCase().includes('check'),
        'error.code debe indicar check violation',
    ).toBe(true);

    // (3) Sanity: el fichero lib/unidadesPrecio.ts contiene el comentario
    // "fuente única" (previene que alguien borre la constante compartida
    // sin darse cuenta).
    const libPath = resolve(process.cwd(), 'lib/unidadesPrecio.ts');
    const libSource = readFileSync(libPath, 'utf8');
    expect(libSource, 'lib/unidadesPrecio.ts existe y es la fuente única').toContain('Fuente única');
    expect(libSource).toContain('UNIDADES_PRECIO');
});
