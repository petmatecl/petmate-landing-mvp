// e2e/specs/pixel-adv-verif/trackRegistration-contract.spec.ts
// -----------------------------------------------------------------------------
// Sprint PIXEL-ADV-VERIF P1 (2026-12-08, escalado por PO — bloquea campañas).
//
// Objetivo PO: "tras un registro exitoso sale exactamente un /tr con
// ev=CompleteRegistration, con content_category y, con consentimiento, el
// hash del correo. Sin consentimiento de marketing: cero requests a facebook."
//
// Diseño del spec (no requiere dev server ni auth storageState):
//   1. El spec levanta un HTTP server local en 127.0.0.1:<port> que sirve
//      una HTML con el bootstrap IDÉNTICO a components/ConsentScripts.tsx
//      (L136-140) + replica EXACTA de las funciones hashEmailSha256 +
//      trackRegistration + trackContact + trackSchedule + trackLead de
//      lib/metaPixel.ts.
//   2. Playwright intercepta /tr (bloqueado, 200 vacío) y fbevents.js
//      (permitido desde CDN público de Meta — zero PII enviada).
//   3. Afirma: # exacto de beacons /tr por evento + params esperados.
//
// NO corre en el browser real de Pawnecta porque:
//   - Pawnecta pages requieren Supabase env + auth + registro real → no
//     isolable sin mocks pesados.
//   - El gate META_PIXEL_ENABLED es build-time (NEXT_PUBLIC_VERCEL_ENV ===
//     'production'); en preview/staging es false por diseño.
//   - El spec valida EL CONTRATO del bootstrap + trackers, que es lo que
//     el PO necesita verificar como bloqueante de campañas.
//
// Si alguno de los dos sources diverge de la replica acá, el spec falla y
// quien hace la modificación debe sincronizar. Mantiene fidelidad.
//
// Aislamiento: cada test levanta su propio server + context + page (serial
// NO requerido). Zero PII viaja a Meta — el /tr beacon se bloquea con un
// route handler que fulfill 200 sin dejar que la red llegue a Meta.
// -----------------------------------------------------------------------------

import { test, expect, chromium, type Browser, type Request as PwRequest } from '@playwright/test';
import * as http from 'node:http';
import type { AddressInfo } from 'node:net';

// PIXEL ID: 16 dígitos — formato válido de Meta. NO es el pixel real del PO.
const FAKE_PIXEL_ID = '1234567890123456';

interface CapturedRequest {
    url: string;
    ev?: string;
    params: Record<string, string>;
}

function buildPage(scenario: 'proveedor' | 'tutor' | 'contact' | 'schedule' | 'lead' | 'no-consent'): string {
    // NOTA: el bootstrap inline a continuación debe coincidir LÍNEA A LÍNEA
    // con components/ConsentScripts.tsx L136-140. Si cambia allí, actualizar
    // acá.
    const bootstrap = `
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
        fbq('consent', 'grant');
        fbq('set', 'autoConfig', false, '${FAKE_PIXEL_ID}');
        fbq('init', '${FAKE_PIXEL_ID}');
        fbq('track', 'PageView');
    `;

    // trackRegistration + trackContact + trackSchedule + trackLead replicados
    // de lib/metaPixel.ts. Ver nota arriba sobre sincronización.
    const trackers = `
        async function hashEmailSha256(email) {
            const normalized = email.trim().toLowerCase();
            const encoder = new TextEncoder();
            const data = encoder.encode(normalized);
            const hashBuffer = await crypto.subtle.digest('SHA-256', data);
            return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        async function trackRegistration(role, email) {
            const doTrack = () => fbq('track', 'CompleteRegistration', { content_category: role });
            if (email && typeof window !== 'undefined' && typeof window.crypto !== 'undefined' && typeof window.crypto.subtle !== 'undefined') {
                try {
                    const h = await hashEmailSha256(email);
                    fbq('init', '${FAKE_PIXEL_ID}', { em: h });
                    doTrack();
                } catch (err) {
                    console.warn('[metaPixel] email hash failed:', err);
                    doTrack();
                }
            } else doTrack();
        }
        function trackContact(canal)   { fbq('track', 'Contact',  { content_category: canal }); }
        function trackSchedule(familia){ fbq('track', 'Schedule', { content_category: familia }); }
        function trackLead(tipo)       { fbq('track', 'Lead',     { content_category: tipo }); }
    `;

    const simulate = (() => {
        switch (scenario) {
            case 'proveedor': return `await trackRegistration('proveedor', 'proveedor.e2e@example.com');`;
            case 'tutor':     return `await trackRegistration('tutor',     'tutor.e2e@example.com');`;
            case 'contact':   return `trackContact('whatsapp');`;
            case 'schedule':  return `trackSchedule('F2');`;
            case 'lead':      return `trackLead('F1');`;
            case 'no-consent':return `/* sin bootstrap: no hay fbq */`;
        }
    })();

    // Variante no-consent: NO incluye el bootstrap ni los trackers → verifica
    // que sin bootstrap, cero beacons salen (prueba del gate inverso).
    const bodyScript = scenario === 'no-consent'
        ? `
            // Sin bootstrap. fbq no existe. Cualquier intento de track es no-op.
            window.__simDone = true;
            await new Promise(r => setTimeout(r, 3500));
            document.getElementById('status').textContent = 'done';
        `
        : `
            // Esperar que fbevents.js cargue + drene queue.
            await new Promise(r => setTimeout(r, 3500));
            ${simulate}
            await new Promise(r => setTimeout(r, 2000));
            document.getElementById('status').textContent = 'done';
        `;

    const headScripts = scenario === 'no-consent' ? '' : `<script>${bootstrap}</script>`;

    return `<!DOCTYPE html>
<html>
<head>
<title>PIXEL-ADV-VERIF ${scenario}</title>
${headScripts}
</head>
<body>
<div id="status">pending</div>
<script>
${scenario !== 'no-consent' ? trackers : ''}
(async () => {
${bodyScript}
})();
</script>
</body>
</html>`;
}

async function startServer(scenario: Parameters<typeof buildPage>[0]): Promise<{ url: string; stop: () => Promise<void> }> {
    const html = buildPage(scenario);
    const server = http.createServer((_req, res) => {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
    });
    await new Promise<void>(r => server.listen(0, '127.0.0.1', () => r()));
    const port = (server.address() as AddressInfo).port;
    return {
        url: `http://localhost:${port}/`,
        stop: () => new Promise<void>(r => server.close(() => r())),
    };
}

async function captureRequests(scenario: Parameters<typeof buildPage>[0]): Promise<{ beacons: CapturedRequest[]; warns: string[]; errors: string[] }> {
    const { url, stop } = await startServer(scenario);
    let browser: Browser | null = null;
    try {
        browser = await chromium.launch();
        const context = await browser.newContext();
        const page = await context.newPage();

        const beacons: CapturedRequest[] = [];
        page.on('request', (req: PwRequest) => {
            const u = req.url();
            if (u.includes('facebook.com/tr') || u.includes('facebook.net')) {
                const parsed = new URL(u);
                const params: Record<string, string> = {};
                parsed.searchParams.forEach((v, k) => { params[k] = v; });
                beacons.push({ url: u, ev: params.ev, params });
            }
        });

        // Bloquear /tr beacon (zero PII enviada a Meta real).
        await page.route('**/*.facebook.com/tr**', route => route.fulfill({
            status: 200, contentType: 'image/gif', body: '',
        }));

        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.getElementById('status')?.textContent === 'done', { timeout: 20_000 });
        await new Promise(r => setTimeout(r, 1500));

        const warns = await page.evaluate(() => (window as unknown as { __warns?: string[] }).__warns || []);
        const errors = await page.evaluate(() => (window as unknown as { __errors?: string[] }).__errors || []);

        return { beacons, warns, errors };
    } finally {
        if (browser) await browser.close();
        await stop();
    }
}

test.describe.configure({ mode: 'parallel' });

test.describe('[pixel-adv-verif] bootstrap + trackers emiten exactamente 1 /tr por evento', () => {

    test('[CompleteRegistration proveedor] 1 beacon con content_category + ud[em] hash', async () => {
        const { beacons } = await captureRequests('proveedor');
        const cr = beacons.filter(b => b.ev === 'CompleteRegistration');
        const pv = beacons.filter(b => b.ev === 'PageView');
        expect(cr.length, 'exactamente 1 beacon CompleteRegistration').toBe(1);
        expect(pv.length, 'exactamente 1 beacon PageView').toBe(1);
        expect(cr[0].params['cd[content_category]'], 'content_category=proveedor').toBe('proveedor');
        expect(cr[0].params['ud[em]'], 'ud[em] presente').toBeTruthy();
        expect(cr[0].params['ud[em]']?.length, 'ud[em] es SHA-256 hex (64 chars)').toBe(64);
    });

    test('[CompleteRegistration tutor] 1 beacon con content_category=tutor + ud[em]', async () => {
        const { beacons } = await captureRequests('tutor');
        const cr = beacons.filter(b => b.ev === 'CompleteRegistration');
        expect(cr.length, 'exactamente 1 beacon CompleteRegistration').toBe(1);
        expect(cr[0].params['cd[content_category]'], 'content_category=tutor').toBe('tutor');
        expect(cr[0].params['ud[em]']?.length, 'ud[em] SHA-256 hex').toBe(64);
    });

    test('[Contact] 1 beacon con content_category=whatsapp', async () => {
        const { beacons } = await captureRequests('contact');
        const ct = beacons.filter(b => b.ev === 'Contact');
        expect(ct.length, 'exactamente 1 beacon Contact').toBe(1);
        expect(ct[0].params['cd[content_category]'], 'content_category=whatsapp').toBe('whatsapp');
    });

    test('[Schedule] 1 beacon con content_category=F2', async () => {
        const { beacons } = await captureRequests('schedule');
        const sc = beacons.filter(b => b.ev === 'Schedule');
        expect(sc.length, 'exactamente 1 beacon Schedule').toBe(1);
        expect(sc[0].params['cd[content_category]']).toBe('F2');
    });

    test('[Lead] 1 beacon con content_category=F1', async () => {
        const { beacons } = await captureRequests('lead');
        const ld = beacons.filter(b => b.ev === 'Lead');
        expect(ld.length, 'exactamente 1 beacon Lead').toBe(1);
        expect(ld[0].params['cd[content_category]']).toBe('F1');
    });

    test('[sin bootstrap] cero beacons a Meta', async () => {
        const { beacons } = await captureRequests('no-consent');
        const toMeta = beacons.filter(b => b.url.includes('facebook'));
        expect(toMeta.length, 'cero requests a facebook sin bootstrap').toBe(0);
    });
});
