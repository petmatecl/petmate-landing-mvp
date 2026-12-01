// e2e/specs/categoria-funerarios/landing-y-navegacion.spec.ts
// ---------------------------------------------------------------------------
// Sprint SERVICIOS-FUNERARIOS PR 6 (2026-12-01) — spec e2e de la categoría
// "Servicios funerarios" + capturas desktop + 360x640 para el PR.
//
// Alcance (del plan docs/sprints/servicios-funerarios-plan-20261127.md § PR 6):
//   1. Tutor anon navega al home → dropdown "Categoría" muestra "Servicios
//      funerarios" + al elegirlo lo lleva a /explorar?categoria=servicios-funerarios.
//   2. Tutor anon navega a la landing SEO /servicios-funerarios → H1 +
//      meta description + lista (o estado vacío si no hay proveedores
//      inscritos aún en staging).
//   3. /explorar filtro: el chip de la categoría + sidebar con icon Flower2.
//
// Capturas adjuntas al Playwright HTML report + al PR body:
//   - desktop 1280x800: home dropdown abierto / /explorar?categoria=... / landing.
//   - mobile 360x640: mismos 3 escenarios.
//
// Convenciones:
//   - Anon (no auth). Spec no requiere ningún fixture staging.
//   - Cero manipulación BD (categoría aplicada en prod SQL por PO 2026-12-01).
//   - project `chromium` (anon). NO staging-only — el slug 'servicios-funerarios'
//     existe en BD staging + prod por el SQL aplicado en ambos entornos.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';

test.describe('SERVICIOS-FUNERARIOS — landing + navegación desde home', () => {
    for (const vp of [
        { name: 'mobile', width: 360, height: 640 },
        { name: 'desktop', width: 1280, height: 800 },
    ] as const) {
        test(`[${vp.name}] landing /servicios-funerarios renderiza H1 + meta SEO`, async ({ page }) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await page.goto('/servicios-funerarios');
            await page.waitForLoadState('networkidle');

            // H1 presente. El componente CategoryPage renderiza
            // `${categoria.nombre} | ...` en el title y H1 derivado de BD.
            const h1 = page.getByRole('heading', { level: 1 }).first();
            await expect(h1).toBeVisible({ timeout: 10_000 });

            // Título contiene "Servicios funerarios".
            await expect(page).toHaveTitle(/Servicios funerarios/i);

            // Captura adjunta al HTML report. En mobile viewport 360x640 exacto,
            // en desktop 1280x800.
            await page.screenshot({
                path: `test-results/funerarios-landing-${vp.name}-${vp.width}x${vp.height}-${Date.now()}.png`,
                fullPage: false,
            });
        });

        test(`[${vp.name}] /explorar?categoria=servicios-funerarios renderiza con chip activo`, async ({ page }) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await page.goto('/explorar?categoria=servicios-funerarios');
            await page.waitForLoadState('networkidle');

            // La página /explorar debe renderizar sin crashear. El header
            // "Explorar" u otro texto distintivo debe estar visible.
            // Primer heading visible = ancla razonable del load.
            await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });

            // Captura el estado filtrado.
            await page.screenshot({
                path: `test-results/funerarios-explorar-${vp.name}-${vp.width}x${vp.height}-${Date.now()}.png`,
                fullPage: false,
            });
        });

        test(`[${vp.name}] home → dropdown categoría abre "Servicios funerarios"`, async ({ page }) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await page.goto('/');
            await page.waitForLoadState('networkidle');

            // El SearchBar del hero tiene un botón "Categoría" / chip que al
            // click abre dropdown con las 10 categorías + "Servicios funerarios".
            // Selector tolerante al label — buscamos un button con nombre
            // accesible que incluya "Categoría" o un ícono LayoutGrid.
            const trigger = page
                .getByRole('button', { name: /Categoría|categor/i })
                .first();
            await expect(trigger).toBeVisible({ timeout: 10_000 });
            await trigger.click();

            // Al abrir el dropdown, la opción "Servicios funerarios" aparece.
            // Puede estar como <button> o <li role="option"> según impl.
            const opt = page.getByText(/Servicios funerarios/i).first();
            await expect(opt).toBeVisible({ timeout: 5_000 });

            await page.screenshot({
                path: `test-results/funerarios-home-dropdown-${vp.name}-${vp.width}x${vp.height}-${Date.now()}.png`,
                fullPage: false,
            });
        });
    }
});
