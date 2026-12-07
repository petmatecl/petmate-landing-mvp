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
// Patrón: anon + bypass Vercel protection (ver meta-pixel spec para el
// racional). Usa `buscar_servicios` RPC como anon para obtener el id de
// un servicio activo en staging. Sin fixtures de creación — el test no
// toca BD ni crea servicios; solo lee la vista pública.
// ---------------------------------------------------------------------------

import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;
const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.E2E_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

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

async function fetchServicioIdPublico(): Promise<string> {
    // Usamos el client anon para consultar la tabla servicios_publicados
    // directamente (mismo rol que un visitante real — RLS permite SELECT
    // sobre activo=true a anon). Evitamos RPC buscar_servicios para no
    // acoplar el test a la signature de la función (múltiples overloads).
    //
    // IMPORTANTE (iter 3, 2026-12-07) — filtro precio_desde NOT NULL:
    // en prod el precio es obligatorio al publicar (verificado contra
    // supabase-prod-ro: 0/21 activos con precio NULL). El seed de
    // staging puede tener servicios legacy con precio_desde NULL que
    // no reflejan el producto real — el spec debe tomar un servicio
    // representativo del contrato real (precio visible). Si el filtro
    // deja 0 resultados, falla loud y se corrige el seed, no el test.
    const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!);
    const { data, error } = await supabase
        .from('servicios_publicados')
        .select('id, precio_desde, agendamiento_habilitado')
        .eq('activo', true)
        .eq('agendamiento_habilitado', true)
        .not('precio_desde', 'is', null)
        .limit(1)
        .single();
    if (error) throw new Error(`fetch servicios_publicados falló: ${error.message}`);
    if (!data?.id) {
        throw new Error('servicios_publicados devolvió 0 resultados activos con precio no-null en staging — seed vacío o RLS cerrado');
    }
    return data.id as string;
}

test.describe('prim-serv-b B4 — smoke ficha visitante sin sesión', () => {

    let servicioId = '';
    const consoleErrors: string[] = [];

    test.beforeAll(async () => {
        servicioId = await fetchServicioIdPublico();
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
                // bugs del producto:
                //  - facebook.com / google-analytics.com: bloqueados por
                //    consent marketing inicial (el banner recién aparece).
                //  - vercel.live: widget 'Preview Comments' de Vercel que
                //    solo se inyecta en previews (no en prod); el CSP del
                //    sitio NO lista vercel.live a propósito porque no es
                //    infra del producto (y agregarlo al prod sería
                //    superficie extra innecesaria).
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

        // El precio "Desde $..." visible (convención Pawnecta — ver
        // CLAUDE.md § Convenciones: 'Precios siempre dicen "Desde" antes
        // del monto'). Verificado contra supabase-prod-ro: 0/21 activos
        // en prod tienen precio NULL — el precio es obligatorio al
        // publicar. fetchServicioIdPublico() filtra precio_desde NOT
        // NULL para tomar un servicio representativo del contrato real.
        //
        // IMPORTANTE (iter 4, 2026-12-07) — la ficha renderiza 'Desde'
        // y el monto en elementos DOM separados (<p>Desde</p> +
        // <div>$xxx.xxx</div>, ver ServiceDetailView.tsx:1622-1625 y
        // :1771-1773). El regex /Desde\s+\$/i NO matchea across nodes.
        // Verificamos los dos elementos por separado (ambos deben estar
        // visibles en la ficha).
        const labelDesde = page.getByText(/^Desde$/i).first();
        await expect(labelDesde).toBeVisible({ timeout: 5_000 });
        // El monto renderiza con '$' + separador de miles 'es-CL'
        // (toLocaleString). Expresión: $<dígitos y puntos>+.
        const monto = page.locator('text=/\\$\\d{1,3}(?:\\.\\d{3})+/').first();
        await expect(monto).toBeVisible({ timeout: 5_000 });

        // Zero errores de consola del propio sitio (vercel.live / GA /
        // Meta ignorados — ver filter en beforeEach).
        expect(consoleErrors, 'cero errores consola del producto').toEqual([]);
    });

    test('[B4-02] CTA primario visible y clickable sin sesión → abre modal auth', async ({ page }) => {
        await page.goto(withBypass(`/servicio/${servicioId}`), { waitUntil: 'domcontentloaded' });

        // CTA primario de reserva — label tolerante: "Reservar" (F1/F2)
        // o variantes. El spec acepta cualquier botón top-level con el
        // verbo "Reservar" (case-insensitive).
        const ctaReservar = page.getByRole('button', { name: /reservar/i }).first();
        await expect(ctaReservar).toBeVisible({ timeout: 10_000 });

        // Click sin sesión. Hoy el flow puede: (a) redirigir a /login con
        // return_to, (b) abrir modal LoginRequiredModal in-page. Aceptamos
        // ambos — lo que importa es que el user vea algún prompt de auth,
        // NO un crash ni silencio.
        await ctaReservar.click();

        // Esperar a cualquiera de los dos prompts.
        const anyAuthPrompt = page.getByText(/inicia sesi[oó]n|reg[ií]strate|crear cuenta/i).first();
        await expect(anyAuthPrompt).toBeVisible({ timeout: 10_000 });

        // Zero crash de JS tras el click.
        expect(consoleErrors.filter(e => !e.includes('facebook.com')), 'cero crash JS post-click').toEqual([]);
    });

    test('[B4-03] /servicio/<uuid-inexistente> → 404 limpio, sin crash', async ({ page }) => {
        // UUID v4 válido en forma pero garantizado inexistente en BD.
        const fakeId = '00000000-0000-4000-8000-000000000000';
        const response = await page.goto(withBypass(`/servicio/${fakeId}`), { waitUntil: 'domcontentloaded' });

        // Debe ser 404 (Next.js maneja not-found) o render de página 404
        // con status 200 pero contenido "no encontrado". Aceptamos
        // cualquiera porque el gSSP puede devolver notFound:true →
        // Next sirve /404 con status 404.
        const status = response?.status() ?? 0;
        expect([404, 200]).toContain(status);

        // Si es 200, verificar que el contenido NO es la ficha de un
        // servicio real (no hay título dinámico ni precio "Desde $").
        if (status === 200) {
            const bodyText = (await page.locator('body').textContent()) || '';
            // Mensaje genérico de "no encontrado" esperable.
            expect(/no encontrado|not found|404/i.test(bodyText)).toBeTruthy();
        }
    });
});
