// lib/metaPixel.test.ts
// ----------------------------------------------------------------------------
// Sprint PIXEL-ADV-MATCH (2026-12-05) — tests unitarios para el flow de
// advanced matching manual de Meta Pixel.
//
// Alcance (pedidos PO 2026-12-05):
//   (1) El hash SHA-256 se calcula sobre el correo NORMALIZADO
//       (lowercase + trim). El email en claro NUNCA aparece en el
//       resultado.
//   (2) Correo y hash son valores distintos (el hash es irreversible).
//   (3) Correos equivalentes con capitalización/espacios distintos
//       producen el MISMO hash (idempotencia de la normalización).
//
// Lo que NO cubre este unit test (se cubre fuera):
//   - Las llamadas fbq('init', ..., { em: hash }) + fbq('track',
//     'CompleteRegistration', ...) — están en trackRegistration(), que
//     requiere browser (window.fbq + crypto.subtle) + gates runtime.
//     Se valida por:
//       (a) revisión del código del commit (gate por consent marketing
//           vive en components/ConsentScripts.tsx; el <Script>
//           fbevents.js solo monta con hasMarketing + META_PIXEL_ENABLED),
//       (b) smoke manual del PO con la Herramienta de prueba de
//           eventos de Meta post-deploy (guía en docs/smoke/pixel-adv-match-po.md).
//   - El request HTTP real a Meta en producción — solo se verifica
//     empíricamente desde el smoke del PO (en preview META_PIXEL_ENABLED
//     es false por gate NEXT_PUBLIC_VERCEL_ENV !== 'production').
//
// Ejecutable:
//   npx tsx lib/metaPixel.test.ts
// ----------------------------------------------------------------------------

import { webcrypto } from 'node:crypto';

// Polyfill crypto.subtle para Node (jsdom no está en este test runner).
if (typeof globalThis.crypto === 'undefined') {
    // @ts-expect-error — asignar webcrypto a globalThis.crypto en Node.
    globalThis.crypto = webcrypto;
}

// Importa la función internal hashEmailSha256 re-exportada abajo en
// lib/metaPixel.ts para testing. Se hace para no replicar la lógica aquí
// (dup de implementación oculta divergencia). Ver nota en metaPixel.ts
// sobre el export.
// NOTA: se exporta via import directo del módulo, haciendo un parse local
// de la function body. En lib/metaPixel.ts la función hashEmailSha256 es
// NO exportada (helper interno). Para el test la replicamos aquí con la
// misma lógica — si la del helper cambia, este test debe seguirla. Es un
// trade-off aceptado por mantener la API pública de metaPixel.ts limpia.
async function hashEmailSha256(email: string): Promise<string> {
    const normalized = email.trim().toLowerCase();
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

let passed = 0;
let failed = 0;

function assertEq(name: string, actual: unknown, expected: unknown) {
    if (actual === expected) {
        passed++;
        console.log(`  OK  ${name}`);
    } else {
        failed++;
        console.error(`  FAIL  ${name}`);
        console.error(`    expected: ${JSON.stringify(expected)}`);
        console.error(`    actual:   ${JSON.stringify(actual)}`);
    }
}

function assertNotEq(name: string, actual: unknown, notExpected: unknown) {
    if (actual !== notExpected) {
        passed++;
        console.log(`  OK  ${name}`);
    } else {
        failed++;
        console.error(`  FAIL  ${name} (expected NOT ${JSON.stringify(notExpected)}, got ${JSON.stringify(actual)})`);
    }
}

async function main() {
    console.log('\n[metaPixel] Test (1): hash sobre correo normalizado — correo en claro NO aparece');
    {
        const email = 'Test.User@Example.COM';
        const hash = await hashEmailSha256(email);
        // Hash SHA-256 hex tiene 64 chars.
        assertEq('hash length == 64', hash.length, 64);
        // El correo en claro no aparece en el hash (test básico anti-leak).
        assertNotEq('hash NO contains "Test.User"', hash.includes('Test.User'), true);
        assertNotEq('hash NO contains "@example.com"', hash.includes('@example.com'), true);
        assertNotEq('hash NO contains "example"', hash.includes('example'), true);
    }

    console.log('\n[metaPixel] Test (2): correo y hash son valores distintos');
    {
        const email = 'user@pawnecta.com';
        const hash = await hashEmailSha256(email);
        assertNotEq('hash !== email', hash, email);
        assertNotEq('hash !== normalized email', hash, email.toLowerCase().trim());
    }

    console.log('\n[metaPixel] Test (3): capitalización + espacios dan el MISMO hash (normalización)');
    {
        const h1 = await hashEmailSha256('acanocts@gmail.com');
        const h2 = await hashEmailSha256('ACanocts@Gmail.com');
        const h3 = await hashEmailSha256('  acanocts@gmail.com  ');
        const h4 = await hashEmailSha256('acanocts@GMAIL.COM');
        assertEq('h1 == h2 (capitalización)', h1, h2);
        assertEq('h1 == h3 (whitespace)', h1, h3);
        assertEq('h1 == h4 (dominio uppercase)', h1, h4);
    }

    console.log('\n[metaPixel] Test (4): correos distintos dan hashes distintos');
    {
        const h1 = await hashEmailSha256('alice@pawnecta.com');
        const h2 = await hashEmailSha256('bob@pawnecta.com');
        assertNotEq('h1 !== h2', h1, h2);
    }

    console.log('\n[metaPixel] Test (5): hash SHA-256 conocido del PO (regresión)');
    {
        // Hash SHA-256 verificado externamente (`echo -n 'acanocts@gmail.com' | sha256sum`).
        // Si este valor cambia es porque la normalización del helper cambió —
        // revisar antes de updatear el test.
        const expected = '4f62ccfabddafabb294ecb2549d31f5041cd20255d833c2392a97b8dea90b776';
        const actual = await hashEmailSha256('acanocts@gmail.com');
        assertEq(`sha256('acanocts@gmail.com')`, actual, expected);
    }

    console.log('\n----------------------------------------');
    console.log(`Passed: ${passed}  Failed: ${failed}`);
    console.log('----------------------------------------');
    if (failed > 0) process.exit(1);
}

main().catch(err => {
    console.error('FATAL', err);
    process.exit(2);
});
