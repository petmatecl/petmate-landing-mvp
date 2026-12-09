// playwright.config.ts
// ---------------------------------------------------------------------------
// Configuracion de e2e para Pawnecta — apunta EXCLUSIVAMENTE a staging o
// previews del team Vercel.
//
// Guardas anti-prod: los helpers assertBaseUrlIsNotProd() y assertBypass()
// throwean al arranque si algo huele mal (baseURL con host de prod, o
// PLAYWRIGHT_BYPASS vacio). Ejecucion contra prod requeriria comentar/
// borrar estas guardas explicitamente — imposible por accidente.
//
// PR0 sprint PRODUCTO-1 (2026-07-31): el guard vive en e2e/setup/guard.ts
// con test unitario (npx tsx e2e/setup/guard.test.ts). Antes era una
// función local acá que usaba whitelist de substrings ("git-staging",
// "staging", temporalmente "git-next15"). El patrón nuevo es deny-list:
// rechaza hosts prod explícitos + acepta cualquier `*-petmatecls-projects
// .vercel.app` (staging + cualquier preview de rama). Cero mantenimiento
// por-rama; misma protección estricta contra correr contra prod.
//
// Auth: setup project autentica una vez, guarda storageState en
// e2e/.auth/admin.json, y el resto de tests lo reusan. .auth/ y .env.test
// estan gitignoreados.
//
// Correr: `npm run test:e2e` (headless). `npm run test:e2e:ui` (interactivo).
// ---------------------------------------------------------------------------
import { defineConfig, devices } from '@playwright/test';
import { config as loadEnv } from 'dotenv';
import path from 'path';
import { assertBaseUrlIsNotProd } from './e2e/setup/guard';

// Carga .env.test desde e2e/. NO usa .env de la app — separacion explicita.
loadEnv({ path: path.resolve(__dirname, 'e2e/.env.test') });

// URL de staging por default. Sobreescribible por PLAYWRIGHT_BASE_URL, pero
// las guardas debajo bloquean cualquier apunte a prod.
const STAGING_URL = 'https://pawnecta-landing-mvp-git-staging-petmatecls-projects.vercel.app';
const baseURL = process.env.PLAYWRIGHT_BASE_URL || STAGING_URL;

// Guarda 2: PLAYWRIGHT_BYPASS (bypass de Vercel protection) requerido.
// Sin esto, Vercel bloquea el request con auth prompt y los tests fallan
// con un mensaje confuso — mejor throwear en la config.
function assertBypass(): string {
    const bypass = process.env.PLAYWRIGHT_BYPASS;
    if (!bypass || bypass.trim().length === 0) {
        throw new Error(
            `[playwright.config] PLAYWRIGHT_BYPASS no seteado. ` +
            `Necesitas el x-vercel-protection-bypass token para acceder a staging. ` +
            `Copialo desde el dashboard de Vercel (project → Settings → Deployment Protection) ` +
            `y agregalo a e2e/.env.test como PLAYWRIGHT_BYPASS=<token>.`
        );
    }
    if (bypass === 'cambiame') {
        throw new Error(
            `[playwright.config] PLAYWRIGHT_BYPASS todavía tiene el valor placeholder ("cambiame") ` +
            `del template. Copiá el template a e2e/.env.test y reemplazá los valores por los reales.`
        );
    }
    return bypass;
}

// Guarda 3: credenciales de auth deben estar seteadas y NO ser placeholders.
// El chequeo aquí ahorra un timeout de 60s del setup si Aldo olvidó rellenar.
function assertCredencialesReales(): void {
    const email = process.env.E2E_STAGING_EMAIL;
    const password = process.env.E2E_STAGING_PASSWORD;
    if (!email || !password) {
        throw new Error(
            `[playwright.config] E2E_STAGING_EMAIL o E2E_STAGING_PASSWORD no seteados en e2e/.env.test.`
        );
    }
    if (email === 'usuario@ejemplo.cl' || password === 'cambiame') {
        throw new Error(
            `[playwright.config] E2E_STAGING_EMAIL / E2E_STAGING_PASSWORD tienen los valores placeholder ` +
            `del template. Reemplazalos por las credenciales reales del usuario staging antes de correr la suite.`
        );
    }
    const anonKey = process.env.E2E_SUPABASE_ANON_KEY;
    if (!anonKey || anonKey === 'cambiame') {
        throw new Error(
            `[playwright.config] E2E_SUPABASE_ANON_KEY no está seteado (o sigue con placeholder "cambiame"). ` +
            `Copiá el anon key del proyecto Supabase staging desde Vercel dashboard → project → ` +
            `Settings → Environment Variables → NEXT_PUBLIC_SUPABASE_ANON_KEY (o Supabase dashboard → ` +
            `Project Settings → API → Project API keys → anon public).`
        );
    }
    // Credenciales del tutor (F2-3-E): opcionales — si no están seteadas, la
    // suite del tutor se skipea con mensaje claro. Solo verificamos que no
    // queden en el placeholder cuando la env var existe.
    const tutorEmail = process.env.E2E_STAGING_TUTOR_EMAIL;
    const tutorPassword = process.env.E2E_STAGING_TUTOR_PASSWORD;
    if (tutorEmail && (tutorEmail === 'camila@ejemplo.cl' || tutorPassword === 'cambiame')) {
        throw new Error(
            `[playwright.config] E2E_STAGING_TUTOR_EMAIL / E2E_STAGING_TUTOR_PASSWORD tienen valores ` +
            `placeholder del template. Rellenalos con las credenciales reales de Camila (tutora pura staging) ` +
            `o borralos si no vas a correr los specs de F2-3.`
        );
    }
}

assertBaseUrlIsNotProd(baseURL);
// El token se valida acá y se lee en authenticate.ts + endpointUrl() como
// query param en la URL. Ya no se pasa como header persistente (ver comentario
// del bloque `use` abajo).
assertBypass();
assertCredencialesReales();

export default defineConfig({
    testDir: './e2e',
    // Skip archivos que no son specs (setup, fixtures, README, .env, etc).
    testMatch: /.*\.spec\.ts$/,
    // Timeout generoso: staging Vercel puede ser mas lento que prod (cold
    // starts frecuentes, deploys en paralelo). 60s por test antes de fail.
    timeout: 60_000,
    expect: {
        timeout: 10_000,
    },
    // fullyParallel true = tests dentro de un file corren en paralelo. Los
    // tests que muten estado del mismo servicio deben usar test.describe.serial().
    fullyParallel: true,
    // Fail rapido en CI si tests estan flakeando por bugs de codigo (evita
    // que un test se pase por retry). En local, 1 retry por tolerancia a
    // hiccups de red hacia staging.
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 0 : 1,
    workers: process.env.CI ? 2 : undefined,
    // Reporter: HTML + list. HTML se guarda en e2e/.report (gitignored) y se
    // sirve con `npm run test:e2e:report`.
    reporter: [
        ['list'],
        ['html', { outputFolder: 'e2e/.report', open: 'never' }],
    ],
    use: {
        baseURL,
        // Bypass del Vercel Deployment Protection — patrón query en URL.
        //
        // HISTÓRICO (removido 2026-07-30): antes usábamos `extraHTTPHeaders`
        // global con `x-vercel-protection-bypass` + `x-vercel-set-bypass-cookie:
        // 'true'` para que Vercel emitiera la cookie `_vercel_jwt` y la sesión
        // persistiera sin depender del header. Ese patrón dejó de funcionar en
        // las últimas horas del 2026-07-30: Vercel hace ahora un strict
        // handshake — si el header está presente en la request, siempre
        // responde 307 al mismo URL esperando que la próxima venga solo con
        // la cookie. Como Playwright reenvía `extraHTTPHeaders` en cada
        // redirect, entra en loop infinito (ERR_TOO_MANY_REDIRECTS).
        // Verificado empíricamente con curl -L en preview next15 y en staging
        // (mismo síntoma en ambos).
        //
        // ACTUAL: cero header persistente. El bypass se pasa como query param
        // en la URL del PRIMER navigate:
        //   - Setups (`authenticate.ts:33-37`): construye
        //     `/login?x-vercel-protection-bypass=<token>&x-vercel-set-bypass-cookie=samesitenone`
        //     — Vercel valida, emite Set-Cookie: _vercel_jwt=..., y redirige
        //     a la URL limpia. El browser context de Playwright persiste la
        //     cookie; el resto del setup + specs navegan sin query.
        //   - API tests (specs/f2-recordatorios-cron/all.spec.ts): usan el
        //     helper `endpointUrl()` de e2e/fixtures/cron-recordatorio.ts que
        //     agrega el query bypass a cada URL de endpoint. Vercel hace el
        //     handshake once, la cookie se aplica dentro del `request.newContext`,
        //     y el segundo hop llega al endpoint sin header ni query.
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        // Timezone y locale forzados a Chile — matchea el runtime de la app
        // (formatFecha con Intl TZ Chile). Sin esto, los checks de "hoy" o
        // rangos de fechas podrian drifear por TZ del sistema.
        timezoneId: 'America/Santiago',
        locale: 'es-CL',
    },
    // Setup projects corren primero y generan storageStates. Cada rol
    // (proveedor, tutor) tiene su propio setup + project chromium con su
    // storageState. Los specs que necesitan un rol especifico declaran su
    // project via testMatch en la definicion abajo.
    //
    // Convencion de project name:
    //   * "setup"          → auth como proveedor (E2E_STAGING_EMAIL/PASSWORD).
    //   * "chromium"       → specs por default (F2-2B: editor de servicio).
    //   * "setup-tutor"    → auth como tutor puro (E2E_STAGING_TUTOR_*).
    //   * "chromium-tutor" → specs que corren como tutor (F2-3: reserva +
    //                        cancelacion desde /mis-solicitudes).
    projects: [
        {
            name: 'setup',
            testMatch: /setup[\\/]auth\.setup\.ts$/,
        },
        {
            name: 'setup-tutor',
            testMatch: /setup[\\/]auth-tutor\.setup\.ts$/,
        },
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                storageState: 'e2e/.auth/proveedor.json',
            },
            dependencies: ['setup'],
            // Specs default corren como proveedor, EXCEPTO los de f2-3 (tutor)
            // y los de f2-recordatorios-cron (API tests, project propio abajo).
            // Nota: zonab-1 corre bajo este project (proveedor con rol admin).
            // error-audit/c5-* (c5-perfil, c5-l92) tienen partes tutor+mobile
            // que corren bajo `chromium-tutor-mobile` (project nuevo, ver abajo).
            // El resto de error-audit (c2-c1, c3, c4) sigue en chromium (admin).
            // Sprint tipo-b lote 2 (2026-09-09) — specs tipo-b con "tutor" en
            // el filename se ruteani a chromium-tutor (surface tutor: /favoritos,
            // /usuario). Lote 1 (`lote-1-proveedor-dashboard.spec.ts`) sigue
            // acá porque tiene "proveedor" en el filename.
            testIgnore: /specs[\\/](f2-3|f2-recordatorios-cron|producto-2|conviene|visual|visits-doble|chat-open-error|incidente-usuario-fix|share-mobile|nav-mensajes|pii-chat-nombre|pixel-adv-verif)[\\/]|specs[\\/]error-audit[\\/]c5-.*\.spec\.ts$|specs[\\/]tipo-b[\\/].*tutor.*\.spec\.ts$/,
        },
        {
            name: 'chromium-tutor',
            use: {
                ...devices['Desktop Chrome'],
                storageState: 'e2e/.auth/tutor.json',
            },
            dependencies: ['setup-tutor'],
            // Solo specs del tutor: F2-3 (reserva + cancelacion) + tipo-b
            // lote 2+ (dashboard tutor, favoritos). Convención: specs tipo-b
            // que ejercen surface tutor deben tener "tutor" en el filename
            // (ej. `lote-2-tutor-panel.spec.ts`). Auth-tutor dispara si
            // matchea; sin specs matcheados, el setup-tutor es no-op eficaz.
            // Sprint conviene Paso 0 (2026-09-11) — specs de diagnóstico
            // bajo /specs/conviene/ corren como tutor puro (Camila). Ver
            // e2e/specs/conviene/estado-actual.spec.ts para detalle del
            // criterio de rol.
            testMatch: /specs[\\/](f2-3|producto-2|conviene|chat-open-error|incidente-usuario-fix)[\\/].*\.spec\.ts$|specs[\\/]tipo-b[\\/].*tutor.*\.spec\.ts$/,
        },
        {
            // Sprint e2e-error-audit-2 (2026-09-08) — project nuevo para specs
            // que necesitan viewport mobile + storageState de tutor. Los c5-*
            // de error-audit ejercen la superficie tutor en `/usuario/mascotas`
            // donde el avatar-upload trigger y el badge "Usuario Verificado"
            // son `md:hidden` (mobile-only por diseño). Sin viewport mobile los
            // elementos no rendean y los tests no pueden verificarlos.
            //
            // Decisión PO 2026-09-08: crear project separado (en lugar de
            // ampliar testMatch de chromium-tutor con viewport override) porque
            // el mobile va a reutilizarse en más specs futuros del tutor.
            //
            // Pixel 5: 393x851, dpr 2.75, mobile chrome — matchea el rango de
            // dispositivos donde el avatar se renderea (< 768px = tailwind md
            // breakpoint).
            name: 'chromium-tutor-mobile',
            use: {
                ...devices['Pixel 5'],
                storageState: 'e2e/.auth/tutor.json',
            },
            dependencies: ['setup-tutor'],
            testMatch: /specs[\\/]error-audit[\\/]c5-.*\.spec\.ts$/,
        },
        {
            // Suite API del tren Recordatorios (R6). No usa browser — todos
            // los tests golpean el endpoint con `request.newContext`. Depende
            // de AMBOS setups porque los helpers necesitan getProveedorId +
            // getTutorId. La storageState del proveedor va acá por default
            // (los tests igual usan `request`, no `page`).
            name: 'chromium-cron',
            use: {
                ...devices['Desktop Chrome'],
                storageState: 'e2e/.auth/proveedor.json',
            },
            dependencies: ['setup', 'setup-tutor'],
            testMatch: /specs[\\/]f2-recordatorios-cron[\\/].*\.spec\.ts$/,
        },
        {
            // Sprint bloque-g G-3 seed (2026-09-15) — visual regression para
            // BUTTON-CANON incremental. Spec único e2e/specs/visual/
            // paginas-clave.spec.ts con 14 snapshots (7 páginas × 2 viewports).
            //
            // storageState por default: proveedor. El spec usa test.use()
            // por describe para overridear con storageState vacío (público)
            // o tutor (mis-reservas).
            //
            // dependencies: setup + setup-tutor — ambos storageStates deben
            // existir antes de que corra este project.
            //
            // Base images: e2e/specs/visual/paginas-clave.spec.ts-snapshots/
            // generadas por CI runner Linux vía workflow_dispatch de
            // .github/workflows/visual-update-snapshots.yml. NO regenerar
            // desde Windows local (fuentes distintas → diff spurio).
            name: 'visual',
            use: {
                ...devices['Desktop Chrome'],
                storageState: 'e2e/.auth/proveedor.json',
            },
            dependencies: ['setup', 'setup-tutor'],
            testMatch: /specs[\\/]visual[\\/].*\.spec\.ts$/,
        },
        {
            // Sprint vistas-doble (2026-09-17) — spec de idempotencia del
            // contador de visitas (registrar_visita idempotente por
            // (visitor_hash, día); el legacy incrementar_vistas fue
            // eliminado en este mismo sprint). Corre anónimo (storageState
            // vacío overrideado por spec via test.use).
            name: 'visits-doble',
            use: {
                ...devices['Desktop Chrome'],
                // storageState default es proveedor.json; el spec overridea
                // a vacío para simular visitante sin sesión (caso real del
                // catálogo público). Cero deps de setup.
                storageState: 'e2e/.auth/proveedor.json',
            },
            dependencies: ['setup'],
            testMatch: /specs[\\/]visits-doble[\\/].*\.spec\.ts$/,
        },
        {
            // Sprint share-mobile (2026-11-12) — spec de presencia del
            // botón Compartir en mobile. Viewport Pixel 5 + storageState
            // vacío (visitante anónimo, caso de uso real del link
            // compartido). Sin dependencias de setup — no requiere login.
            name: 'share-mobile',
            use: {
                ...devices['Pixel 5'],
                storageState: { cookies: [], origins: [] },
            },
            testMatch: /specs[\\/]share-mobile[\\/].*\.spec\.ts$/,
        },
        {
            // Sprint pii-nombre-publico (2026-11-17) — guardia P8 sobre las
            // 4 superficies públicas que renderizan el nombre del proveedor.
            // Falla loud si el apellido legal se filtra al HTML público, o
            // si un proveedor con nombre aparece como "Proveedor" fallback.
            // Desktop Chrome + storageState vacío (visitante anónimo, caso
            // real de user que llega del buscador). Cero deps de setup.
            name: 'pii-nombre-publico',
            use: {
                ...devices['Desktop Chrome'],
                storageState: { cookies: [], origins: [] },
            },
            testMatch: /specs[\\/]pii-nombre-publico[\\/].*\.spec\.ts$/,
        },
        {
            // Sprint NAV-MENSAJES (2026-11-18) — spec P8 del acceso a
            // /mensajes desde el desplegable del header (desktop + mobile).
            // storageState overrideado por test.use dentro del spec: T1
            // anónimo, T2 tutor, T3-T5 proveedor. Depende de ambos setups
            // para que las 2 storage states existan cuando los tests corran.
            name: 'nav-mensajes',
            use: {
                ...devices['Desktop Chrome'],
                storageState: 'e2e/.auth/proveedor.json',
            },
            dependencies: ['setup', 'setup-tutor'],
            testMatch: /specs[\\/]nav-mensajes[\\/].*\.spec\.ts$/,
        },
        {
            // Sprint pii-chat-nombre (2026-11-19) — guardia P8 sobre las
            // superficies AUTENTICADAS que mostraban apellido completo:
            // /mensajes (chat lista + header) y /favoritos tab Proveedores.
            // storageState tutor (Camila) overrideado adentro del spec vía
            // test.use. Depende del setup-tutor para que el storage exista
            // cuando corran los tests.
            name: 'pii-chat-nombre',
            use: {
                ...devices['Desktop Chrome'],
                storageState: 'e2e/.auth/tutor.json',
            },
            // Ambos setups para que `proveedor.json` y `tutor.json` existan
            // cuando el spec hace `test.use({ storageState: proveedor.json })`
            // en el describe "proveedor view" (AUTH-PII-03).
            dependencies: ['setup', 'setup-tutor'],
            testMatch: /specs[\\/]pii-chat-nombre[\\/].*\.spec\.ts$/,
        },
        {
            // Sprint bloque-i I-1 (2026-09-17) — spec canario del CI.
            // Cero dependencies (no setup, no auth, no navegación). El spec
            // solo throwea con `expect(false).toBe(true)`. El workflow
            // `.github/workflows/ci-canario.yml` invierte la lógica: espera
            // exit != 0. Si Playwright retorna 0, abre issue "CI ciego".
            name: 'canario',
            use: {
                ...devices['Desktop Chrome'],
            },
            testMatch: /specs[\\/]ci-canario[\\/].*\.spec\.ts$/,
        },
        {
            // Sprint PIXEL-ADV-VERIF P1 (2026-12-08) — spec self-contained
            // que levanta HTTP server local + bootstrap idéntico a
            // components/ConsentScripts.tsx + réplica de trackers de
            // lib/metaPixel.ts. No requiere auth storageState porque la
            // página servida es estática — zero PII a Meta real (se
            // intercepta /tr y se bloquea con fulfill 200 vacío).
            name: 'chromium-pixel-adv-verif',
            use: {
                ...devices['Desktop Chrome'],
            },
            testMatch: /specs[\\/]pixel-adv-verif[\\/].*\.spec\.ts$/,
        },
    ],
});
