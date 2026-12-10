// e2e/specs/eventos-tracking/ficha-browser.spec.ts
// ---------------------------------------------------------------------------
// Sprint eventos-fix (2026-12-10) — verificación browser-level del fix al
// bug `void supabase.from(...).insert({...})` (thenable descartado sin
// activar). Antes del fix: cero POST a /rest/v1/eventos_tracking salía del
// browser. Después del fix: cada vista + cada click chat/WhatsApp genera
// 1 POST status 201.
//
// Scope PO (2026-12-10):
//   T1 (anon): abrir una ficha deslogueado → debe salir POST con
//       tipo=vista_servicio → status 201.
//
// NOTA T2 click_whatsapp: eliminado en este PR por falta de fixture
// de proveedor con mostrar_whatsapp + telefono garantizados. Va en PR
// chico aparte con fixture dedicado + fail (no skip) si el botón no
// renderiza. GO PO explícito 2026-12-10.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';

// Staging — UUID conocida de chat-open-error/regresion.spec.ts.
// Si en el futuro se borra esa ficha, el spec reporta "page title 404"
// y es trivial actualizar la constante.
const SERVICIO_FICHA_ID = '385063f9-8fd0-4322-aa33-a866fa7cd2b4';

const bypassToken = process.env.PLAYWRIGHT_BYPASS ?? '';
function fichaUrl(baseURL: string): string {
    const url = new URL(`/servicio/${SERVICIO_FICHA_ID}`, baseURL);
    if (bypassToken) {
        url.searchParams.set('x-vercel-protection-bypass', bypassToken);
        url.searchParams.set('x-vercel-set-bypass-cookie', 'samesitenone');
    }
    return url.toString();
}

const EVENTOS_URL_RE = /\/rest\/v1\/eventos_tracking(\?|$)/;

test.describe('eventos_tracking browser contract', () => {
    test.describe('T1 anon vista_servicio', () => {
        test.use({ storageState: { cookies: [], origins: [] } });

        test('ficha anon dispara POST eventos_tracking tipo=vista_servicio status 201', async ({ page, baseURL }) => {
            expect(baseURL).toBeTruthy();

            // Capturar la request ANTES de navegar.
            const postPromise = page.waitForRequest(
                (req) => req.method() === 'POST' && EVENTOS_URL_RE.test(req.url()),
                { timeout: 15_000 },
            );

            await page.goto(fichaUrl(baseURL!), { waitUntil: 'domcontentloaded' });

            const req = await postPromise;
            const body = req.postDataJSON?.() as { tipo?: string } | undefined;
            expect(body?.tipo, 'POST body.tipo').toBe('vista_servicio');

            const resp = await req.response();
            expect(resp, 'response debe existir').not.toBeNull();
            expect(resp!.status(), 'status esperado 201 (RLS INSERT anon OK)').toBe(201);
        });
    });
});
