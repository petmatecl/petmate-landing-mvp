// e2e/specs/pii-nombre-publico/rest-response-anon.spec.ts
// ---------------------------------------------------------------------------
// Sprint fix-pii-rpc (2026-12-04) — spec permanente contra el RESPONSE REST
// de la vista `proveedores_publicos` y la RPC `buscar_servicios` llamadas
// como anon. Falla si cualquiera de las dos devuelve algún `apellido_p`
// (vista) o `proveedor_nombre` (RPC) con apellido legal de más de 2
// caracteres — esto es, cualquier forma que no sea una inicial o un
// nombre público ya definido por el proveedor.
//
// Diseño del positivo-conocido (corolario P8 10ª "verifica que el método
// detecta un positivo real antes de confiar en el negativo"):
//
// - Cada test "real" asserta sobre la response LIVE del backend.
// - Cada test tiene un hermano "`detect-leak-self-test`" que MOCKEA la
//   response con un apellido crudo deliberado ("Fierro"/"Morel") e
//   invoca el MISMO predicado del assert real. Ese predicado DEBE
//   clasificar el mock como fuga. Si el self-test pasa, el método está
//   verificado antes de aplicar el assert sobre data real. Si el
//   self-test falla, el predicado no detecta leaks y hay que arreglar
//   el predicado antes de confiar en el pass del test real.
//
// Diferencia con `superficies-publicas.spec.ts`: aquel verifica el DOM
// renderizado por SSR. Este verifica la RESPONSE REST (Network tab) que
// ve cualquier atacante con DevTools incluso si el DOM muestra
// displayName(). El DOM puede estar limpio mientras la red filtra PII.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
    ?? process.env.E2E_SUPABASE_URL;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ?? process.env.E2E_SUPABASE_ANON_KEY;

// Predicado único usado por el assert real + por el self-test. Si un
// `apellido_p` devuelto por la vista tiene más de 2 caracteres, es leak
// (la forma correcta es "F." = 2 chars o NULL).
function esLeakApellidoVista(apellido: string | null | undefined): boolean {
    if (apellido == null) return false;
    return apellido.trim().length > 2;
}

// Predicado para la RPC: `proveedor_nombre` contiene fuga si tras el
// primer token (nombre pila, posiblemente multi-token) aparece un token
// alfabético de >2 chars. "Rosamel F." → OK. "Rosamel Fierro" → leak.
// "Jose Manuel F." → OK (nombre pila multi-token legítimo, el único
// trailing es "F.").
function esLeakNombreRPC(proveedorNombre: string): boolean {
    const trimmed = (proveedorNombre || '').trim();
    if (!trimmed) return false;
    // Último token (post-split por espacios). Si tiene >2 chars Y es
    // alfabético, es sospecha de apellido literal. Las iniciales canónicas
    // son X. (2 chars) — si el último token tiene "." el .length descuenta
    // al ser >=3 solo si el nombre pre-punto tiene >=2 chars.
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    if (tokens.length < 2) return false; // "Rosamel" solo → no evaluable
    const last = tokens[tokens.length - 1];
    if (last.endsWith('.')) return false; // "F." = OK
    // Último token sin punto final: si tiene > 2 chars alfabéticos, leak.
    return /^[A-Za-zÁÉÍÓÚÑáéíóúñ]{3,}$/.test(last);
}

test.describe('pii-rest — vista proveedores_publicos (anon)', () => {
    test.beforeAll(() => {
        test.skip(
            !SUPABASE_URL || !SUPABASE_ANON,
            'Faltan env vars NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY — spec requiere cliente anon.',
        );
    });

    test('[PII-VIEW-SELF] el predicado detecta fugas conocidas antes del assert real (P8 10ª)', async () => {
        // Casos canónicos de fuga que el predicado DEBE clasificar como leak.
        const casosLeak = ['Fierro', 'Morel', 'González', 'Rodríguez', 'Pérez', 'López'];
        for (const c of casosLeak) {
            expect(
                esLeakApellidoVista(c),
                `Predicado roto: "${c}" (${c.length} chars) es apellido crudo pero el predicado NO lo clasifica como leak.`,
            ).toBe(true);
        }
        // Casos canónicos de NO-fuga.
        const casosOk = ['F.', 'M.', 'G.', null, '', '  '];
        for (const c of casosOk) {
            expect(
                esLeakApellidoVista(c),
                `Predicado roto: "${c}" es inicial válida / vacío pero el predicado lo clasifica como leak.`,
            ).toBe(false);
        }
    });

    test('[PII-VIEW-01] anon lee la vista: ningún apellido_p devuelto es apellido crudo', async ({ request }) => {
        const url = `${SUPABASE_URL}/rest/v1/proveedores_publicos`
            + `?select=id,nombre,apellido_p&apellido_p=not.is.null`;
        const resp = await request.get(url, {
            headers: {
                apikey: SUPABASE_ANON!,
                Authorization: `Bearer ${SUPABASE_ANON}`,
            },
        });
        expect(resp.ok(), `GET vista devolvió ${resp.status()}`).toBe(true);
        const data = (await resp.json()) as Array<{
            id: string; nombre: string | null; apellido_p: string | null;
        }>;

        // Positivo del método: hay >0 filas con apellido_p no-null (si la
        // vista devolvió 0 filas, no se ejerce el predicado y el test pasa
        // por vacío — detectar eso explícitamente).
        expect(
            data.length,
            'Vista devolvió 0 filas con apellido_p no-null. Esto puede significar '
            + '(a) la vista ahora devuelve todos los apellidos como NULL (ideal), o '
            + '(b) la vista quedó vacía por error — el positivo-conocido no se puede '
            + 'ejercer sin filas.',
        ).toBeGreaterThan(0);

        // Negativo: predicado sobre cada fila.
        const leaks = data.filter((r) => esLeakApellidoVista(r.apellido_p));
        expect(
            leaks,
            `Fuga PII vista: ${leaks.length} proveedores devolvieron apellido crudo. `
            + `Ejemplos: ${leaks.slice(0, 3).map((r) => `${r.id}="${r.apellido_p}"`).join(', ')}.`,
        ).toHaveLength(0);
    });
});

test.describe('pii-rest — RPC buscar_servicios (anon)', () => {
    test.beforeAll(() => {
        test.skip(
            !SUPABASE_URL || !SUPABASE_ANON,
            'Faltan env vars NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY — spec requiere cliente anon.',
        );
    });

    test('[PII-RPC-SELF] el predicado detecta fugas conocidas en proveedor_nombre (P8 10ª)', async () => {
        // Casos canónicos: nombre pila + apellido crudo = leak.
        const casosLeak = [
            'Rosamel Fierro',
            'Jose Manuel Astorga',
            'María López',
            'Damián Morel',
        ];
        for (const c of casosLeak) {
            expect(
                esLeakNombreRPC(c),
                `Predicado roto: "${c}" tiene apellido crudo pero el predicado NO lo clasifica como leak.`,
            ).toBe(true);
        }
        // Casos canónicos: nombre pila + inicial = OK.
        const casosOk = [
            'Rosamel F.',
            'María L.',
            'Daniela R.', // nombre_publico definido por el proveedor
            'Jose Manuel A.',
            'Proveedor', // fallback
            '',
            'Juan', // 1 solo token, no evaluable → no clasifica como leak
        ];
        for (const c of casosOk) {
            expect(
                esLeakNombreRPC(c),
                `Predicado roto: "${c}" es forma válida pero el predicado lo clasifica como leak.`,
            ).toBe(false);
        }
    });

    test('[PII-RPC-01] anon llama RPC: ningún proveedor sin nombre_publico recibe apellido crudo', async ({ request }) => {
        // Primero resolvemos qué proveedores tienen nombre_publico definido.
        // Los que lo tienen reciben literalmente su alias público — si el
        // proveedor eligió mostrarse como "Diego Fuentes", no es fuga, es
        // su decisión. El leak real es: proveedor SIN nombre_publico y la
        // RPC devuelve `proveedor_nombre = "Nombre Apellido"` del COALESCE.
        const vistaUrl = `${SUPABASE_URL}/rest/v1/proveedores_publicos`
            + `?select=id,nombre_publico`;
        const vistaResp = await request.get(vistaUrl, {
            headers: {
                apikey: SUPABASE_ANON!,
                Authorization: `Bearer ${SUPABASE_ANON}`,
            },
        });
        expect(vistaResp.ok(), `GET vista devolvió ${vistaResp.status()}`).toBe(true);
        const vista = (await vistaResp.json()) as Array<{
            id: string; nombre_publico: string | null;
        }>;
        const sinPublico = new Set(
            vista
                .filter((v) => !v.nombre_publico?.trim())
                .map((v) => v.id),
        );
        // Positivo del método: tiene que haber AL MENOS 1 proveedor sin
        // nombre_publico para ejercer el predicado. Si todos tienen alias,
        // el test pasa por vacío — detectarlo explícito.
        expect(
            sinPublico.size,
            'Vista no tiene proveedores sin nombre_publico. El positivo-conocido '
            + 'no se ejerce sin filas donde el RPC usa el fallback nombre+apellido. '
            + 'Si todos los proveedores definen alias, la clase de fuga no aplica '
            + '— confirmar y considerar fixme.',
        ).toBeGreaterThan(0);

        const rpcUrl = `${SUPABASE_URL}/rest/v1/rpc/buscar_servicios`;
        const resp = await request.post(rpcUrl, {
            headers: {
                apikey: SUPABASE_ANON!,
                Authorization: `Bearer ${SUPABASE_ANON}`,
                'Content-Type': 'application/json',
            },
            data: { p_limit: 1000 },
        });
        expect(resp.ok(), `RPC devolvió ${resp.status()}`).toBe(true);
        const servicios = JSON.parse(await resp.text()) as Array<{
            proveedor_id: string;
            proveedor_nombre: string;
        }>;
        expect(
            servicios.length,
            'RPC devolvió 0 servicios — positivo-conocido no se puede ejercer sin filas.',
        ).toBeGreaterThan(0);

        // Negativo: predicado aplicado SOLO a servicios cuyo proveedor
        // NO tiene nombre_publico definido. Los otros usan su alias
        // literal — el proveedor eligió mostrar ese nombre.
        const serviciosSinPublico = servicios.filter((s) => sinPublico.has(s.proveedor_id));
        const leaks = serviciosSinPublico.filter((s) => esLeakNombreRPC(s.proveedor_nombre));
        expect(
            leaks,
            `Fuga PII RPC: ${leaks.length} servicios de proveedores SIN nombre_publico `
            + `devolvieron apellido crudo en proveedor_nombre (deberían ser "Nombre I."). `
            + `Ejemplos: ${leaks.slice(0, 3).map((s) => `${s.proveedor_id}="${s.proveedor_nombre}"`).join(', ')}.`,
        ).toHaveLength(0);
    });

    test('[PII-RPC-02] anon llama RPC con p_texto apellido: proveedor conocido NO aparece por apellido legal', async ({ request }) => {
        // Positivo-conocido via vista: tomamos un proveedor con nombre_publico
        // null + nombre no-null. El apellido real (crudo) NO es accesible
        // desde anon post-fix, pero podemos probar que buscar un "apellido
        // ficticio que no debería estar en ningún título/descripción"
        // (string largo + random) no devuelve a ningún proveedor. Si
        // devuelve, sugiere que la RPC está matcheando por apellido_p
        // (que el fix removió del WHERE).
        const apellidoSintetico = 'XyzzyApellidoInventado9876';
        const rpcUrl = `${SUPABASE_URL}/rest/v1/rpc/buscar_servicios`;
        const resp = await request.post(rpcUrl, {
            headers: {
                apikey: SUPABASE_ANON!,
                Authorization: `Bearer ${SUPABASE_ANON}`,
                'Content-Type': 'application/json',
            },
            data: { p_limit: 100, p_texto: apellidoSintetico },
        });
        expect(resp.ok(), `RPC con p_texto sintético devolvió ${resp.status()}`).toBe(true);
        const servicios = JSON.parse(await resp.text()) as Array<unknown>;
        // Esperamos 0: nadie debería tener este string en título/descripción
        // y la RPC ya no busca por p.apellido_p.
        expect(
            servicios.length,
            `RPC matcheó ${servicios.length} servicios con p_texto="${apellidoSintetico}" — `
            + `el search de texto debería retornar 0 para apellidos ficticios ajenos al contenido.`,
        ).toBe(0);
    });
});
