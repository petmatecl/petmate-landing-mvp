// e2e/specs/origen-registros/captura-utm.spec.ts
// ---------------------------------------------------------------------------
// Sprint ORIGEN-DE-REGISTROS (2026-12-08) — captura first-touch de UTM + src
// en sessionStorage al primer pageview de la sesión.
//
// Cobertura:
//   - Navegación con query params → sessionStorage tiene la atribución.
//   - Navegación interna preserva atribución (first-touch intacto).
//   - Segunda navegación con otros params NO sobrescribe (first-touch).
//   - Sin query params → sessionStorage queda limpio (no se escribe basura).
//   - Parámetros con chars inválidos (chars de control, scripts) son
//     rechazados por sanitize() (regex /^[\w\-.]+$/ client-side).
//
// Alcance: solo client-side. La persistencia a BD (UPDATE post-signup) la
// cubre el smoke P6.3 vía MCP staging-rw (ver docs del sprint).
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';

const STORAGE_KEY = 'pawnecta-campaign-attribution';

test.describe.serial('ORIGEN-DE-REGISTROS · captura first-touch UTM/src', () => {
    test('T1 captura UTM + src al primer pageview', async ({ page }) => {
        await page.goto('/?utm_source=meta&utm_medium=cpc&utm_campaign=lanzamiento_dic26&utm_content=ad_v1&src=invitacion_dm_test');
        // Dar tiempo al useEffect del _app.tsx.
        await page.waitForLoadState('networkidle');

        const stored = await page.evaluate((key) => {
            const raw = window.sessionStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        }, STORAGE_KEY);

        expect(stored).not.toBeNull();
        expect(stored.utm_source).toBe('meta');
        expect(stored.utm_medium).toBe('cpc');
        expect(stored.utm_campaign).toBe('lanzamiento_dic26');
        expect(stored.utm_content).toBe('ad_v1');
        expect(stored.src_interno).toBe('invitacion_dm_test');
        expect(typeof stored.first_seen).toBe('number');
    });

    test('T2 navegación interna preserva atribución (first-touch intacto)', async ({ page }) => {
        // Entry con atribución.
        await page.goto('/?utm_source=google&utm_campaign=orig_navegacion&src=home_hero');
        await page.waitForLoadState('networkidle');

        // Navegación interna sin params nuevos.
        await page.goto('/explorar');
        await page.waitForLoadState('networkidle');

        const stored = await page.evaluate((key) => {
            const raw = window.sessionStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        }, STORAGE_KEY);

        expect(stored).not.toBeNull();
        expect(stored.utm_source).toBe('google');
        expect(stored.utm_campaign).toBe('orig_navegacion');
        expect(stored.src_interno).toBe('home_hero');
    });

    test('T3 segunda entrada con otros params NO sobrescribe (first-touch)', async ({ page }) => {
        await page.goto('/?utm_source=meta&utm_campaign=primera_campania');
        await page.waitForLoadState('networkidle');

        // Entrada nueva con otro src — NO debe sobrescribir.
        await page.goto('/?utm_source=google&utm_campaign=segunda_campania&src=home_hero');
        await page.waitForLoadState('networkidle');

        const stored = await page.evaluate((key) => {
            const raw = window.sessionStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        }, STORAGE_KEY);

        expect(stored).not.toBeNull();
        // Primera atribución se preserva.
        expect(stored.utm_source).toBe('meta');
        expect(stored.utm_campaign).toBe('primera_campania');
    });

    test('T4 sin query params → sessionStorage limpio', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        const stored = await page.evaluate((key) => {
            return window.sessionStorage.getItem(key);
        }, STORAGE_KEY);

        // Esperado: null (nada escrito porque no había params UTM/src).
        expect(stored).toBeNull();
    });

    test('T5 params con chars inválidos son rechazados por sanitize', async ({ page }) => {
        // Chars de control (\x00) + espacios + special chars rechazados por
        // la regex /^[\w\-.]+$/. Resultado esperado: null (ningún param válido).
        await page.goto('/?utm_source=meta%20spam&utm_campaign=%3Cscript%3E');
        await page.waitForLoadState('networkidle');

        const stored = await page.evaluate((key) => {
            return window.sessionStorage.getItem(key);
        }, STORAGE_KEY);

        expect(stored).toBeNull();
    });
});
