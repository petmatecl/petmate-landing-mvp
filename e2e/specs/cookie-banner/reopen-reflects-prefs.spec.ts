// e2e/specs/cookie-banner/reopen-reflects-prefs.spec.ts
// ---------------------------------------------------------------------------
// Sprint cookie-prefs-reopen-fix (2026-12-05) — regresión del bug prod
// encontrado + reproducido por el PO:
//   "En 'Preferencias de cookies' (footer → Configurar cookies), al
//    reabrir el modal los interruptores de Analíticas y Marketing
//    aparecen apagados aunque la preferencia guardada sea true."
//
// Evidencia del PO: localStorage pawnecta-cookie-consent = {analytics:true,
// marketing:true}, script de Meta cargado + fbq definido, PERO el modal
// muestra ambos interruptores en off.
//
// Riesgo cubierto: un user que reabre el modal + presiona "Guardar
// preferencias" sin tocar nada retira su consentimiento sin querer
// (además dispara el revoke + location.reload de ConsentScripts al
// pasar marketing true → false).
//
// Casos del test (3):
//   1. Aceptar marketing → guardar → reabrir modal → interruptores
//      reflejan ambos ON.
//   2. Cancelar (volver al banner) NO cambia la preferencia guardada.
//   3. Guardar sin cambios NO altera la preferencia guardada.
//
// Patrón: anónimo + bypass Vercel protection (ver meta-pixel spec para el
// racional del withBypass helper).
// ---------------------------------------------------------------------------

import { test, expect, type Page } from '@playwright/test';

const CONSENT_KEY = 'pawnecta-cookie-consent';

function withBypass(path: string): string {
    const bypass = process.env.PLAYWRIGHT_BYPASS;
    if (!bypass) return path;
    const url = new URL(path, 'http://localhost');
    url.searchParams.set('x-vercel-protection-bypass', bypass);
    url.searchParams.set('x-vercel-set-bypass-cookie', 'samesitenone');
    return url.pathname + url.search;
}

async function gotoWithBypass(page: Page, path: string): Promise<void> {
    await page.goto(withBypass(path), { waitUntil: 'domcontentloaded' });
}

async function openPreferencesModal(page: Page): Promise<void> {
    // Dispara el event global que el CookieBanner escucha (mismo mecanismo
    // que usa el footer "Configurar cookies"). Evita depender del layout
    // del footer para el test — directo al contrato del componente.
    await page.evaluate(() => {
        window.dispatchEvent(new CustomEvent('open-cookie-settings'));
    });
}

async function readSavedPrefs(page: Page): Promise<{ analytics: boolean; marketing: boolean } | null> {
    return await page.evaluate((key) => {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return { analytics: !!parsed.analytics, marketing: !!parsed.marketing };
        } catch {
            return null;
        }
    }, CONSENT_KEY);
}

test.describe('cookie-prefs-reopen fix: interruptores reflejan la preferencia guardada', () => {

    test.beforeEach(async ({ context, page }) => {
        // Limpia consent + storage para arrancar desde cero y setear prefs
        // guardadas antes de cada test via addInitScript.
        await context.clearCookies();
        await page.addInitScript(() => {
            try { localStorage.clear(); } catch { /* noop */ }
        });
    });

    test('1) aceptar marketing + analytics → reabrir modal → interruptores ON', async ({ page }) => {
        // Pre-seed consent guardado con ambos TRUE (simula user que ya aceptó).
        await page.addInitScript(() => {
            try {
                localStorage.setItem('pawnecta-cookie-consent', JSON.stringify({
                    analytics: true,
                    marketing: true,
                    timestamp: new Date().toISOString(),
                    version: 1,
                }));
            } catch { /* noop */ }
        });

        await gotoWithBypass(page, '/');
        await page.waitForSelector('body', { state: 'attached', timeout: 10_000 });

        // Dispara el abrir del modal como lo hace el footer "Configurar cookies".
        await openPreferencesModal(page);

        // Modal visible → verifica switches ON.
        const analyticsSwitch = page.getByRole('switch', { name: 'Analíticas' });
        const marketingSwitch = page.getByRole('switch', { name: 'Marketing' });
        await expect(analyticsSwitch).toBeVisible({ timeout: 5_000 });
        await expect(marketingSwitch).toBeVisible();

        await expect(analyticsSwitch).toHaveAttribute('aria-checked', 'true');
        await expect(marketingSwitch).toHaveAttribute('aria-checked', 'true');
    });

    test('2) cancelar (volver al banner) NO altera la preferencia guardada', async ({ page }) => {
        // Pre-seed: ambos TRUE.
        await page.addInitScript(() => {
            try {
                localStorage.setItem('pawnecta-cookie-consent', JSON.stringify({
                    analytics: true,
                    marketing: true,
                    timestamp: new Date().toISOString(),
                    version: 1,
                }));
            } catch { /* noop */ }
        });

        await gotoWithBypass(page, '/');
        await page.waitForSelector('body', { state: 'attached', timeout: 10_000 });

        await openPreferencesModal(page);
        const marketingSwitch = page.getByRole('switch', { name: 'Marketing' });
        await expect(marketingSwitch).toBeVisible({ timeout: 5_000 });

        // Toggle marketing off (simula que el user toca el switch — luego
        // cancela).
        await marketingSwitch.click();
        await expect(marketingSwitch).toHaveAttribute('aria-checked', 'false');

        // Click "Cancelar" (vuelve al banner sin guardar).
        await page.getByRole('button', { name: 'Cancelar' }).click();

        // Verifica que localStorage NO fue modificado.
        const saved = await readSavedPrefs(page);
        expect(saved).not.toBeNull();
        expect(saved!.analytics).toBe(true);
        expect(saved!.marketing).toBe(true);
    });

    test('3) reabrir + guardar sin cambios NO altera la preferencia guardada', async ({ page }) => {
        // Pre-seed: ambos TRUE.
        const seedTs = '2026-12-05T10:00:00.000Z';
        await page.addInitScript((ts) => {
            try {
                localStorage.setItem('pawnecta-cookie-consent', JSON.stringify({
                    analytics: true,
                    marketing: true,
                    timestamp: ts,
                    version: 1,
                }));
            } catch { /* noop */ }
        }, seedTs);

        await gotoWithBypass(page, '/');
        await page.waitForSelector('body', { state: 'attached', timeout: 10_000 });

        await openPreferencesModal(page);
        const marketingSwitch = page.getByRole('switch', { name: 'Marketing' });
        await expect(marketingSwitch).toBeVisible({ timeout: 5_000 });

        // Confirma que ambos ARRANCAN en true (ese es el fix).
        await expect(marketingSwitch).toHaveAttribute('aria-checked', 'true');
        await expect(page.getByRole('switch', { name: 'Analíticas' })).toHaveAttribute('aria-checked', 'true');

        // Click "Guardar preferencias" sin tocar nada.
        await page.getByRole('button', { name: 'Guardar preferencias' }).click();

        // Verifica que las preferencias siguen ambas en true (el guardar
        // sin cambios NO retira el consentimiento, que era el riesgo del
        // bug pre-fix). Nota: timestamp SÍ se actualiza al llamar accept(),
        // pero las flags analytics/marketing deben mantenerse.
        const saved = await readSavedPrefs(page);
        expect(saved).not.toBeNull();
        expect(saved!.analytics).toBe(true);
        expect(saved!.marketing).toBe(true);
    });
});
