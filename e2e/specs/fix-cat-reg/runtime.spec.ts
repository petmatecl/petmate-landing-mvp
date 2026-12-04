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
// fuente que CategorySlider del home) con fallback estático de 11 slugs
// (etología + funerarios incluidos) para primer render + resiliencia.
//
// Este spec protege la regresión futura:
//   (1) El selector contiene AL MENOS los 11 slugs del fallback estático
//       (etologia + servicios-funerarios explícitos).
//   (2) Si el fetch BD hidrata, la lista crece — pero nunca encoge por
//       debajo del mínimo del fallback.
//
// No usa env vars Supabase (fetch BD) para evitar fail cuando el CI no
// las propaga. La lectura del DOM del preview es suficiente para
// atrapar la regresión principal (la lista fija sin categorías nuevas).
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;

// Slugs mínimos que la lista del selector DEBE contener post-fix.
// Esta lista coincide con el `CATEGORIES_FALLBACK` de pages/register.tsx.
// Si BD agrega una categoría nueva y se actualiza el fallback, agregar
// acá también.
const SLUGS_MINIMOS = [
    'cuidado',
    'guarderia',
    'paseos',
    'peluqueria',
    'adiestramiento',
    'veterinario',
    'etologia',             // ← regresión 2026-12-04 anchor
    'traslado',
    'fotografia',
    'retratos',
    'servicios-funerarios', // ← regresión 2026-12-04 anchor
];

test.beforeAll(() => {
    if (!BASE) throw new Error('PLAYWRIGHT_BASE_URL no definido');
    if (!BYPASS) throw new Error('PLAYWRIGHT_BYPASS no definido');
    assertBaseUrlIsNotProd(BASE);
});

function urlWithBypass(path: string): string {
    const url = new URL(path, BASE);
    url.searchParams.set('x-vercel-protection-bypass', BYPASS!);
    url.searchParams.set('x-vercel-set-bypass-cookie', 'samesitenone');
    return url.toString();
}

test('[fix-cat-reg] /register selector incluye los 11 slugs mínimos', async ({ page }) => {
    await page.goto(urlWithBypass('/register?rol=proveedor'));
    await page.waitForSelector('#register-categoria', { state: 'attached', timeout: 15_000 });

    // Esperar que haya al menos N options (deja margen para que el
    // useEffect de hidratación BD corra; el fallback ya tiene 11 así
    // que debería estar presente desde el primer render).
    await page.waitForFunction(
        (minCount) => {
            const select = document.querySelector<HTMLSelectElement>('#register-categoria');
            if (!select) return false;
            const realOpts = Array.from(select.options).filter(o => o.value !== '');
            return realOpts.length >= minCount;
        },
        SLUGS_MINIMOS.length,
        { timeout: 10_000 },
    );

    const slugs = await page.$$eval(
        '#register-categoria option',
        (opts) => opts.map(o => (o as HTMLOptionElement).value).filter(v => v !== ''),
    );

    const faltantes = SLUGS_MINIMOS.filter(s => !slugs.includes(s));
    expect(faltantes, 'selector debe incluir los 11 slugs mínimos del fallback').toEqual([]);
});

test('[fix-cat-reg] /register selector incluye Servicios funerarios + Etología (regresión productiva)', async ({ page }) => {
    // Regression guard específico del bug reportado 2026-12-04: aunque el
    // test anterior lo cubre implícitamente, este afirma la presencia
    // explícita de los 2 slugs que el PO detectó ausentes. Sirve como
    // anchor del incidente en la suite.
    await page.goto(urlWithBypass('/register?rol=proveedor'));
    await page.waitForSelector('#register-categoria', { state: 'attached', timeout: 15_000 });
    await page.waitForFunction(
        () => {
            const select = document.querySelector<HTMLSelectElement>('#register-categoria');
            if (!select) return false;
            return Array.from(select.options).some(o => o.value === 'etologia')
                && Array.from(select.options).some(o => o.value === 'servicios-funerarios');
        },
        undefined,
        { timeout: 10_000 },
    );

    const slugs = await page.$$eval(
        '#register-categoria option',
        (opts) => opts.map(o => (o as HTMLOptionElement).value).filter(v => v !== ''),
    );
    expect(slugs, 'selector debe incluir "etologia"').toContain('etologia');
    expect(slugs, 'selector debe incluir "servicios-funerarios"').toContain('servicios-funerarios');
});
