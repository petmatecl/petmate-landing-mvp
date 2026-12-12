#!/usr/bin/env node
// scripts/home-movil-cats-prep.js
// -----------------------------------------------------------------
// Sprint HOME-MOVIL-V2 sub-item 1 (2026-12-10) — descarga + resize
// a webp cuadrado para las 7 fotos verificadas de categorías del
// home móvil. Las URLs vienen de la verificación hecha por el
// web-fetch agent + ajustes PO (vet úsala).
// -----------------------------------------------------------------
const fs = require('fs');
const path = require('path');
const https = require('https');
const sharp = require('sharp');

const OUT = path.join(__dirname, '..', 'public', 'categorias');
fs.mkdirSync(OUT, { recursive: true });

// 800x800 webp cuadrada para slider cat tiles (próximo PR actualiza
// CategorySlider para leer estos paths). Peso objetivo ≤80KB.
const CANDIDATES = [
    {
        slug: 'paseos',
        url: 'https://images.unsplash.com/photo-1760615303229-8b32553033a6?w=800&q=80',
        author: 'Florian Schindler (@flo_raw, Unsplash)',
        quality: 78,
    },
    {
        slug: 'cuidado',
        url: 'https://images.unsplash.com/photo-1621682877540-edd7c9dae368?w=800&q=80',
        author: 'Jamie Street (@jamie452, Unsplash)',
        quality: 80,
    },
    {
        slug: 'guarderia',
        url: 'https://images.unsplash.com/photo-1787152467585-3b6a11777ebd?w=800&q=80',
        author: 'Rebekah Whitney (@bekahgw17, Unsplash)',
        quality: 78,
    },
    {
        slug: 'veterinario',
        url: 'https://images.unsplash.com/photo-1770836037793-95bdbf190f71?w=800&q=80',
        author: 'Alexander Mass (@alexandermassph, Unsplash)',
        quality: 80,
    },
    {
        slug: 'traslado',
        url: 'https://images.unsplash.com/photo-1510020553968-30f966e1ec9e?w=800&q=80',
        author: 'Avi Richards (@avirichards, Unsplash)',
        quality: 80,
    },
    {
        slug: 'fotografia',
        url: 'https://images.unsplash.com/photo-1514895417822-13ccb2377139?w=800&q=80',
        author: 'Jamie Street (@jamie452, Unsplash)',
        quality: 80,
    },
    {
        slug: 'peluqueria',
        url: 'https://images.unsplash.com/photo-1597603413826-cd1c06b05222?w=800&q=80',
        author: 'benjamin lehman (@abject, Unsplash)',
        quality: 80,
    },
    // Sprint #344 slider-b iter 2 (2026-12-11) — 3 fotos Pexels PO GO.
    // Etología sin candidato que cumpla reglas → mantiene ícono (no agregar).
    {
        slug: 'adiestramiento',
        url: 'https://images.pexels.com/photos/27177031/pexels-photo-27177031.jpeg?cs=srgb&fm=jpg&w=1600',
        author: 'Helena Lopes (@helenalopes, Pexels)',
        quality: 80,
    },
    {
        slug: 'retratos',
        url: 'https://images.pexels.com/photos/39135955/pexels-photo-39135955.jpeg?cs=srgb&fm=jpg&w=1600',
        author: 'Ixchel Aguilar (@ixchelaguilar, Pexels)',
        quality: 80,
    },
    {
        // Slug del CategorySlider: "servicios-funerarios". El archivo local
        // queda como funerarios.webp para brevedad; el SLUG_PHOTOS mapping
        // en CategorySlider.tsx apunta "servicios-funerarios" → funerarios.webp.
        slug: 'funerarios',
        url: 'https://images.pexels.com/photos/38208965/pexels-photo-38208965.jpeg?cs=srgb&fm=jpg&w=1600',
        author: 'levsi / levan simonshvili (Pexels)',
        quality: 80,
    },
];

function download(url) {
    return new Promise((resolve, reject) => {
        const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                return download(res.headers.location).then(resolve, reject);
            }
            if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode} on ${url}`));
            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('end', () => resolve(Buffer.concat(chunks)));
            res.on('error', reject);
        });
        req.on('error', reject);
    });
}

async function run() {
    for (const c of CANDIDATES) {
        process.stdout.write(`[${c.slug}] download... `);
        const buf = await download(c.url);
        process.stdout.write(`${buf.length} bytes. crop 800x800 webp... `);
        const outPath = path.join(OUT, `${c.slug}.webp`);
        await sharp(buf)
            .resize(800, 800, { fit: 'cover', position: 'center' })
            .webp({ quality: c.quality })
            .toFile(outPath);
        const stat = fs.statSync(outPath);
        console.log(`OK ${(stat.size / 1024).toFixed(1)}KB → public/categorias/${c.slug}.webp (${c.author})`);
    }
    console.log('\n✓ 7 fotos de categoría listas en public/categorias/*.webp');
    console.log('Siguiente: actualizar components/Explore/CategorySlider.tsx para leer estos paths.');
}

run().catch(e => { console.error(e); process.exit(1); });
