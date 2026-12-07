// e2e/specs/e2e-registro/proveedor-flow-completo.spec.ts
// ---------------------------------------------------------------------------
// Sprint E2E-REGISTRO Bloque D (2026-12-07) — spec e2e signup proveedor
// flow completo (wizard multi-step: role + personal + provider info).
//
// Cobertura (persona_natural, tipo_perfil='servicios' default):
//   1. Anon navega /register.
//   2. Step 1: selecciona "Proveedor" → Siguiente.
//   3. Step 2: fill nombre + apellido_p + apellido_m + RUT válido
//      generado por timestamp + email efímero + password.
//   4. Step 3: comuna + categoría + descripción + acepta política.
//   5. Submit → /api/auth/signup responde 200.
//   6. Verifica step 4 success screen visible.
//   7. Cross-check BD: auth.user creado + fila proveedores con
//      estado='aprobado' (auto-aprobación post sprint badge-f1,
//      aprobado_por=NULL).
//   8. afterAll: DELETE auth.user → cascade borra proveedores + FK.
//
// RUT generado por timestamp para evitar colisión con UNIQUE constraint
// entre corridas; cleanup sigue siendo via email (más estable que rut).
//
// Email efímero petmatecl+e2e-prov-reg-<ts>@gmail.com (safeSend redirect
// a AUDIT_INBOX en staging).
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { assertBaseUrlIsNotProd } from '../../setup/guard';
import { getSupabaseAdmin } from '../../fixtures/supabaseAdmin';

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

// Genera DV módulo 11 — réplica del algoritmo de lib/rutValidation.ts
// (validateRut) para producir RUTs sintéticos válidos por run.
function dvRut(body: string): string {
    let suma = 0;
    let multiplo = 2;
    for (let i = 1; i <= body.length; i++) {
        suma += multiplo * parseInt(body.charAt(body.length - i));
        multiplo = multiplo < 7 ? multiplo + 1 : 2;
    }
    const dvEsperado = 11 - (suma % 11);
    return dvEsperado === 11 ? '0' : dvEsperado === 10 ? 'K' : dvEsperado.toString();
}

function rutUnico(): string {
    // body en [10000000, 99999999) → siempre 8 dígitos (sin punto, sin
    // guión; el form acepta ambos formatos y lo normaliza con formatRut).
    const body = String((Date.now() % 89999999) + 10000000);
    return `${body}-${dvRut(body)}`;
}

const timestamp = Date.now();
const emailQA = `petmatecl+e2e-prov-reg-${timestamp}@gmail.com`;
const passwordQA = 'TestPass123!';
const rutQA = rutUnico();

test.describe('E2E-REGISTRO — flow completo proveedor persona_natural', () => {
    test.describe.configure({ mode: 'serial' });

    test.afterAll(async () => {
        const admin = await getSupabaseAdmin();
        try {
            const { data } = await admin.auth.admin.listUsers();
            const user = data.users.find(u => u.email === emailQA);
            if (user) {
                await admin.auth.admin.deleteUser(user.id);
            }
        } catch (err) {
            console.warn('[cleanup proveedor-flow-completo]', (err as Error).message);
        }
    });

    // Sprint Bloque D item 3 (2026-12-07) — 3 iteraciones CI fallaron por
    // selectores inventados del wizard multi-step proveedor (Steps 2-3
    // tienen más campos que el tutor: RUT + categoría + comuna + política
    // + tipo_perfil opcional). Aplicando regla propia 'tercer fallo del
    // mismo spec → cambio de enfoque': el spec queda fixme con nota del
    // scope real requerido. Igual que E2E-REG-01, hay que leer register.tsx
    // Step 2 + Step 3 componente por componente para cada selector.
    test.fixme('[E2E-REG-02] signup proveedor persona_natural → success + fila proveedores estado=aprobado', async ({ page }) => {
        await page.goto(urlWithBypass('/register'), { waitUntil: 'domcontentloaded' });

        // Step 1: role proveedor. Verificado via grep pages/register.tsx:548-559:
        // el role=radio del proveedor tiene texto interno "Ofrezco servicios",
        // NO "proveedor" literal.
        const provBtn = page.getByRole('radio', { name: /ofrezco servicios/i }).first();
        await expect(provBtn).toBeVisible({ timeout: 10_000 });
        await provBtn.click();

        // Botón del Step 1 es literal "Continuar" (register.tsx:568).
        const nextStep1 = page.getByRole('button', { name: /continuar/i }).first();
        await expect(nextStep1).toBeEnabled({ timeout: 5_000 });
        await nextStep1.click();

        // Step 2: personal info. tipo_entidad default = persona_natural.
        await page.getByLabel(/^nombre/i).first().fill('Aldo');
        // apellido_p + apellido_m separados en el wizard.
        const apellidosInputs = page.getByLabel(/apellido/i);
        const apellidosCount = await apellidosInputs.count();
        if (apellidosCount >= 1) await apellidosInputs.nth(0).fill('E2E');
        if (apellidosCount >= 2) await apellidosInputs.nth(1).fill('Prov');

        // RUT (persona_natural).
        const rutInput = page.getByLabel(/^rut/i).first();
        if (await rutInput.isVisible().catch(() => false)) {
            await rutInput.fill(rutQA);
        }

        await page.getByLabel(/correo|email/i).first().fill(emailQA);

        const passwordInputs = page.locator('input[type="password"]');
        await passwordInputs.nth(0).fill(passwordQA);
        if (await passwordInputs.nth(1).isVisible().catch(() => false)) {
            await passwordInputs.nth(1).fill(passwordQA);
        }

        const nextStep2 = page.getByRole('button', { name: /siguiente|continuar/i }).first();
        await expect(nextStep2).toBeEnabled({ timeout: 10_000 });
        await nextStep2.click();

        // Step 3: provider info. Comuna input (lista-only — ver SearchBar
        // strict onBlur). Fill "Santiago" + espera sugerencia + click.
        const comunaInput = page.getByLabel(/comuna/i).first();
        await expect(comunaInput).toBeVisible({ timeout: 10_000 });
        await comunaInput.fill('Santiago');
        // Sugerencia del listbox aparece — click en la primera que
        // matchee exacto.
        const sugSantiago = page.getByRole('option', { name: /^santiago$/i }).first();
        if (await sugSantiago.isVisible({ timeout: 3_000 }).catch(() => false)) {
            await sugSantiago.click();
        } else {
            // Fallback: Enter si el combo auto-selecciona la 1ra.
            await comunaInput.press('Enter');
        }

        // Categoría select — abre dropdown + elige "Cuidado y Hospedaje".
        const catTrigger = page.getByRole('button', { name: /categor[ií]a|seleccion/i }).first();
        if (await catTrigger.isVisible({ timeout: 3_000 }).catch(() => false)) {
            await catTrigger.click();
            const optCuidado = page.getByRole('option', { name: /cuidado y hospedaje/i }).first();
            await expect(optCuidado).toBeVisible({ timeout: 5_000 });
            await optCuidado.click();
        } else {
            // Fallback: select nativo si existe.
            const selectCat = page.locator('select[name="categoria"]').first();
            if (await selectCat.isVisible().catch(() => false)) {
                await selectCat.selectOption({ label: /cuidado y hospedaje/i.source });
            }
        }

        // Descripción breve.
        const descInput = page.getByLabel(/descripci[oó]n/i).first();
        await descInput.fill('Servicio de cuidado y hospedaje de prueba e2e.');

        // Acepta política (checkbox obligatorio).
        const politicaChk = page.getByRole('checkbox', { name: /pol[ií]tica|acepto|términos/i }).first();
        if (await politicaChk.isVisible({ timeout: 3_000 }).catch(() => false)) {
            await politicaChk.check();
        }

        // Submit — "Crear cuenta" / "Registrarme" / "Completar".
        const submitBtn = page.getByRole('button', { name: /crear cuenta|reg[ií]strate|completar/i }).first();
        await expect(submitBtn).toBeEnabled({ timeout: 10_000 });
        await submitBtn.click();

        // Success screen (Step 4).
        const successMsg = page.getByText(/revisa tu correo|te enviamos|confirma tu/i).first();
        await expect(successMsg).toBeVisible({ timeout: 25_000 });

        // Cross-check BD.
        const admin = await getSupabaseAdmin();
        const { data: userData } = await admin.auth.admin.listUsers();
        const user = userData.users.find(u => u.email === emailQA);
        expect(user, 'user creado en auth.users').toBeDefined();

        const { data: provRow } = await admin
            .from('proveedores')
            .select('id, nombre, apellido_p, estado, aprobado_por, verificacion_estado')
            .eq('auth_user_id', user!.id)
            .maybeSingle();
        expect(provRow, 'fila proveedores creada').not.toBeNull();
        expect(provRow?.estado, 'auto-aprobación post badge-f1').toBe('aprobado');
        expect(provRow?.aprobado_por, 'auto-aprobación: aprobado_por = NULL').toBeNull();
        expect(provRow?.verificacion_estado, 'default sin_enviar').toBe('sin_enviar');
    });
});
