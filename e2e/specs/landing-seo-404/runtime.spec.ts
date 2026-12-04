// e2e/specs/landing-seo-404/runtime.spec.ts
// ---------------------------------------------------------------------------
// Sprint hf-tiendas-gate (2026-12-04) — spec runtime del catch-all
// `pages/[categoria]/[comuna].tsx`. El spec structural `tiendas-off/gate`
// mide patrones en el source y pasó verde mientras prod servía
// /tiendas/<comuna> con HTTP 200 vacío (vía catch-all) — demuestra que
// un test de patrón no prueba comportamiento.
//
// Este spec hace fetch HTTP real contra el preview del branch y asegura:
//   1. /<categoria-inexistente>/<comuna-valida> → 404
//   2. /<categoria-valida>/<comuna-inexistente> → 404
//   3. /<categoria-valida>/<comuna-valida>       → 200
//
// NO asserta /tiendas/<comuna> porque ese gate depende de
// `NEXT_PUBLIC_VERCEL_ENV !== 'production'` → en preview (gate=true) la
// ruta está encendida. Para verificar el 404 en prod se usa smoke manual
// post-deploy (ver reporte al PO).
//
// Bypass Vercel Deployment Protection: cada URL incluye el query
// `x-vercel-protection-bypass=<token>&x-vercel-set-bypass-cookie=samesitenone`
// (mismo patrón que `e2e/fixtures/cron-recordatorio.ts > endpointUrl`).
// Vercel emite `Set-Cookie: _vercel_jwt` + redirige 307 a la URL limpia;
// el APIRequestContext respeta la cookie en el segundo hop y recibe el
// status real de Next.js (404 o 200).
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;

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

test('[landing-seo-404] categoría inexistente → 404', async ({ request }) => {
    const r = await request.get(urlWithBypass('/categoria-que-no-existe-xyz/providencia'));
    expect(r.status(), 'categoría inexistente debe ser 404').toBe(404);
});

test('[landing-seo-404] comuna inexistente → 404', async ({ request }) => {
    const r = await request.get(urlWithBypass('/cuidado/comuna-que-no-existe-xyz'));
    expect(r.status(), 'comuna inexistente debe ser 404').toBe(404);
});

test('[landing-seo-404] categoría + comuna válidas → 200', async ({ request }) => {
    const r = await request.get(urlWithBypass('/cuidado/providencia'));
    expect(r.status(), 'landing válida debe ser 200').toBe(200);
});
