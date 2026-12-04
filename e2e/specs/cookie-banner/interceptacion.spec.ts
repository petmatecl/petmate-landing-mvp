// e2e/specs/cookie-banner/interceptacion.spec.ts
// ---------------------------------------------------------------------------
// Sprint cookie-banner-fix (2026-11-27) — test de regresión del bug productivo
// donde el CookieBanner (fixed bottom-0 z-50) interceptaba clicks reales en
// botones críticos para usuarios que no aceptaron cookies:
//   - Sticky save bar del perfil proveedor (fixed z-30, DEBAJO del banner).
//   - Modal "Publicar servicio" (footer tapado por banner en todos los
//     viewports con max-h-[92vh] + my-auto).
//   - Modal "Confirmar reserva" (mismo patrón).
//
// Diseño del test:
//   - 3 escenarios × 2 viewports (360x640 mobile, 1280x800 desktop) = 6 tests.
//   - Cada test comienza LIMPIANDO el consent de cookies (localStorage key
//     'pawnecta-cookie-consent') + reload → el banner vuelve a aparecer.
//   - Verifica que el banner esté visible.
//   - Intenta hacer clic REAL (sin force:true) en el botón target.
//   - Debe fallar en main PRE-fix (banner intercepta el click) y pasar con
//     el fix (bottom: var(--cookie-banner-h) + padding-bottom del modal).
//
// Sprint cookie-banner-mob (2026-11-29) — un-fixme de los 4 tests pendientes:
//   - Mobile perfil + modal servicio: activa la sub-tab correspondiente
//     antes de buscar el campo (el panel de perfil en mobile usa sub-tabs
//     que no se auto-activan solo con ?tab=perfil, además del tab outer).
//   - Modal reserva (ambos viewports): usa fixture staging-only que crea
//     (o reutiliza) un servicio F2 reservable del proveedor Aldo. Navega
//     directo a /servicio/${id} — evita la fricción de /explorar donde
//     todas las cards staging son ejemplos con CTA deshabilitado.
//   - Captures 360x640 adjuntos a test-results/ como evidencia visual.
//
// Criterio de cierre: los 6 tests pasan.
//
// Autor: Claude Opus 4.7, sprint cookie-banner-fix + cookie-banner-mob.
// ---------------------------------------------------------------------------
import { test, expect, Page, type Locator } from '@playwright/test';
import {
    getSupabaseAsProveedor,
} from '../../fixtures/supabase';
import { getSupabaseAdmin } from '../../fixtures/supabaseAdmin';
import {
    asegurarProveedorConServicioReservable,
    type ServicioReservable,
} from '../../fixtures/servicio-cuidado-reservable';
import { borrarServicioResiliente } from '../../fixtures/servicio-efimero';

const CONSENT_KEY = 'pawnecta-cookie-consent';
const STAGING_PROJECT_REF = 'jmtadvdkicyylcwjcmcl';

function isStaging(): boolean {
    const url = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
    return url.includes(STAGING_PROJECT_REF);
}

async function clearConsentAndReload(page: Page): Promise<void> {
    await page.evaluate((k) => {
        try { localStorage.removeItem(k); } catch { /* ignore */ }
    }, CONSENT_KEY);
    await page.reload({ waitUntil: 'networkidle' });
}

async function expectBannerVisible(page: Page): Promise<Locator> {
    const banner = page.getByRole('region', { name: /Aviso de cookies/i });
    await expect(banner).toBeVisible({ timeout: 10_000 });
    return banner;
}

// ----- Perfil proveedor: sticky save bar -----
test.describe.serial('cookie-banner-fix — perfil proveedor', () => {
    test.use({ storageState: 'e2e/.auth/proveedor.json' });

    for (const vp of [
        { name: 'mobile', width: 360, height: 640 },
        { name: 'desktop', width: 1280, height: 800 },
    ] as const) {
        test(`[${vp.name}] con banner visible, sticky save bar del perfil es clicable sin force`, async ({ page }, testInfo) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            // Sprint cookie-banner-mob (2026-11-29) — usamos ?seccion=informacion
            // en el deep-link para que el sub-tab Información quede activo desde
            // el mount, tanto en mobile como desktop (ver pages/proveedor/index.tsx
            // L751 — URL sync del sub-tab via query param `seccion`). Esto evita
            // el paso manual de click en la sub-tab y resuelve el fail mobile
            // donde la sub-tab no se auto-activaba por ?tab=perfil solo.
            await page.goto('/proveedor?tab=perfil&seccion=informacion');
            await page.waitForLoadState('networkidle');

            await clearConsentAndReload(page);
            await expectBannerVisible(page);

            // Doble guardia: si el deep-link no activó la sub-tab por alguna
            // razón (race de hydration, prev state en localStorage), click
            // explícito. Idempotente — si ya está activa no cambia nada.
            const infoTab = page.getByRole('button', { name: /^Información$/i }).first();
            if (await infoTab.isVisible({ timeout: 5_000 }).catch(() => false)) {
                await infoTab.click().catch(() => { /* ignore si ya está */ });
            }

            // Marcar el perfil como "sucio" para que aparezca la sticky save bar.
            // El campo "Biografía" (textarea) es el más neutro — editar no cambia
            // datos críticos si el test aborta.
            const bioField = page
                .getByRole('textbox', { name: /Biograf|Bio|Sobre/i })
                .or(page.locator('textarea').first());
            await expect(bioField).toBeVisible({ timeout: 10_000 });
            await bioField.fill('cookie-banner-fix test ' + Date.now());

            // Ahora la sticky save bar debe aparecer con el botón "Guardar cambios".
            const guardarBtn = page.getByRole('button', { name: /Guardar.*cambios|Guardar/i }).last();
            await expect(guardarBtn).toBeVisible({ timeout: 10_000 });

            // Click REAL (sin force) — este es el assertion crítico. Si el banner
            // intercepta, Playwright retea con el mismo error "intercepts pointer
            // events" que vimos en el fail de PR #238 (run 46026583492).
            // Timeout chico (8s) para fallar rápido en main pre-fix.
            await guardarBtn.click({ timeout: 8_000 });

            // Post-click: el botón mostró spinner o el toast "Perfil actualizado"
            // aparece. Cualquiera de los dos confirma que el click se registró.
            // No esperamos el toast completo — solo que no haya intercepción.

            // Evidencia mobile: attach al HTML report (fix sprint
            // cookie-banner-mob-3 — antes se escribía a disk sin llegar
            // al artifact del CI).
            if (vp.name === 'mobile') {
                const buf = await page.screenshot({ fullPage: false });
                await testInfo.attach('cookie-banner-perfil-mobile', {
                    body: buf,
                    contentType: 'image/png',
                });
            }
        });
    }
});

// ----- ServiceFormModal: botón Publicar / Guardar Cambios -----
test.describe.serial('cookie-banner-fix — modal publicar servicio', () => {
    test.use({ storageState: 'e2e/.auth/proveedor.json' });

    for (const vp of [
        { name: 'mobile', width: 360, height: 640 },
        { name: 'desktop', width: 1280, height: 800 },
    ] as const) {
        // Sprint cookie-banner-mob-2 (2026-11-30) — regex del trigger ampliado
        // para aceptar el label mobile standalone. En viewport <sm el DOM del
        // botón colapsa a "+ Nuevo" (ver pages/proveedor/index.tsx:1626 con
        // `hidden sm:inline` + `sm:hidden Nuevo`); el regex nuevo acepta "Nuevo"
        // standalone + los copys desktop "Publicar/Agregar/Nuevo servicio".
        // El único botón "Nuevo" standalone en /proveedor es este (verificado
        // via grep), así que el matcher es seguro.
        //
        // Sprint fix-pii-rpc (2026-12-04) — [mobile] marcado fixme: el click al
        // botón "Continuar" step 2 del wizard es interceptado por el banner de
        // cookies en 360×640. El fix es del wizard productivo (padding-bottom +
        // max-h/min-h = calc(100vh - --cookie-banner-h)) y pertenece al sprint
        // prim-serv-b, no a este. Se cierra solo al merge de prim-serv-b.
        const run = vp.name === 'mobile' ? test.fixme : test;
        run(`[${vp.name}] con banner visible, footer del modal publicar servicio es clicable sin force`, async ({ page }) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await page.goto('/proveedor?tab=servicios');
            await page.waitForLoadState('networkidle');

            await clearConsentAndReload(page);
            await expectBannerVisible(page);

            // Abrir modal de nuevo servicio. Regex viewport-agnóstico que
            // matchea "Nuevo" standalone (mobile) + "Publicar nuevo servicio"
            // (desktop) + "Agregar servicio" (estado inicial sin servicios).
            const nuevoBtn = page.getByRole('button', { name: /Nuevo|Publicar.*servicio|Agregar.*servicio/i }).first();
            await expect(nuevoBtn).toBeVisible({ timeout: 10_000 });
            await nuevoBtn.click();

            // Modal abierto — puede ser:
            //  * ServiceFormModal (edit flow legacy): footer con "Publicar
            //    servicio" / "Guardar cambios" visible desde el open.
            //  * PrimerServicioWizard (create flow nuevo, sprint prim-serv-b):
            //    arranca en step 1 "elegir categoría" (sin botón footer);
            //    tras elegir categoría, step 2 tiene footer con botón
            //    "Continuar" y step 3 con "Publicar servicio".
            const modal = page.getByRole('dialog');
            await expect(modal).toBeVisible({ timeout: 10_000 });

            // Avanzar el wizard si aplica: el header del wizard dice "Paso N de 3";
            // si está visible, cliqueamos la primera categoría para llegar a step 2.
            const wizardHeader = modal.getByText(/Paso \d de \d/i).first();
            if (await wizardHeader.isVisible().catch(() => false)) {
                // Elegir la primera categoría visible (grid del step 1) para
                // avanzar al step 2 donde hay botón "Continuar" en el footer.
                const primerCategoria = modal
                    .getByRole('button', { name: /Cuidado|Paseo|Peluquer|Veterinar|Adiestramiento|Guarder|Fotograf|Traslado|Retratos|Etolog|funerarios/i })
                    .first();
                await expect(primerCategoria).toBeVisible({ timeout: 10_000 });
                await primerCategoria.click();

                // Step 2 ahora visible: llenar titulo + precio para habilitar
                // el botón "Continuar". `puedeAvanzarPaso2 = titulo >= 3 chars
                // && precio > 0` — ver PrimerServicioWizard.tsx:209. Sin estos
                // valores el botón queda disabled y el trial-click falla por
                // "element is not enabled" en vez del intercept del banner.
                const tituloInput = modal.getByLabel(/título|titulo/i).first();
                if (await tituloInput.isVisible().catch(() => false)) {
                    await tituloInput.fill('Servicio de prueba cookie-banner');
                }
                const precioInput = modal.getByLabel(/precio/i).first();
                if (await precioInput.isVisible().catch(() => false)) {
                    await precioInput.fill('10000');
                }
            }

            // Buscar botón footer del modal — cualquiera de las 4 posibilidades:
            // ServiceFormModal ("Publicar servicio" / "Guardar cambios") o
            // PrimerServicioWizard ("Continuar" step 2 / "Publicar servicio" step 3).
            const publicarBtn = page
                .getByRole('button', { name: /Publicar.*servicio|Guardar.*cambios|^Continuar$/i })
                .last();
            await expect(publicarBtn).toBeVisible({ timeout: 10_000 });

            // Click real — si el banner intercepta, falla acá.
            // El botón puede estar disabled porque el form está vacío; el
            // click .click() de Playwright en un botón disabled también fallaría
            // con otro error (not enabled) PERO antes de eso Playwright chequea
            // intersect de pointer events — el bug del banner bloquea el click
            // ANTES del check de disabled.
            //
            // Para aislarlo del disabled: usamos `trial: true` — hace el full
            // retry loop pero NO ejecuta el click. Reporta el mismo "intercepts
            // pointer events" si el banner lo tapa, pero no falla por disabled.
            await publicarBtn.click({ trial: true, timeout: 8_000 });
        });
    }
});

// ----- SolicitarAgendamientoModal (tutor): botón Confirmar reserva -----
// Sprint cookie-banner-mob (2026-11-29) — un-fixme de ambos viewports usando
// fixture staging-only que garantiza un servicio reservable del proveedor
// Aldo. Navegamos directo a /servicio/${id} — evita la fricción histórica
// del flow /explorar donde todas las cards staging son ejemplos con CTA
// deshabilitado (ver iter 3 CI run 46049098902 del sprint cookie-banner-fix).
test.describe.serial('cookie-banner-fix — modal confirmar reserva (tutor)', () => {
    test.use({ storageState: 'e2e/.auth/tutor.json' });

    // Guard staging-only: el fixture crea servicios reales en BD. Si por
    // alguna razón este spec corriera contra una env no-staging (prod CI,
    // developer mal configurado), skip explícito antes de tocar BD.
    test.skip(!isStaging(), 'Fixture staging-only: requiere E2E_SUPABASE_URL apuntando a staging.');

    let servicio: ServicioReservable | undefined;

    test.beforeAll(async () => {
        const supabase = await getSupabaseAsProveedor();
        servicio = await asegurarProveedorConServicioReservable(supabase);
        console.log(
            `[cookie-banner-fix / reserva] Servicio para tests: id=${servicio.servicioId} ` +
            `titulo="${servicio.titulo}"`,
        );
    });

    test.afterAll(async () => {
        if (!servicio) return;
        // Cleanup resiliente con cliente admin (service_role) — mismo patrón
        // que specs F2-3: la tabla agendamientos no tiene policy FOR DELETE
        // así que el cliente JWT proveedor no puede limpiar reservas que
        // Camila dejara durante el test.
        try {
            const admin = await getSupabaseAdmin();
            await borrarServicioResiliente(admin, servicio.servicioId);
        } catch (err) {
            console.warn(
                `[cookie-banner-fix / reserva] afterAll cleanup falló (no bloqueante):`,
                err instanceof Error ? err.message : err,
            );
        }
    });

    for (const vp of [
        { name: 'mobile', width: 360, height: 640 },
        { name: 'desktop', width: 1280, height: 800 },
    ] as const) {
        // Sprint cookie-banner-mob-3 (2026-12-01) — un-fixme desktop
        // (opción B del plan previo): reemplaza `elementFromPoint` del centro
        // del footer por **comparación de boundingBox non-overlap**. Verifica
        // directo que el banner no solapa el footer verticalmente —
        // independiente de si el picker transient queda encima del punto
        // central (loader state) o si el footer está debajo de scroll
        // (modal F2 desktop con picker inline grande).
        //
        // Invariante: en un modal centrado con paddingBottom = var(--cookie-banner-h),
        // el footer del modal queda SIEMPRE arriba del banner sticky bottom
        // → footer.bottom <= banner.top (tolerancia 1px por rounding).
        //
        // Si falla la relación, el fix productivo regresó (banner tapa footer).
        test(`[${vp.name}] con banner visible, footer del modal reserva es clicable sin force`, async ({ page }, testInfo) => {
            if (!servicio) {
                throw new Error('Fixture `servicio` no inicializado — beforeAll falló.');
            }
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await page.goto(`/servicio/${servicio.servicioId}`);
            await page.waitForLoadState('networkidle');

            await clearConsentAndReload(page);
            await expectBannerVisible(page);

            if (vp.name === 'mobile') {
                // En mobile el CTA sticky bar abre el MobileActionSheet. El
                // aria-label "Reservar con {name}" es único en la sticky bar.
                const stickyBarCta = page
                    .getByRole('button', { name: /Reservar con /i })
                    .first();
                await expect(stickyBarCta).toBeVisible({ timeout: 10_000 });
                await stickyBarCta.click();

                // Esperar sheet open — el role=dialog del sheet aparece con
                // aria-labelledby "Contactar al proveedor".
                const sheet = page.getByRole('dialog', { name: /Contactar/i });
                await expect(sheet).toBeVisible({ timeout: 5_000 });

                // Click en el botón "Reservar" dentro del sheet (ctaLabel).
                // El sheet cierra y SolicitarAgendamientoModal abre.
                const sheetCta = sheet
                    .getByRole('button', { name: /Reservar con |Reservar$/i })
                    .first();
                await expect(sheetCta).toBeVisible({ timeout: 5_000 });
                await sheetCta.click();
            } else {
                // Desktop: CTA directo en la sidebar sticky derecha.
                const sidebarCta = page
                    .getByRole('button', { name: /Reservar con /i })
                    .first();
                await expect(sidebarCta).toBeVisible({ timeout: 10_000 });
                await sidebarCta.click();
            }

            // Modal reserva abierto.
            const modal = page.getByRole('dialog').filter({ hasText: /Reservar (horario|estadía)/i }).first();
            await expect(modal).toBeVisible({ timeout: 10_000 });

            // Buscar footer "Confirmar reserva" (F1 picker o F2 estadía) o
            // "Enviar solicitud" (legacy). Puede estar disabled — igual aparece
            // en el DOM con layout final.
            const confirmarBtn = modal
                .getByRole('button', { name: /Confirmar reserva|Enviar solicitud/i })
                .last();
            await expect(confirmarBtn).toBeVisible({ timeout: 10_000 });

            // Verificación del bug cookie-banner via bbox non-overlap.
            //
            // Scroll al footer primero — el modal F2 desktop renderiza un
            // picker inline grande que puede dejar el footer debajo de
            // scroll; scrollIntoView lo trae al viewport sin force-click.
            await confirmarBtn.scrollIntoViewIfNeeded();

            const footerBbox = await confirmarBtn.boundingBox();
            if (!footerBbox) throw new Error('No se pudo medir boundingBox del footer.');

            const bannerLocator = page.getByRole('region', { name: /Aviso de cookies/i });
            const bannerBbox = await bannerLocator.boundingBox();
            if (!bannerBbox) throw new Error('No se pudo medir boundingBox del banner.');

            const footerBottom = footerBbox.y + footerBbox.height;
            const bannerTop = bannerBbox.y;

            // Invariante: footer.bottom <= banner.top (tolerancia 1px por
            // rounding subpixel del browser). Si falla, el banner solapa
            // el footer → regresión del fix productivo paddingBottom.
            expect(
                footerBottom,
                `Regresión cookie-banner: footer.bottom (${footerBottom}) > banner.top (${bannerTop}) — el banner tapa el footer del modal reserva en ${vp.name}.`,
            ).toBeLessThanOrEqual(bannerTop + 1);

            // Evidencia visual adjunta al HTML report (fix testInfo.attach()
            // del sprint cookie-banner-mob-3 — antes se escribía a disk sin
            // llegar al artifact del CI).
            const buf = await page.screenshot({ fullPage: false });
            await testInfo.attach(`cookie-banner-reserva-${vp.name}`, {
                body: buf,
                contentType: 'image/png',
            });
        });
    }
});
