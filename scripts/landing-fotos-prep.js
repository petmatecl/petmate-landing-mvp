#!/usr/bin/env node
// scripts/landing-fotos-prep.js
// -----------------------------------------------------------------
// Sprint landing-fotos (2026-12-10) — descarga + resize + webp de
// las candidatas verificadas visualmente por el auditor:
//   - heroA (Pexels dog walker)
//   - heroB (Unsplash hands petting dog)
//   - seccion1 grooming (Unsplash poodle scissors)
//   - seccion2 traslado (Pexels dog in car)
// seccion3 (vet) REJECT: vet face visible frontal. Placeholder color+ícono.
//
// USO: node scripts/landing-fotos-prep.js
// Requiere red para descargar fuentes.
// -----------------------------------------------------------------
const fs = require('fs');
const path = require('path');
const https = require('https');
const sharp = require('sharp');

const OUT = path.join(__dirname, '..', 'public', 'landing');
fs.mkdirSync(OUT, { recursive: true });

const CANDIDATES = [
    {
        slug: 'hero-a',
        url: 'https://images.pexels.com/photos/7210535/pexels-photo-7210535.jpeg?auto=compress&cs=tinysrgb&w=1600',
        w: 1600,
        h: 1067,
        quality: 78,
    },
    {
        slug: 'hero-b',
        url: 'https://images.unsplash.com/photo-1776880952098-1cc6dbbda513?w=1600&q=80',
        w: 1200,
        h: 1500,
        quality: 80,
    },
    {
        slug: 'seccion1-peluqueria',
        url: 'https://images.unsplash.com/photo-1719464454959-9cf304ef4774?w=1200&q=80',
        w: 1200,
        h: 900,
        quality: 80,
    },
    {
        slug: 'seccion2-traslado',
        url: 'https://images.pexels.com/photos/9217953/pexels-photo-9217953.jpeg?auto=compress&cs=tinysrgb&w=1200',
        w: 1200,
        h: 900,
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
        process.stdout.write(`${buf.length} bytes. resize ${c.w}x${c.h}... `);
        const outPath = path.join(OUT, `${c.slug}.webp`);
        await sharp(buf)
            .resize(c.w, c.h, { fit: 'cover', position: 'center' })
            .webp({ quality: c.quality })
            .toFile(outPath);
        const stat = fs.statSync(outPath);
        console.log(`OK ${(stat.size / 1024).toFixed(1)}KB → ${outPath}`);
    }
    console.log('\nTodo listo. Pin los paths en lib/landingContent.ts:');
    console.log(`  LandingImages.heroA.src    = '/landing/hero-a.webp'`);
    console.log(`  LandingImages.heroB.src    = '/landing/hero-b.webp'`);
    console.log(`  LandingImages.seccion1.src = '/landing/seccion1-peluqueria.webp'  (peluquería)`);
    console.log(`  LandingImages.seccion2_agenda.src = '/landing/seccion2-traslado.webp'  (reasignar slot: usar como hero servicio distinto, NO agenda)`);
    console.log('\nSeccion3-6 (vet/stats/reseñas/perfil) + pasos siguen con placeholder color+ícono hasta que haya capturas staging.');
}

run().catch(e => { console.error(e); process.exit(1); });
