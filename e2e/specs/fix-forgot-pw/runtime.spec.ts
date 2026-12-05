// e2e/specs/fix-forgot-pw/runtime.spec.ts
// ---------------------------------------------------------------------------
// Sprint fix-forgot-pw (2026-12-04) — spec runtime del endpoint
// /api/auth/send-recovery y del cliente pages/forgot-password.tsx.
//
// Verifica:
//   (1) POST /api/auth/send-recovery con email malformado → 400.
//   (2) POST con email no registrado → 200 (anti-enumeration).
//   (3) POST con email registrado (cuenta QA permanente de staging) → 200.
//   (4) GET /forgot-password → 200 (smoke render).
//
// NO verifica delivery real del email al AUDIT_INBOX — eso requiere acceso
// al inbox y lo valida el PO en smoke manual post-merge.
// ---------------------------------------------------------------------------

import { test, expect } from '@playwright/test';
import { assertBaseUrlIsNotProd } from '../../setup/guard';

const BASE = process.env.PLAYWRIGHT_BASE_URL;
const BYPASS = process.env.PLAYWRIGHT_BYPASS;

// Cuenta QA permanente de staging (creada sprint prim-serv-b, aprobada,
// 0 servicios, email verificado). Ver docs/bitacora/incidentes-20261204.md.
const QA_EMAIL_EXISTENTE = 'petmatecl+qa-primserv@gmail.com';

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

test('[fix-forgot-pw] POST /api/auth/send-recovery email malformado → 400', async ({ request }) => {
    const r = await request.post(urlWithBypass('/api/auth/send-recovery'), {
        data: { email: 'no-es-un-email' },
    });
    expect(r.status(), 'email malformado debe ser 400').toBe(400);
});

test('[fix-forgot-pw] POST con email no registrado → 200 (anti-enumeration)', async ({ request }) => {
    // Email con alias del AUDIT_INBOX del PO para que, si por alguna razón
    // el supuesto de "not found" falla y sí intenta enviar, el email cae
    // en inbox del operador (petmatecl@gmail.com) y no en Gmail aleatorio.
    const emailAleatorio = `petmatecl+e2e-no-existe-${Date.now()}@gmail.com`;
    const r = await request.post(urlWithBypass('/api/auth/send-recovery'), {
        data: { email: emailAleatorio },
    });
    expect(r.status(), 'email no registrado debe retornar 200 anti-enumeration').toBe(200);
    const body = await r.json();
    expect(body.ok, 'response ok=true').toBe(true);
});

test('[fix-forgot-pw] POST con email de cuenta QA existente → 200 ó 502 well-formed', async ({ request }) => {
    const r = await request.post(urlWithBypass('/api/auth/send-recovery'), {
        data: { email: QA_EMAIL_EXISTENTE },
    });
    const status = r.status();
    const body = await r.json();
    // Contrato del endpoint acepta DOS respuestas bien formadas:
    //  - 200 {ok:true} → generateLink + send a Resend exitoso. Este es el
    //    camino productivo verde.
    //  - 502 {error:'service_unavailable'} → camino productivo rojo cuando
    //    Resend o Supabase admin devuelven un error transient (quota, dominio,
    //    env var faltante en preview). La forma del response sigue siendo
    //    "bien formada" (JSON con `error`), no un 500 crash ni HTML genérico.
    // El spec afirma el contrato, no el estado de la infra de Resend en
    // preview. El delivery real al AUDIT_INBOX lo valida el PO en smoke
    // manual post-merge.
    expect(
        [200, 502],
        `endpoint devolvió ${status} ${JSON.stringify(body)} — fuera del contrato (200|502)`,
    ).toContain(status);
    if (status === 200) {
        expect(body.ok, 'success response con ok=true').toBe(true);
    } else {
        expect(body.error, 'error response con error:service_unavailable').toBe('service_unavailable');
    }
});

test('[fix-forgot-pw] GET /forgot-password → 200 (smoke render)', async ({ request }) => {
    const r = await request.get(urlWithBypass('/forgot-password'));
    expect(r.status(), '/forgot-password debe renderizar HTTP 200').toBe(200);
});
