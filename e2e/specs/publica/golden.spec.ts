// e2e/specs/publica/golden.spec.ts
// ---------------------------------------------------------------------------
// Sprint LANDING-PROVEEDORES Fase 1 MVP (2026-12-08). Smoke golden-path de
// la landing /publica — destino de ads de adquisición de proveedores.
//
// Alcance:
//   1. Página carga con SEO tags presentes (title, meta description, canonical).
//   2. CTA hero visible + click redirige a /register?rol=proveedor&src=publica.
//   3. CTA final visible (duplicate del hero).
//   4. Secciones clave ("Por qué publicar en Pawnecta", "Cómo funciona") presentes.
//   5. Mobile responsive (360x640): hero legible + CTA accesible.
//
// Convenciones:
//   - Anon (no auth).
//   - Zero manipulación BD.
//   - project `chromium` (anon default).
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';

test.describe('LANDING-PROVEEDORES /publica — golden', () => {
    test('[desktop] página carga con SEO + CTA hero redirige a /register', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/publica');
        await expect(page).toHaveTitle(/Publica tu servicio para mascotas gratis/i);

        const metaDesc = page.locator('meta[name="description"]');
        await expect(metaDesc).toHaveAttribute('content', /sin pagar publicidad ni comisión/i);
        const canonical = page.locator('link[rel="canonical"]');
        await expect(canonical).toHaveAttribute('href', 'https://www.pawnecta.com/publica');

        // Sprint publica-1 rewrite 2026-12-09: H1 ahora usa Hero.h1Pre
        // ("Consigue más clientes para tu servicio de mascotas.") en vez
        // del placeholder "Comparte lo que haces". Secciones unificadas:
        // beneficios individuales con sus H2 propios + "Cómo funciona"
        // sigue siendo heading estable.
        await expect(page.getByRole('heading', { level: 1 })).toContainText('Consigue más clientes');
        await expect(page.getByRole('heading', { name: 'Cómo funciona' })).toBeVisible();

        const ctaHero = page.getByTestId('publica-cta-hero');
        await expect(ctaHero).toBeVisible();
        await expect(ctaHero).toHaveAttribute('href', '/register?rol=proveedor&src=publica');

        // Sprint publica-1: CTA final renombrado a `publica-cta-cierre`
        // en la sección de cierre al final del landing.
        const ctaCierre = page.getByTestId('publica-cta-cierre');
        await expect(ctaCierre).toBeVisible();
        await expect(ctaCierre).toHaveAttribute('href', '/register?rol=proveedor&src=publica');

        // Click CTA hero → redirige a /register con query params.
        await ctaHero.click();
        await page.waitForURL(/\/register\?rol=proveedor&src=publica/);
    });

    test('[mobile] hero + CTA accesibles en 360x640', async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 640 });
        await page.goto('/publica');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const ctaHero = page.getByTestId('publica-cta-hero');
        await expect(ctaHero).toBeVisible();
    });

    // Sprint publica-1 rewrite (2026-12-09): el link secundario "Explora Pawnecta"
    // fue removido al reescribir el copy de venta (commit 8a059ef). El landing hoy
    // solo expone CTA hero + CTA final al wizard /register. Si el PO decide volver
    // a incluir un link secundario, reactivar este test.
    test.fixme('[desktop] secundary link a /explorar visible — removido por sprint publica-1 rewrite', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/publica');
        const exploraLink = page.getByRole('link', { name: /Explora Pawnecta/i });
        await expect(exploraLink).toBeVisible();
        await expect(exploraLink).toHaveAttribute('href', '/explorar');
    });
});
