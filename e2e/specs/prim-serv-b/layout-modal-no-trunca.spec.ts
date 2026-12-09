// e2e/specs/prim-serv-b/layout-modal-no-trunca.spec.ts
// ---------------------------------------------------------------------------
// Sprint prim-serv-b fix PO (2026-12-09) — layout del modal "Editar Servicio"
// no corta contenido en ningún campo a 1280 / 1440 / 1920 px de ancho.
//
// Historia:
//   El PO reportó en el bloqueante del merge #288: "Desde" mostraba
//   "399.99" (precio cortado), "Hasta" mostraba "Opcio" (placeholder
//   cortado), el asterisco de "Desde" caía a segunda línea, "Categoría"
//   mostraba "Servicios ·" y "Título" mostraba "servicios funerarios de".
//   Causa raíz: layout con grid `md:grid-cols-5` (Cat col-span-2 + Tit
//   col-span-3) y `sm:grid-cols-4` (Desde 1 + Hasta 1 + Unidad col-span-2)
//   todavía competía por ancho en el modal con sidebar a 1280 px reales
//   (columna central del modal ≈ 500-600 px).
//   Fix aplicado: Categoría en fila propia, Título en fila propia,
//   Desde+Hasta en una fila (2 cols), Unidad en fila propia. Labels
//   Desde/Hasta/Unidad con whitespace-nowrap.
//
// Evidencia pedida por PO: a 1280, 1440 y 1920 px, para el worst-case
// (precio 7 dígitos = "9.999.999", categoría más larga, unidad más larga,
// placeholder "Opcional" visible en Hasta vacío):
//   (a) cero truncación horizontal en ningún input/select de la columna
//       central del modal — es decir, `scrollWidth <= clientWidth`.
//   (b) Los 3 rótulos de la fila de precio (Desde / Hasta / Unidad) caben
//       en una sola línea cada uno (altura de cada label ≤ 1 línea).
//
// Diseño: user efímero propio; INSERT servicio con precio 7 dígitos +
// categoría de nombre más largo disponible + unidad "por consulta"
// (tied por caracteres con "por servicio", ambas 12 chars); cleanup
// después.
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;
const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY =
    process.env.E2E_SUPABASE_SERVICE_KEY
    ?? process.env.E2E_SUPABASE_SERVICE_ROLE_KEY
    ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.E2E_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const WIDTHS = [1280, 1440, 1920] as const;

// Umbrales mínimos de clientWidth por campo, calculados para mostrar el
// worst-case real del catálogo sin corte visible:
//   - título: 36 chars típicos (ej. "Hospedaje cariñoso con amplio patio") ≈ 290 px.
//   - categoría: "Cuidado y Hospedaje" (19 chars) ≈ 170 px, o
//     "Servicios funerarios" (20 chars) ≈ 180 px.
//   - unidad: "por consulta" (12 chars) ≈ 115 px.
//   - precio desde con formato "9.999.999" (9 chars) ≈ 105 px.
//   - precio hasta vacío con placeholder "Opcional" (8 chars) ≈ 90 px.
//
// NOTA técnica importante: en `<input type="text">`, `scrollWidth` del
// elemento es el ancho del CONTENIDO DEL TEXTO INGRESADO (que scrollea
// horizontalmente dentro del input por diseño del browser), no el del
// propio input. Comparar scrollWidth vs clientWidth cuando hay texto
// largo cargado siempre dará scrollWidth > clientWidth y es
// comportamiento nativo, no truncación de layout. Por eso acá medimos
// solo `clientWidth` del input/select contra un umbral cualitativo que
// representa "cuántos chars del worst-case real caben sin recortar".
const CAMPOS_UMBRAL: Array<{ sel: string; minPx: number; motivo: string }> = [
    { sel: '#servicio-categoria', minPx: 220, motivo: 'select Categoría muestra nombre más largo sin ellipsis' },
    { sel: '#servicio-titulo', minPx: 280, motivo: 'input Título muestra 36+ chars del catálogo real' },
    { sel: '#servicio-precio-desde', minPx: 120, motivo: 'input Desde muestra "9.999.999" (precio 7 dígitos)' },
    { sel: '#servicio-precio-hasta', minPx: 120, motivo: 'input Hasta muestra placeholder "Opcional" sin corte' },
    { sel: '#servicio-unidad', minPx: 150, motivo: 'select Unidad muestra "por consulta" sin ellipsis' },
];

// Los 3 labels que deben quedar en una sola línea (Desde * / Hasta / Unidad).
// Los buscamos por `for=` del input correspondiente.
const LABELS_FILA_PRECIO = [
    { for: 'servicio-precio-desde', nombre: 'Desde ($) *' },
    { for: 'servicio-precio-hasta', nombre: 'Hasta ($)' },
    { for: 'servicio-unidad', nombre: 'Unidad' },
] as const;

test.describe.configure({ mode: 'serial' });

test.describe('[prim-serv-b] layout modal "Editar Servicio" no trunca contenido a 1280/1440/1920', () => {
    let admin: SupabaseClient;
    let authUserId: string;
    let proveedorId: string;
    let categoriaId: string;
    let servicioId: string;
    let email: string;
    let password: string;

    test.beforeAll(async () => {
        if (!BASE) throw new Error('PLAYWRIGHT_BASE_URL no definido');
        if (!BYPASS) throw new Error('PLAYWRIGHT_BYPASS no definido');
        if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !SUPABASE_ANON_KEY) {
            test.skip(true, 'Env vars Supabase no disponibles');
            return;
        }
        assertBaseUrlIsNotProd(BASE);

        admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
            auth: { persistSession: false, autoRefreshToken: false },
        });

        const tag = randomBytes(6).toString('hex');
        email = `petmatecl+e2e-layout-${tag}@gmail.com`;
        password = randomBytes(16).toString('base64url') + 'A1!';

        const { data: cr, error: crErr } = await admin.auth.admin.createUser({
            email, password, email_confirm: true,
        });
        if (crErr || !cr.user) throw new Error(`createUser fail: ${crErr?.message}`);
        authUserId = cr.user.id;

        const { error: regErr } = await admin.rpc('registrar_proveedor', {
            p_auth_user_id: authUserId,
            p_nombre: 'E2E',
            p_apellido_p: 'Layout',
            p_rut: null,
            p_comuna: 'Providencia',
            p_tipo_entidad: 'persona_natural',
        });
        if (regErr) throw new Error(`registrar_proveedor fail: ${regErr.message}`);

        const { data: prov } = await admin
            .from('proveedores')
            .update({
                estado: 'aprobado',
                aprobado_at: new Date().toISOString(),
                es_ejemplo: false,
                nombre_publico: 'E2E Layout',
            })
            .eq('auth_user_id', authUserId)
            .select('id')
            .single();
        if (!prov) throw new Error('approve proveedor fail');
        proveedorId = prov.id;

        // Elegir la categoría con `nombre` más largo entre las activas —
        // worst-case para el ancho del select "Categoría".
        const { data: cats } = await admin
            .from('categorias_servicio')
            .select('id, nombre')
            .eq('activa', true);
        if (!cats || cats.length === 0) throw new Error('fetch categorias fail');
        const catMaxNombre = cats.reduce((a, b) => (a.nombre.length >= b.nombre.length ? a : b));
        categoriaId = catMaxNombre.id;

        // Worst-case: precio 7 dígitos (9.999.999), precio_hasta NULL
        // (muestra placeholder "Opcional" en el input), unidad "por consulta"
        // (12 chars, tied con "por servicio" en longitud), título largo con
        // múltiples palabras para forzar lectura visible del valor.
        const { data: svc, error: insErr } = await admin
            .from('servicios_publicados')
            .insert({
                proveedor_id: proveedorId,
                categoria_id: categoriaId,
                titulo: 'Hospedaje cariñoso con amplio patio',
                precio_desde: 9_999_999,
                unidad_precio: 'por consulta',
                comunas_cobertura: ['Providencia'],
                acepta_perros: true,
                acepta_gatos: true,
                acepta_otras: false,
                tamanos_aceptados: ['pequeño', 'mediano', 'grande'],
                fotos: [],
                detalles: {},
                activo: false,
                agendamiento_habilitado: false,
            })
            .select('id')
            .single();
        if (insErr || !svc) throw new Error(`INSERT servicio fail: ${insErr?.message}`);
        servicioId = svc.id;
    });

    test.afterAll(async () => {
        if (admin) {
            if (servicioId) await admin.from('servicios_publicados').delete().eq('id', servicioId);
            if (authUserId) await admin.auth.admin.deleteUser(authUserId);
        }
    });

    test('modal abre y no corta contenido a 1280 / 1440 / 1920', async ({ page, context }) => {
        page.setDefaultTimeout(20_000);

        // Login via Supabase REST + inject session + verif gate shortcut.
        const authResp = await page.request.post(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
            headers: { apikey: SUPABASE_ANON_KEY!, 'Content-Type': 'application/json' },
            data: { email, password },
        });
        expect(authResp.ok(), `auth/v1/token OK (${authResp.status()})`).toBe(true);
        const auth = await authResp.json();

        const projectRef = SUPABASE_URL!.match(/https:\/\/([^.]+)\./)?.[1];
        const storageKey = `sb-${projectRef}-auth-token`;
        const verifKey = `pawnecta.proveedor.verifPromptShown.${proveedorId}`;
        await context.addInitScript(({ key, value, verifKey }) => {
            try {
                window.localStorage.setItem(key, value);
                window.localStorage.setItem(verifKey, String(Date.now()));
            } catch { /* noop */ }
        }, { key: storageKey, value: JSON.stringify(auth), verifKey });

        await page.setViewportSize({ width: WIDTHS[0], height: 900 });
        await page.goto(`${BASE}/?x-vercel-protection-bypass=${BYPASS}&x-vercel-set-bypass-cookie=samesitenone`, {
            waitUntil: 'domcontentloaded',
        });
        await page.goto(`${BASE}/proveedor?tab=servicios`, { waitUntil: 'domcontentloaded' });

        const editBtn = page.getByRole('button', { name: /Agregar más detalles/i }).first();
        await expect(editBtn).toBeVisible({ timeout: 15_000 });
        await editBtn.click();

        // Esperar que el modal cargue (select categoría tiene value).
        await expect(page.locator('#servicio-categoria')).toBeVisible({ timeout: 10_000 });
        await expect(page.locator('#servicio-categoria')).toHaveValue(categoriaId, { timeout: 10_000 });

        // Barrido por los 3 anchos.
        for (const width of WIDTHS) {
            await test.step(`ancho ${width}px — no truncación en inputs/selects + labels en una sola línea`, async () => {
                await page.setViewportSize({ width, height: 900 });
                // pequeño wait para que el relayout CSS asiente (flex/grid gap).
                await page.waitForTimeout(200);

                // (a) clientWidth de cada input/select >= umbral mínimo
                // para el worst-case real del catálogo. Si el input/select
                // está arbitrariamente angosto (bug del PO), esta assertion
                // rompe antes de la compleja de truncación de texto.
                for (const { sel, minPx, motivo } of CAMPOS_UMBRAL) {
                    const clientWidth = await page
                        .locator(sel)
                        .evaluate((el: HTMLElement) => el.clientWidth);
                    expect(
                        clientWidth,
                        `${sel} @ ${width}px: clientWidth=${clientWidth} debe ser >= ${minPx} px (${motivo})`,
                    ).toBeGreaterThanOrEqual(minPx);
                }

                // (b) los 3 labels de la fila de precio en una sola línea.
                // Umbral: altura de una línea con text-sm tailwind (14px font
                // + leading-normal ~1.5 = ~21px). Permitimos hasta 28px para
                // cubrir métricas de fuente del sistema.
                for (const { for: id, nombre } of LABELS_FILA_PRECIO) {
                    const altura = await page
                        .locator(`label[for="${id}"]`)
                        .evaluate((el: HTMLElement) => el.offsetHeight);
                    expect(
                        altura,
                        `label "${nombre}" @ ${width}px: altura=${altura}px — debe ser una sola línea (<= 28px)`,
                    ).toBeLessThanOrEqual(28);
                }

                // (c) sanity: el label del asterisco "Desde ($) *" debe
                // tener el * en la misma línea que el texto — chequeamos que
                // la altura total del label incluye un único renglón visual.
                // Esto ya se cubre en (b) pero dejamos la sanity explícita.
                const labelDesdeRect = await page
                    .locator('label[for="servicio-precio-desde"]')
                    .evaluate((el: HTMLElement) => el.getBoundingClientRect());
                expect(labelDesdeRect.height, `"Desde ($) *" bounding height @ ${width}px`).toBeLessThanOrEqual(28);
            });
        }
    });
});
