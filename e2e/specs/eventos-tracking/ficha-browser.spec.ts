// e2e/specs/eventos-tracking/ficha-browser.spec.ts
// ---------------------------------------------------------------------------
// Sprint eventos-fix (2026-12-10) — verificación browser-level del fix al
// bug `void supabase.from(...).insert({...})` (thenable descartado sin
// activar). Antes del fix: cero POST a /rest/v1/eventos_tracking salía del
// browser. Después del fix: cada vista + cada click chat/WhatsApp genera
// 1 POST status 201.
//
// Scope PO (2026-12-10 feedback):
//   T1 (anon): abrir una ficha deslogueado → debe salir POST con
//       tipo=vista_servicio → status 201.
//   T2 (tutor): clicar el botón WhatsApp en una ficha logueado → debe
//       salir POST con tipo=click_whatsapp → status 201.
//
// Estrategia:
//   - T1 override storageState a vacío (anon).
//   - T2 override storageState a tutor (reusa e2e/.auth/tutor.json).
//   - Ambos usan una ficha staging con FK válida (SERVICIO_FICHA_ID) y
//     escuchan requests con `page.waitForRequest`.
//   - T2 gracefully skip si el botón WhatsApp no aparece (depende del
//     proveedor tener `mostrar_whatsapp=true` + `telefono` no null).
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import path from 'path';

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

    test.describe('T2 tutor click_whatsapp', () => {
        const tutorAuth = path.resolve(__dirname, '../../.auth/tutor.json');
        test.use({ storageState: tutorAuth });

        test('tutor click WhatsApp dispara POST eventos_tracking tipo=click_whatsapp status 201', async ({ page, baseURL }) => {
            expect(baseURL).toBeTruthy();

            await page.goto(fichaUrl(baseURL!), { waitUntil: 'domcontentloaded' });

            // El botón WhatsApp solo renderiza si proveedor.mostrar_whatsapp=true
            // + proveedor.telefono no null. Si la ficha no cumple, skip gracefully.
            const whatsappBtn = page.getByRole('link', { name: /whatsapp/i }).first();
            const otherWhatsapp = page.getByRole('button', { name: /whatsapp/i }).first();

            let btnVisible = false;
            try {
                await whatsappBtn.waitFor({ state: 'visible', timeout: 4_000 });
                btnVisible = true;
            } catch { /* try fallback below */ }
            if (!btnVisible) {
                try {
                    await otherWhatsapp.waitFor({ state: 'visible', timeout: 1_500 });
                    btnVisible = true;
                } catch { /* skip */ }
            }
            test.skip(!btnVisible, 'WhatsApp button no visible (proveedor sin mostrar_whatsapp/telefono) — skip T2');

            const postPromise = page.waitForRequest(
                (req) => req.method() === 'POST' && EVENTOS_URL_RE.test(req.url()),
                { timeout: 15_000 },
            );

            const target = btnVisible && (await whatsappBtn.isVisible().catch(() => false))
                ? whatsappBtn
                : otherWhatsapp;
            // noopener para evitar que el popup bloquee el await.
            await target.click({ modifiers: [] });

            const req = await postPromise;
            const body = req.postDataJSON?.() as { tipo?: string } | undefined;
            expect(body?.tipo, 'POST body.tipo').toBe('click_whatsapp');

            const resp = await req.response();
            expect(resp, 'response debe existir').not.toBeNull();
            expect(resp!.status(), 'status esperado 201 (RLS INSERT tutor OK)').toBe(201);
        });
    });
});
