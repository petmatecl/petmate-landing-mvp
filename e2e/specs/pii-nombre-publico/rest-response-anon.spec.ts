// e2e/specs/pii-nombre-publico/rest-response-anon.spec.ts
// ---------------------------------------------------------------------------
// Sprint fix-pii-rpc (2026-12-04) — test permanente que falla si la RESPUESTA
// REST de buscar_servicios (o cualquier RPC/vista pública enumerada abajo)
// contiene PII cruda (apellido_p, apellido_m, rut, email, telefono) de un
// proveedor sin que el proveedor haya elegido mostrarla.
//
// Diferencia con superficies-publicas.spec.ts: aquella verifica el DOM
// renderizado por SSR; esta verifica la RESPONSE REST directa (Network tab)
// que ve cualquier atacante con DevTools incluso si el DOM renderiza solo
// displayName(). El DOM puede ser "limpio" mientras la red filtra PII.
//
// Corolario P8 10ª (positivo-conocido antes del negativo): el beforeAll
// confirma primero que existe al menos 1 proveedor sin nombre_publico con
// apellido_p no trivial en el entorno — sin eso, el assert negativo "cero
// apellido" pasaría por vacío. Si no existe → skip con mensaje explícito.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
    ?? process.env.E2E_SUPABASE_URL;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ?? process.env.E2E_SUPABASE_ANON_KEY;

interface Positivo {
    proveedor_id: string;
    nombre: string;
    apellido_p: string;
    apellido_m: string | null;
    inicial: string; // "M." para apellido_p "Morel"
}

let positivos: Positivo[] = [];

test.describe('pii-nombre-publico — REST response (anon)', () => {
    test.beforeAll(async ({ request }) => {
        test.skip(
            !SUPABASE_URL || !SUPABASE_ANON,
            'Faltan env vars NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY — spec requiere cliente anon.',
        );
        // Positivo-conocido: pedimos candidatos al cliente anon por la MISMA
        // vista que estamos protegiendo. Si la vista deja de exponer
        // apellido_p (ideal futuro), el beforeAll empieza a devolver [] y los
        // tests se skipean naturalmente — correcto, la fuga ya no existe.
        const url = `${SUPABASE_URL}/rest/v1/proveedores_publicos`
            + `?select=id,nombre,apellido_p,apellido_m,nombre_publico`
            + `&nombre_publico=is.null`
            + `&apellido_p=not.is.null`
            + `&nombre=not.is.null`
            + `&limit=3`;
        const resp = await request.get(url, {
            headers: {
                apikey: SUPABASE_ANON!,
                Authorization: `Bearer ${SUPABASE_ANON}`,
            },
        });
        expect(resp.ok(), `GET proveedores_publicos retornó ${resp.status()}`).toBe(true);
        const data = (await resp.json()) as Array<{
            id: string; nombre: string | null;
            apellido_p: string | null; apellido_m: string | null;
        }>;
        positivos = data
            .filter((p) =>
                p.id && p.nombre && p.apellido_p
                && p.nombre.trim().length > 1
                && p.apellido_p.trim().length > 1,
            )
            .map((p) => ({
                proveedor_id: p.id,
                nombre: p.nombre!.trim(),
                apellido_p: p.apellido_p!.trim(),
                apellido_m: p.apellido_m?.trim() ?? null,
                inicial: p.apellido_p!.trim().slice(0, 1).toUpperCase() + '.',
            }));
        test.skip(
            positivos.length === 0,
            'Positivo-conocido NO disponible: ningún proveedor aprobado sin nombre_publico tiene nombre + apellido_p no triviales en este entorno.',
        );
    });

    test('[PII-REST-01] buscar_servicios RPC (anon) no devuelve apellido_p literal en ninguna columna', async ({ request }) => {
        const url = `${SUPABASE_URL}/rest/v1/rpc/buscar_servicios`;
        const resp = await request.post(url, {
            headers: {
                apikey: SUPABASE_ANON!,
                Authorization: `Bearer ${SUPABASE_ANON}`,
                'Content-Type': 'application/json',
            },
            data: { p_limit: 1000 },
        });
        expect(resp.ok(), `RPC buscar_servicios devolvió ${resp.status()}`).toBe(true);
        const bodyText = await resp.text();

        // Positivo: la response devuelve ALGO (no array vacío).
        const parsed = JSON.parse(bodyText) as Array<Record<string, unknown>>;
        expect(parsed.length, 'RPC devolvió 0 servicios — positivo-conocido rompió.').toBeGreaterThan(0);

        // Negativo: cero apellidos legales de proveedores sin nombre_publico.
        for (const p of positivos) {
            // Buscamos el apellido como palabra EN CUALQUIER LADO del response
            // JSON serializado. Si aparece, la RPC filtró PII a nivel red.
            const regex = new RegExp(`\\b${escapeRegex(p.apellido_p)}\\b`, 'i');
            expect(
                bodyText,
                `Fuga PII en buscar_servicios: apellido legal "${p.apellido_p}" `
                + `de proveedor ${p.proveedor_id} (nombre_publico=null) aparece `
                + `en response REST. Esperado: solo "${p.nombre} ${p.inicial}" o nombre_publico.`,
            ).not.toMatch(regex);
        }
    });

    test('[PII-REST-02] buscar_servicios no permite búsqueda por texto apellido', async ({ request }) => {
        const p = positivos[0];
        const url = `${SUPABASE_URL}/rest/v1/rpc/buscar_servicios`;
        const resp = await request.post(url, {
            headers: {
                apikey: SUPABASE_ANON!,
                Authorization: `Bearer ${SUPABASE_ANON}`,
                'Content-Type': 'application/json',
            },
            data: { p_limit: 100, p_texto: p.apellido_p },
        });
        expect(resp.ok(), `RPC con p_texto apellido devolvió ${resp.status()}`).toBe(true);
        const parsed = JSON.parse(await resp.text()) as Array<{ proveedor_id: string }>;
        // Puede devolver OTROS servicios cuyo titulo/descripcion contenga la
        // palabra (es palabra del idioma como "Fierro" o "Morel" podrían
        // aparecer en texto libre) — solo verificamos que NUESTRO proveedor
        // conocido NO aparece por su apellido legal.
        const includes = parsed.some((r) => r.proveedor_id === p.proveedor_id);
        expect(
            includes,
            `Búsqueda por texto "${p.apellido_p}" (apellido legal) devolvió al `
            + `proveedor ${p.proveedor_id} — la RPC está matcheando por apellido_p.`,
        ).toBe(false);
    });
});

function escapeRegex(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
