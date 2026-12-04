// e2e/specs/revalid-desac/estado-actual.spec.ts
// ---------------------------------------------------------------------------
// Sprint revalid-desac (2026-12-03) — fix stale cache en listados tras
// desactivar/reactivar/eliminar servicio. El PO detectó en prod que tras
// desactivar un servicio, la card persistía hasta 1h en /[categoria] + 60s
// en /[categoria]/[comuna] + 30s en el home, llevando al 404 "huérfano".
//
// Fix: `/api/revalidate/servicio` ahora revalida los 5 paths estratégicos
// en lugar de 2.
//
// Test structural (grep sobre el source, cero navegación): asegura que
// los 5 paths están codificados en el endpoint. Si un refactor remueve
// uno, el test rompe loud.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { readFile } from 'fs/promises';
import path from 'path';

const REPO_ROOT = path.resolve(__dirname, '../../..');

test('[revalid-desac] endpoint revalida los 5 paths (servicio + home + proveedor + landing cat + landing cat-comuna)', async () => {
    const source = await readFile(
        path.join(REPO_ROOT, 'pages/api/revalidate/servicio.ts'),
        'utf-8',
    );
    // Strip comments para evitar que un comentario disparador pase el test
    // cuando el código real no lo incluye (regla operativa 2026-09-17 §
    // specs estado-actual por grep).
    const code = source
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^[ \t]*\/\/[^\n]*$/gm, '');

    expect(code, 'revalida /servicio/{id}').toMatch(/`\/servicio\/\$\{servicioId\}`/);
    expect(code, 'revalida / (home)').toMatch(/pathsToRevalidate[^\n]*\n[^]*['"]\/['"]/);
    expect(code, 'revalida /proveedor/{proveedor_id}').toMatch(/`\/proveedor\/\$\{proveedorId\}`/);
    expect(code, 'revalida /{seoSlug} (landing categoría)').toMatch(/`\/\$\{seoSlug\}`/);
    expect(code, 'revalida /{seoSlug}/{comunaSlug} (landing cat-comuna)').toMatch(/`\/\$\{seoSlug\}\/\$\{cSlug\}`/);
});

test('[revalid-desac] mapa BD→SEO cubre los 9 slugs del getStaticPaths de /[categoria]', async () => {
    const endpoint = await readFile(
        path.join(REPO_ROOT, 'pages/api/revalidate/servicio.ts'),
        'utf-8',
    );
    // Slugs SEO declarados en pages/[categoria]/index.tsx > getStaticPaths.
    const slugsSeoEsperados = [
        'cuidado', 'guarderia-diurna', 'paseo', 'peluqueria',
        'adiestramiento', 'veterinaria', 'traslado', 'retratos',
        'servicios-funerarios',
    ];
    for (const slug of slugsSeoEsperados) {
        expect(endpoint, `mapa CATEGORIA_BD_TO_SEO incluye valor '${slug}'`).toContain(`'${slug}'`);
    }
});

test('[revalid-desac] lookup query trae categoria.slug + comunas_cobertura', async () => {
    const endpoint = await readFile(
        path.join(REPO_ROOT, 'pages/api/revalidate/servicio.ts'),
        'utf-8',
    );
    expect(endpoint, 'select incluye comunas_cobertura').toMatch(/comunas_cobertura/);
    expect(endpoint, 'select incluye join categorias_servicio con slug').toMatch(/categorias_servicio\s*\(\s*slug\s*\)/);
});

test('[revalid-desac] comunaSlug normaliza tildes + espacios → mismo slug que /[categoria]/[comuna] genera', async () => {
    const endpoint = await readFile(
        path.join(REPO_ROOT, 'pages/api/revalidate/servicio.ts'),
        'utf-8',
    );
    // Verifica que la función existe y usa normalize NFD + replace.
    // La paridad con `pages/[categoria]/[comuna].tsx > comunaToSlug` se
    // mantiene por convención (misma implementación textual).
    expect(endpoint, 'function comunaSlug declarada').toMatch(/function comunaSlug/);
    expect(endpoint, 'usa normalize NFD para tildes').toMatch(/normalize\(['"]NFD['"]\)/);
});
