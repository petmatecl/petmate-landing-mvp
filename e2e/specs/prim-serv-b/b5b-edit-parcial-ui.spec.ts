// e2e/specs/prim-serv-b/b5b-edit-parcial-ui.spec.ts
// ---------------------------------------------------------------------------
// Sprint prim-serv-b B5b (2026-12-07, pedido PO) — e2e edit parcial POR UI
// del modal "Agregar más detalles".
//
// Diferencia vs. wizard-ui-360.spec.ts:228 (test existente): ese test
// cubre la ruta UPDATE directa vía admin (bypass handleSubmit). B5b
// cubre la ruta REAL del usuario: proveedor loggeado → panel → click
// botón "Agregar más detalles" → modal abre → cambia 1 campo → Save →
// modal cierra → verifica persistencia vía admin.
//
// Scope:
//   1. Setup: admin crea servicio base con descripcion corta (< 100
//      chars, representa estado post-wizard antes de completar).
//   2. Proveedor loggeado navega a /proveedor?tab=servicios.
//   3. Click "Agregar más detalles" en la card del servicio efímero.
//   4. Modal abre (anchor #servicio-titulo visible).
//   5. Fill descripción con texto nuevo ≥ 100 chars.
//   6. Click "Guardar cambios" (botón principal del modal).
//   7. Modal cierra.
//   8. Admin verifica que servicios_publicados.descripcion refleja el
//      nuevo texto.
//   9. Cleanup: admin borra el servicio base.
//
// Project: chromium (storageState proveedor).
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { getSupabaseAdmin } from '../../fixtures/supabaseAdmin';
import { resolverCategoriaIdPorSlug } from '../../fixtures/servicio-efimero';
import { abrirEditorServicio } from '../../fixtures/panel-proveedor';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;

test.beforeAll(() => {
    if (!BASE) throw new Error('PLAYWRIGHT_BASE_URL no definido');
    assertBaseUrlIsNotProd(BASE);
});

// Título efímero por corrida (evita colisión y permite cleanup selectivo).
const tituloEfimero = `[E2E B5b edit-parcial-ui] ${Date.now()}`;

test.describe('prim-serv-b B5b — e2e edit parcial por UI (modal Agregar más detalles)', () => {
    test.describe.configure({ mode: 'serial' });

    let servicioId = '';
    let proveedorId = '';

    test.beforeAll(async () => {
        const admin = await getSupabaseAdmin();

        // Resolver proveedor fixture del E2E staging (acanocts@gmail.com).
        // Verificado via MCP staging-rw 2026-12-07: nombre='Admin',
        // nombre_publico=null, apellido_p='Staging', auth_user_id
        // conocido. Usamos auth.users.email como ancla estable para no
        // depender de `nombre_publico` / `nombre` que pueden rotar.
        const { data: authUser, error: authErr } = await admin.auth.admin.listUsers();
        if (authErr) throw new Error(`listUsers: ${authErr.message}`);
        const user = authUser.users.find(u => u.email === 'acanocts@gmail.com');
        if (!user) throw new Error('auth.users acanocts@gmail.com no encontrado en staging');
        const { data: provRow, error: provErr } = await admin
            .from('proveedores')
            .select('id')
            .eq('auth_user_id', user.id)
            .maybeSingle();
        if (provErr) throw new Error(`fetch proveedor por auth_user_id: ${provErr.message}`);
        if (!provRow?.id) throw new Error('proveedor fixture (acanocts@gmail.com) no encontrado');
        proveedorId = provRow.id;

        // Crear servicio base con descripción corta.
        const catId = await resolverCategoriaIdPorSlug(admin, 'cuidado');
        const { data: svc, error: svcErr } = await admin
            .from('servicios_publicados')
            .insert({
                proveedor_id: proveedorId,
                categoria_id: catId,
                titulo: tituloEfimero,
                precio_desde: 15000,
                unidad_precio: 'por noche',
                comunas_cobertura: ['Providencia'],
                acepta_perros: true,
                acepta_gatos: true,
                acepta_otras: false,
                tamanos_aceptados: ['pequeño', 'mediano'],
                fotos: [],
                detalles: {},
                activo: false,
                agendamiento_habilitado: false,
                descripcion: 'Descripción corta para B5b.',
            })
            .select('id')
            .single();
        if (svcErr || !svc?.id) throw new Error(`insert servicio B5b base: ${svcErr?.message}`);
        servicioId = svc.id;
    });

    test.afterAll(async () => {
        if (!servicioId) return;
        const admin = await getSupabaseAdmin();
        await admin.from('servicios_publicados').delete().eq('id', servicioId);
    });

    test('[B5b-01] proveedor abre modal "Agregar más detalles" → edita descripción → guarda → persiste', async ({ page }) => {
        // Abre el modal via el fixture canónico (clickea el botón
        // aria-label="Agregar más detalles" en la card del servicio).
        await abrirEditorServicio(page, tituloEfimero);

        // Textarea de descripción dentro del modal. Buscamos por label
        // tolerante — el modal tiene varias secciones; la descripción
        // puede ser textarea con label "Descripción" o similar.
        const descTextarea = page.locator('textarea').filter({ hasText: /descripci[oó]n|corta/i }).first();
        const fallbackDesc = page.getByLabel(/descripci[oó]n/i).first();
        const descField = (await descTextarea.isVisible().catch(() => false))
            ? descTextarea
            : fallbackDesc;

        await expect(descField).toBeVisible({ timeout: 10_000 });
        const nuevaDescripcion = 'Descripción extendida desde el test e2e B5b: servicio completo de cuidado y hospedaje de mascotas con paseos diarios, alimentación especializada y atención veterinaria básica incluida.';
        await descField.fill(nuevaDescripcion);

        // Guardar — el modal tiene botón principal "Guardar cambios" o
        // equivalente (puede llamarse "Guardar" o "Actualizar").
        const saveBtn = page.getByRole('button', { name: /guardar|actualizar/i }).first();
        await expect(saveBtn).toBeEnabled({ timeout: 5_000 });
        await saveBtn.click();

        // Modal cierra. El anchor del modal (#servicio-titulo) desaparece.
        await expect(page.locator('#servicio-titulo')).not.toBeVisible({ timeout: 10_000 });

        // Verificar persistencia vía admin (bypass RLS; chequea que el
        // UPDATE llegó a BD).
        const admin = await getSupabaseAdmin();
        const { data: svcPost } = await admin
            .from('servicios_publicados')
            .select('descripcion')
            .eq('id', servicioId)
            .single();
        expect(svcPost?.descripcion, 'descripción actualizada en BD tras save UI').toBe(nuevaDescripcion);
    });
});
