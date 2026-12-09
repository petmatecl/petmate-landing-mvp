// e2e/specs/prim-serv-b/b4-ficha-visitante.spec.ts
// ---------------------------------------------------------------------------
// Sprint prim-serv-b B4 (2026-12-05) — smoke de la ficha pública del
// servicio para un visitante anónimo (sin sesión).
//
// Alcance (pedido PO 2026-12-05):
//   - El visitante anónimo abre /servicio/[id] y ve la ficha renderizada
//     sin errores de consola ni crash.
//   - Campos básicos visibles: título, precio, proveedor nombre.
//   - CTA primario ("Reservar" o equivalente F1/F2) visible y clickable.
//   - Click al CTA sin sesión abre modal de login/registro, NO crashea.
//   - Zero errores en consola (regresión previa: hook-order violation,
//     TypeError en getServerSideProps, etc.).
//
// Patrón post-correctivo PO 2026-12-07 (iter 8 refactor fondo):
//   Las iters 1-7 tomaban filas arbitrarias de staging y sumaban filtros
//   reactivos cada vez que una suposición rompía (precio NULL, agenda
//   deshabilitada, apellido rotado). Enfoque frágil. Fix de raíz: el
//   spec crea su propio servicio efímero con los valores exactos que
//   necesita (precio, agenda, activo), lo usa, y lo borra al final.
//   Cero dependencia de datos existentes del seed staging.
//
// Proveedor ancla: `PROVEEDOR_AUTH_ID` hardcoded corresponde a la cuenta
// QA permanente de staging (acanocts@gmail.com, pre-provisionada para
// la suite e2e). UUID es garantía única y estable — si el usuario se
// borra, el error es loud en el INSERT del servicio (FK).
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { assertBaseUrlIsNotProd } from '../../setup/guard';
import { getSupabaseAdmin } from '../../fixtures/supabaseAdmin';
import { resolverCategoriaIdPorSlug } from '../../fixtures/servicio-efimero';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;
const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.E2E_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// auth_user_id del proveedor QA permanente staging (acanocts@gmail.com).
// Verificado via MCP staging-rw 2026-12-07.
const PROVEEDOR_AUTH_ID = '63c223b7-c0d2-453a-bd01-fbc6ee793a02';

test.beforeAll(() => {
    if (!BASE) throw new Error('PLAYWRIGHT_BASE_URL no definido');
    if (!BYPASS) throw new Error('PLAYWRIGHT_BYPASS no definido');
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        throw new Error('SUPABASE_URL / ANON_KEY no definidos');
    }
    assertBaseUrlIsNotProd(BASE);
});

function withBypass(path: string): string {
    const url = new URL(path, BASE);
    url.searchParams.set('x-vercel-protection-bypass', BYPASS!);
    url.searchParams.set('x-vercel-set-bypass-cookie', 'samesitenone');
    return url.toString();
}

test.describe('prim-serv-b B4 — smoke ficha visitante sin sesión', () => {

    let servicioId = '';
    let proveedorId = '';
    const consoleErrors: string[] = [];

    test.beforeAll(async () => {
        const admin = await getSupabaseAdmin();

        // Resolver proveedor QA permanente por auth_user_id ancla.
        const { data: provRow, error: provErr } = await admin
            .from('proveedores')
            .select('id')
            .eq('auth_user_id', PROVEEDOR_AUTH_ID)
            .maybeSingle();
        if (provErr) throw new Error(`fetch proveedor QA: ${provErr.message}`);
        if (!provRow?.id) throw new Error('proveedor QA fixture no encontrado (verificar PROVEEDOR_AUTH_ID staging)');
        proveedorId = provRow.id;

        // Crear servicio efímero con los valores EXACTOS que el spec
        // necesita: activo + agendamiento_habilitado + precio conocido.
        // Este patrón reemplaza al approach reactivo previo (filter
        // SELECT sobre seed arbitrario), que requirió 7 iteraciones CI
        // acumulando filtros cada vez que una suposición rompía.
        const catId = await resolverCategoriaIdPorSlug(admin, 'cuidado');
        const titulo = `[E2E B4 ficha-visitante] ${Date.now()}`;
        const { data: svc, error: svcErr } = await admin
            .from('servicios_publicados')
            .insert({
                proveedor_id: proveedorId,
                categoria_id: catId,
                titulo,
                precio_desde: 15000,
                unidad_precio: 'por noche',
                comunas_cobertura: ['Providencia'],
                acepta_perros: true,
                acepta_gatos: true,
                acepta_otras: false,
                tamanos_aceptados: ['pequeño', 'mediano'],
                fotos: [],
                detalles: {},
                activo: true,
                agendamiento_habilitado: true,
                // F2 cuidado estadía — capacidad_estadia NOT NULL hace
                // que `usaPickerRigido = true` en ServiceDetailView.tsx:537
                // → ctaLabel = 'Reservar' (versus 'Enviar solicitud' que
                // aparece sin F1 ni F2 configurados). Sin este campo
                // B4-02 fallaba porque buscaba botón 'Reservar' pero
                // el componente renderizaba 'Enviar solicitud'.
                capacidad_estadia: 1,
                min_noches: 1,
                max_noches: 30,
                descripcion: 'Servicio de cuidado y hospedaje de prueba B4. Incluye paseos diarios, alimentación, atención veterinaria básica.',
            })
            .select('id')
            .single();
        if (svcErr || !svc?.id) throw new Error(`insert servicio B4 efímero: ${svcErr?.message}`);
        servicioId = svc.id;
    });

    test.afterAll(async () => {
        if (!servicioId) return;
        const admin = await getSupabaseAdmin();
        await admin.from('servicios_publicados').delete().eq('id', servicioId);
    });

    test.beforeEach(async ({ context, page }) => {
        // Limpia storage para asegurar sesión anónima pura.
        await context.clearCookies();
        await page.addInitScript(() => {
            try { localStorage.clear(); } catch { /* noop */ }
        });
        // Recolecta errores de consola (asserts al final del test).
        page.on('pageerror', (err) => {
            consoleErrors.push(`[pageerror] ${err.message}`);
        });
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                const text = msg.text();
                // Ignorar errores conocidos de 3rd party que no reflejan
                // bugs del producto: facebook.com / google-analytics.com
                // bloqueados por consent marketing inicial; vercel.live
                // widget 'Preview Comments' no listado en CSP (infra Vercel,
                // no producto).
                if (text.includes('facebook.com')) return;
                if (text.includes('google-analytics.com')) return;
                if (text.includes('vercel.live')) return;
                consoleErrors.push(`[console.error] ${text}`);
            }
        });
    });

    test('[B4-01] /servicio/[id] renderiza ficha para visitante anónimo', async ({ page }) => {
        await page.goto(withBypass(`/servicio/${servicioId}`), { waitUntil: 'domcontentloaded' });

        // El <h1> del título del servicio debe estar visible.
        const titulo = page.locator('h1').first();
        await expect(titulo).toBeVisible({ timeout: 10_000 });
        const tituloText = (await titulo.textContent())?.trim() || '';
        expect(tituloText.length, 'título no vacío').toBeGreaterThan(2);

        // El precio se renderiza como <p>Desde</p> + <div>$xxx.xxx</div>
        // en elementos DOM separados (ServiceDetailView.tsx:1622-1625).
        // Verificamos los dos por separado.
        const labelDesde = page.getByText(/^Desde$/i).first();
        await expect(labelDesde).toBeVisible({ timeout: 5_000 });
        // Monto es '$15.000' según precio_desde del fixture (toLocaleString es-CL).
        const monto = page.locator('text=/\\$15\\.000/').first();
        await expect(monto).toBeVisible({ timeout: 5_000 });

        // Zero errores de consola del propio sitio.
        expect(consoleErrors, 'cero errores consola del producto').toEqual([]);
    });

    test('[B4-02] CTA primario visible y clickable sin sesión → abre modal auth', async ({ page }) => {
        await page.goto(withBypass(`/servicio/${servicioId}`), { waitUntil: 'domcontentloaded' });

        // CTA primario de reserva. El servicio fixture tiene
        // agendamiento_habilitado=true, así que "Reservar" debe
        // aparecer.
        const ctaReservar = page.getByRole('button', { name: /reservar/i }).first();
        await expect(ctaReservar).toBeVisible({ timeout: 10_000 });

        // Click sin sesión. Hoy el flow puede: (a) redirigir a /login con
        // return_to, (b) abrir modal LoginRequiredModal in-page. Aceptamos
        // ambos — lo que importa es que el user vea algún prompt de auth,
        // NO un crash ni silencio.
        await ctaReservar.click();

        const anyAuthPrompt = page.getByText(/inicia sesi[oó]n|reg[ií]strate|crear cuenta/i).first();
        await expect(anyAuthPrompt).toBeVisible({ timeout: 10_000 });

        // Zero crash de JS tras el click (filter 3rd party ignores).
        expect(consoleErrors, 'cero crash JS post-click').toEqual([]);
    });

    test('[B4-03] /servicio/<uuid-inexistente> → 404 limpio, sin crash', async ({ page }) => {
        // UUID v4 válido en forma pero garantizado inexistente en BD.
        const fakeId = '00000000-0000-4000-8000-000000000000';
        const response = await page.goto(withBypass(`/servicio/${fakeId}`), { waitUntil: 'domcontentloaded' });

        const status = response?.status() ?? 0;
        expect([404, 200]).toContain(status);

        if (status === 200) {
            const bodyText = (await page.locator('body').textContent()) || '';
            expect(/no encontrado|not found|404/i.test(bodyText)).toBeTruthy();
        }
    });
});
