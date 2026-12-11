#!/usr/bin/env node
// scripts/convert-paso-captures.js
// ---------------------------------------------------------------------------
// Sprint publica-fase3 (2026-12-10) — convierte capturas PNG de staging
// a WebP para paso 2 (wizard) y paso 3 (bandeja solicitudes) de /publica.
// Recorta al top 490px, misma altura que paso 1 (crop-paso1.js).
// ---------------------------------------------------------------------------
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const TARGETS = [
    { src: 'docs/pendiente-po/publica-paso2-staging-390.png', dst: 'public/landing/paso2-wizard.webp' },
    { src: 'docs/pendiente-po/publica-paso3-staging-390.png', dst: 'public/landing/paso3-bandeja.webp' },
];

(async () => {
    for (const t of TARGETS) {
        const srcAbs = path.resolve(__dirname, '..', t.src);
        const dstAbs = path.resolve(__dirname, '..', t.dst);
        const meta = await sharp(srcAbs).metadata();
        console.log(`${t.src}: ${meta.width}x${meta.height}`);
        // Mismo top-490 que paso 1.
        await sharp(srcAbs)
            .extract({ left: 0, top: 0, width: meta.width, height: Math.min(490, meta.height) })
            .webp({ quality: 85 })
            .toFile(dstAbs);
        const stat = fs.statSync(dstAbs);
        const newMeta = await sharp(dstAbs).metadata();
        console.log(`  → ${t.dst}: ${newMeta.width}x${newMeta.height}, ${stat.size} bytes`);
    }
})();
