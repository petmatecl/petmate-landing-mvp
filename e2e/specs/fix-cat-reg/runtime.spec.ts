// e2e/specs/fix-cat-reg/runtime.spec.ts
// ---------------------------------------------------------------------------
// Sprint fix-cat-reg (2026-12-04) — spec runtime del selector de categorías
// en /register?rol=proveedor.
//
// El bug productivo: la lista de 9 opciones hardcoded en pages/register.tsx
// no incluía "Servicios funerarios" ni "Etología y Conducta", y "Peluquería"
// no coincidía con el nombre real de BD "Peluquería Canina/Felina". Un
// proveedor funerario o etólogo no podía registrarse.
//
// Fix: la lista se hidrata desde `categorias_servicio` activas (misma
// fuente que CategorySlider del home). Este spec protege la regresión
// futura: cualquier categoría nueva en BD debe aparecer automáticamente
// en el selector.
//
// Verificación: fetch categorías activas desde BD + navegar al Step 2 del
// wizard de registro proveedor + leer las <option> del select + comparar
// con la lista BD.
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

test.beforeAll(() => {
    if (!BASE) throw new Error('PLAYWRIGHT_BASE_URL no definido');
    if (!BYPASS) throw new Error('PLAYWRIGHT_BYPASS no definido');
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('NEXT_PUBLIC_SUPABASE_URL / ANON_KEY no definidos');
    assertBaseUrlIsNotProd(BASE);
});

function urlWithBypass(path: string): string {
    const url = new URL(path, BASE);
    url.searchParams.set('x-vercel-protection-bypass', BYPASS!);
    url.searchParams.set('x-vercel-set-bypass-cookie', 'samesitenone');
    return url.toString();
}

test('[fix-cat-reg] /register selector contiene todas las categorías activas de BD', async ({ page }) => {
    // 1. Fetch categorías activas desde BD (misma query que el componente hidratado).
    const supa = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!);
    const { data: bdCategorias, error } = await supa
        .from('categorias_servicio')
        .select('slug, nombre')
        .eq('activa', true)
        .order('orden', { ascending: true, nullsFirst: false });
    expect(error, 'fetch categorias activas BD').toBeNull();
    expect(bdCategorias, 'BD debe retornar al menos 1 categoría activa').toBeTruthy();
    expect(bdCategorias!.length).toBeGreaterThan(0);
    const bdSlugs = new Set(bdCategorias!.map(c => c.slug));

    // 2. Navegar al wizard de registro proveedor (Step 2 muestra el selector
    // de categoría si rol=proveedor).
    await page.goto(urlWithBypass('/register?rol=proveedor'));
    await page.waitForSelector('#register-categoria', { state: 'attached', timeout: 15_000 });

    // 3. Esperar que el useEffect hidrate la lista con BD (si el fetch
    // falla, el fallback estático tiene los 11 slugs mínimos que incluyen
    // etologia y servicios-funerarios).
    await page.waitForFunction(
        (expectedCount) => {
            const select = document.querySelector<HTMLSelectElement>('#register-categoria');
            if (!select) return false;
            const realOpts = Array.from(select.options).filter(o => o.value !== '');
            return realOpts.length >= expectedCount;
        },
        bdCategorias!.length,
        { timeout: 10_000 },
    );

    // 4. Leer los options del select en el DOM.
    const uiSlugs = await page.$$eval(
        '#register-categoria option',
        (opts) => opts.map(o => (o as HTMLOptionElement).value).filter(v => v !== ''),
    );
    const uiSet = new Set(uiSlugs);

    // 5. Verificar bijection: cada slug activo de BD está en el UI, y cero
    // slugs extra en UI que no estén en BD (evita hardcoding desatualizado).
    const faltanEnUi = Array.from(bdSlugs).filter(s => !uiSet.has(s));
    const extrasEnUi = Array.from(uiSet).filter(s => !bdSlugs.has(s));

    expect(faltanEnUi, 'cero categorías BD faltantes del selector').toEqual([]);
    expect(extrasEnUi, 'cero categorías hardcoded extra en selector que no estén activas en BD').toEqual([]);
});

test('[fix-cat-reg] /register selector incluye Servicios funerarios + Etología (regresión productiva)', async ({ page }) => {
    // Regression guard específico del bug reportado 2026-12-04: aunque la
    // query bijection del test anterior lo cubre implícitamente, este
    // afirma la presencia explícita de los 2 slugs que el PO detectó
    // ausentes. Sirve como anchor del incidente en la suite.
    await page.goto(urlWithBypass('/register?rol=proveedor'));
    await page.waitForSelector('#register-categoria', { state: 'attached', timeout: 15_000 });

    const slugs = await page.$$eval(
        '#register-categoria option',
        (opts) => opts.map(o => (o as HTMLOptionElement).value).filter(v => v !== ''),
    );
    expect(slugs, 'selector debe incluir "etologia"').toContain('etologia');
    expect(slugs, 'selector debe incluir "servicios-funerarios"').toContain('servicios-funerarios');
});
