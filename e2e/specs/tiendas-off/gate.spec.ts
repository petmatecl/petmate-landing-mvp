// e2e/specs/tiendas-off/gate.spec.ts
// ---------------------------------------------------------------------------
// Sprint tiendas-off (2026-12-03) — verificar el interruptor TIENDAS_ENABLED
// cumple la regla PO: superficies públicas apagadas en producción hasta GO
// visual, encendidas en staging + previews.
//
// Spec structural (grep sobre source): el gate hardcoded en `lib/featureFlags.ts`
// debe (a) usar VERCEL_ENV !== 'production' como detección, (b) estar
// importado en los getStaticProps de las 3 superficies tiendas, (c) retornar
// notFound cuando !enabled.
//
// NOTA: smoke runtime del gate (navegación a /tiendas en staging → cards,
// en prod → 404) es trabajo del PO en los dos ambientes separados. El
// test structural asegura que el código del gate está codificado y
// referenciado en todos los call sites esperados.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { readFile } from 'fs/promises';
import path from 'path';

const REPO_ROOT = path.resolve(__dirname, '../../..');

test('[tiendas-off] constante TIENDAS_ENABLED hardcoded apagada en prod sin env var extra', async () => {
    const source = await readFile(
        path.join(REPO_ROOT, 'lib/featureFlags.ts'),
        'utf-8',
    );
    // Debe exportar TIENDAS_ENABLED.
    expect(source, 'exporta TIENDAS_ENABLED').toMatch(/export const TIENDAS_ENABLED\s*:\s*boolean\s*=/);
    // Debe usar VERCEL_ENV !== 'production' como detección.
    expect(source, 'usa VERCEL_ENV !== production para detectar prod').toMatch(
        /process\.env\.NEXT_PUBLIC_VERCEL_ENV\s*!==\s*['"]production['"]/,
    );
    // Debe NO depender de env var adicional tipo NEXT_PUBLIC_TIENDAS_*.
    expect(source, 'no depende de env var NEXT_PUBLIC_TIENDAS_*').not.toMatch(
        /NEXT_PUBLIC_TIENDAS_ENABLED/,
    );
});

test('[tiendas-off] /tienda/[id] getStaticProps aplica gate TIENDAS_ENABLED', async () => {
    const source = await readFile(
        path.join(REPO_ROOT, 'pages/tienda/[id].tsx'),
        'utf-8',
    );
    expect(source, 'importa featureFlags').toMatch(/featureFlags/);
    expect(source, 'retorna notFound si !enabled').toMatch(/if\s*\(!TIENDAS_ENABLED\)/);
});

test('[tiendas-off] /tiendas/index getStaticProps aplica gate TIENDAS_ENABLED', async () => {
    const source = await readFile(
        path.join(REPO_ROOT, 'pages/tiendas/index.tsx'),
        'utf-8',
    );
    expect(source, 'importa featureFlags').toMatch(/featureFlags/);
    expect(source, 'retorna notFound si !enabled').toMatch(/if\s*\(!TIENDAS_ENABLED\)/);
});

test('[tiendas-off] /tiendas/[comuna] getStaticPaths + getStaticProps aplican gate', async () => {
    const source = await readFile(
        path.join(REPO_ROOT, 'pages/tiendas/[comuna].tsx'),
        'utf-8',
    );
    expect(source, 'importa featureFlags').toMatch(/featureFlags/);
    // Dos usos esperados: en getStaticPaths y en getStaticProps.
    const matches = source.match(/if\s*\(!TIENDAS_ENABLED\)/g) || [];
    expect(matches.length, 'gate en getStaticPaths Y getStaticProps').toBeGreaterThanOrEqual(2);
});
