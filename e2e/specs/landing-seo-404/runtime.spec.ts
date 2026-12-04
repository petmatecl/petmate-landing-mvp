// e2e/specs/landing-seo-404/runtime.spec.ts
// ---------------------------------------------------------------------------
// Sprint hf-tiendas-gate (2026-12-04) — spec runtime del catch-all
// `pages/[categoria]/[comuna].tsx`. El spec structural `tiendas-off/gate`
// mide patrones en el source y pasó verde mientras prod servía
// /tiendas/<comuna> con HTTP 200 vacío (vía catch-all) — demuestra que
// un test de patrón no prueba comportamiento.
//
// Este spec hace fetch HTTP real contra el preview del branch (via
// `PLAYWRIGHT_BASE_URL`) y asegura:
//   1. /<categoria-inexistente>/<comuna-valida> → 404
//   2. /<categoria-valida>/<comuna-inexistente> → 404
//   3. /<categoria-valida>/<comuna-valida>       → 200
//
// NO asserta /tiendas/<comuna> porque ese gate depende de
// `NEXT_PUBLIC_VERCEL_ENV !== 'production'` → en preview (gate=true) la
// ruta está encendida. Para verificar el 404 en prod se usa smoke manual
// post-deploy (ver reporte al PO).
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;

test.beforeAll(() => {
    if (!BASE) throw new Error('PLAYWRIGHT_BASE_URL no definido');
    assertBaseUrlIsNotProd(BASE);
});

test('[landing-seo-404] categoría inexistente → 404', async ({ request }) => {
    const r = await request.get(`${BASE}/categoria-que-no-existe-xyz/providencia`, {
        maxRedirects: 0,
    });
    expect(r.status(), 'categoría inexistente debe ser 404').toBe(404);
});

test('[landing-seo-404] comuna inexistente → 404', async ({ request }) => {
    const r = await request.get(`${BASE}/cuidado/comuna-que-no-existe-xyz`, {
        maxRedirects: 0,
    });
    expect(r.status(), 'comuna inexistente debe ser 404').toBe(404);
});

test('[landing-seo-404] categoría + comuna válidas → 200', async ({ request }) => {
    const r = await request.get(`${BASE}/cuidado/providencia`, {
        maxRedirects: 0,
    });
    expect(r.status(), 'landing válida debe ser 200').toBe(200);
});
