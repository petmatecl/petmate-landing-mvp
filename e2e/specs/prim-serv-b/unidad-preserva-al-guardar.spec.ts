// e2e/specs/prim-serv-b/unidad-preserva-al-guardar.spec.ts
// ---------------------------------------------------------------------------
// Sprint prim-serv-b bloqueante PO (2026-12-08) — evidencia por comportamiento.
//
// Problema pre-fix: el select "Unidad" del ServiceFormModal tenía 7 options
// hardcoded (noche, hora, sesión, paseo, mes, visita, obra) mientras el
// wizard corto + el CHECK BD soportan 11 (agrega: día, consulta, viaje,
// servicio). Un proveedor que publicaba con "por viaje" via el wizard y
// luego abría el modal "Agregar más detalles" veía el select con "por noche"
// (primera option, pisado silente por el browser al no matchear value). Al
// guardar agregando solo una foto (o cualquier cambio irrelevante), la
// unidad persistía como "por noche" sin aviso → precio publicado cambiaba.
//
// Fix: ServiceFormModal importa UNIDADES_PRECIO (11 opciones compartidas con
// el wizard + CHECK BD) + preserva la unidad guardada si no estuviera en la
// lista (defensa en profundidad).
//
// Spec requerido por PO: para cada una de las 11 unidades, publicar un
// servicio por BD + abrir el modal en UI + verificar que el select muestra
// la unidad guardada + guardar tras tocar un campo irrelevante (descripción)
// + verificar que en BD la unidad NO cambió. Evidencia por comportamiento,
// no por lectura de código.
//
// Diseño de aislamiento: user efímero propio del spec (NO la cuenta QA del
// PO). Cada test crea su propio servicio con la unidad bajo prueba, abre
// modal, guarda, verifica, borra el servicio. afterAll borra user.
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';
import { UNIDADES_PRECIO } from '../../../lib/unidadesPrecio';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;
const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
// Nota: el workflow e2e-error-audit.yml inyecta este secreto como
// `E2E_SUPABASE_SERVICE_KEY` (sin `_ROLE_`). Mantengo los alias para
// tolerancia a runs locales con otros nombres.
const SUPABASE_SERVICE_KEY =
    process.env.E2E_SUPABASE_SERVICE_KEY
    ?? process.env.E2E_SUPABASE_SERVICE_ROLE_KEY
    ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.E2E_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

test.describe.configure({ mode: 'serial' });

test.describe('[prim-serv-b] ServiceFormModal unidad_precio preserva al guardar', () => {
    let admin: SupabaseClient;
    let authUserId: string;
    let proveedorId: string;
    let categoriaId: string;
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
        email = `petmatecl+e2e-unidad-${tag}@gmail.com`;
        password = randomBytes(16).toString('base64url') + 'A1!';

        const { data: cr, error: crErr } = await admin.auth.admin.createUser({
            email, password, email_confirm: true,
        });
        if (crErr || !cr.user) throw new Error(`createUser fail: ${crErr?.message}`);
        authUserId = cr.user.id;

        const { error: regErr } = await admin.rpc('registrar_proveedor', {
            p_auth_user_id: authUserId,
            p_nombre: 'E2E',
            p_apellido_p: 'Unidad',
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
                nombre_publico: 'E2E Unidad',
            })
            .eq('auth_user_id', authUserId)
            .select('id')
            .single();
        if (!prov) throw new Error('approve proveedor fail');
        proveedorId = prov.id;

        const { data: cat } = await admin
            .from('categorias_servicio')
            .select('id')
            .eq('activa', true)
            .limit(1)
            .single();
        if (!cat) throw new Error('fetch categoria fail');
        categoriaId = cat.id;
    });

    test.afterAll(async () => {
        if (admin) {
            if (proveedorId) {
                await admin.from('servicios_publicados').delete().eq('proveedor_id', proveedorId);
            }
            if (authUserId) {
                await admin.auth.admin.deleteUser(authUserId);
            }
        }
    });

    for (const unidad of UNIDADES_PRECIO) {
        // Sprint fx-primserv 2026-12-11 — fixme instruido por PO tras 4
        // fails en PRs no-relacionados (#323, #331, #348 run1, #348 run2):
        // el locator `getByRole('button', { name: /Agregar más detalles/i })`
        // timeout 15s sin que ningún PR tocara ServiceFormModal. Patrón de
        // flake de carga del modal o de la card (sub-botón que aparece
        // asincrónicamente tras un fetch posterior al mount). Diagnóstico
        // pendiente — BACKLOG `PRIM-SERV-B-FIXME` con gatillo 2026-12-18.
        test.fixme(`[${unidad}] modal preserva unidad guardada al guardar sin tocar el select`, async ({ page, context }) => {
            page.setDefaultTimeout(20_000);
            await page.setViewportSize({ width: 1280, height: 800 });

            // INSERT servicio con la unidad bajo prueba.
            const { data: svc, error: insErr } = await admin
                .from('servicios_publicados')
                .insert({
                    proveedor_id: proveedorId,
                    categoria_id: categoriaId,
                    titulo: `[E2E unidad=${unidad}]`,
                    precio_desde: 10000,
                    unidad_precio: unidad,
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
            expect(insErr, 'INSERT servicio ok').toBeFalsy();
            expect(svc).toBeTruthy();
            const servicioId = svc!.id;

            try {
                // Login via POST a /auth/v1/token + inject localStorage token + bypass cookie.
                const authResp = await page.request.post(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
                    headers: {
                        apikey: SUPABASE_ANON_KEY!,
                        'Content-Type': 'application/json',
                    },
                    data: { email, password },
                });
                expect(authResp.ok(), `auth/v1/token OK (${authResp.status()})`).toBe(true);
                const auth = await authResp.json();

                const projectRef = SUPABASE_URL!.match(/https:\/\/([^.]+)\./)?.[1];
                const storageKey = `sb-${projectRef}-auth-token`;

                await page.goto(`${BASE}/?x-vercel-protection-bypass=${BYPASS}&x-vercel-set-bypass-cookie=samesitenone`, {
                    waitUntil: 'domcontentloaded',
                });
                // Pre-sembrar auth token + flag de VerificationGateModal para
                // que el gate NO aparezca sobre el dashboard (bloquea clicks).
                // El gate se auto-abre una vez por proveedor con
                // verificacion_estado='sin_enviar' — nuestro user efímero lo es.
                const verifKey = `pawnecta.proveedor.verifPromptShown.${proveedorId}`;
                await context.addInitScript(({ key, value, verifKey }) => {
                    try {
                        window.localStorage.setItem(key, value);
                        window.localStorage.setItem(verifKey, String(Date.now()));
                    } catch { /* noop */ }
                }, { key: storageKey, value: JSON.stringify(auth), verifKey });

                await page.goto(`${BASE}/proveedor?tab=servicios`, { waitUntil: 'domcontentloaded' });

                // Click "Agregar más detalles" en la card del servicio.
                const editBtn = page.getByRole('button', { name: /Agregar más detalles/i }).first();
                await expect(editBtn).toBeVisible({ timeout: 15_000 });
                await editBtn.click();

                // Esperar que el select Unidad tenga el value cargado desde BD.
                const unidadSelect = page.locator('#servicio-unidad');
                await expect(unidadSelect).toBeVisible({ timeout: 10_000 });
                await expect(unidadSelect).toHaveValue(unidad, { timeout: 10_000 });

                // Tocar un campo IRRELEVANTE al select (descripción) para forzar save.
                // NO tocamos el select Unidad — es el point del test: el value guardado
                // debe sobrevivir sin que el user lo re-seleccione.
                const descTa = page.locator('#servicio-descripcion');
                await descTa.fill(`descripción probe ${unidad}`);

                // Click Guardar Cambios + esperar PATCH a servicios_publicados.
                // Preview staging puede tener latencia variable (cold start Vercel +
                // Supabase retries). Capturamos la response del endpoint antes de
                // afirmar hide — evita flake donde el modal tarda >15s en cerrar.
                const guardarBtn = page.getByRole('button', { name: /Guardar Cambios/i });
                await expect(guardarBtn).toBeVisible();
                const saveResponse = page.waitForResponse(
                    resp =>
                        resp.url().includes('/rest/v1/servicios_publicados') &&
                        (resp.request().method() === 'PATCH' || resp.request().method() === 'POST') &&
                        resp.status() >= 200 && resp.status() < 300,
                    { timeout: 30_000 },
                );
                await guardarBtn.click();
                await saveResponse;

                // Esperar modal cierre (timeout generoso post-response ok).
                await expect(unidadSelect).toBeHidden({ timeout: 30_000 });

                // Verificar BD — unidad_precio NO cambió.
                const { data: svcAfter } = await admin
                    .from('servicios_publicados')
                    .select('unidad_precio, descripcion')
                    .eq('id', servicioId)
                    .single();
                expect(svcAfter?.unidad_precio, `unidad_precio preservado para "${unidad}"`).toBe(unidad);
                expect(svcAfter?.descripcion, 'descripción sí se actualizó').toContain(`probe ${unidad}`);
            } finally {
                await admin.from('servicios_publicados').delete().eq('id', servicioId);
            }
        });
    }
});
