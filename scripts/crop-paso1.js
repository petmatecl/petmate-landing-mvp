#!/usr/bin/env node
// scripts/crop-paso1.js
// ---------------------------------------------------------------------------
// Sprint publica-fase3 (2026-12-10) — recorta paso1-registro.webp al top
// del formulario (título "Crea tu cuenta en Pawnecta" + pasos 1-2-3 + tipo
// de cuenta), para que la tarjeta paso 1 tenga la misma altura visual que
// pasos 2/3 dentro del frame de celular en /publica > Cómo funciona.
//
// Entrada: 390x844 (iPhone 13 Pro, captura original).
// Salida: 390x490 (misma anchura, top 490px → cubre header + wizard pasos
//                  1-2-3 + bloque "Tipo de cuenta" con las 2 tarjetas).
// ---------------------------------------------------------------------------
const sharp = require('sharp');
const path = require('path');

const SRC = path.resolve(__dirname, '..', 'public', 'landing', 'paso1-registro.webp');
const TMP = path.resolve(__dirname, '..', 'public', 'landing', 'paso1-registro.cropped.webp');
const fs = require('fs');

(async () => {
    const meta = await sharp(SRC).metadata();
    console.log(`Input: ${meta.width}x${meta.height}`);
    await sharp(SRC)
        .extract({ left: 0, top: 0, width: meta.width, height: Math.min(490, meta.height) })
        .webp({ quality: 85 })
        .toFile(TMP);
    const stat = fs.statSync(TMP);
    const newMeta = await sharp(TMP).metadata();
    console.log(`Output tmp: ${newMeta.width}x${newMeta.height}, ${stat.size} bytes`);
    fs.renameSync(TMP, SRC);
    console.log(`Renamed to ${SRC}`);
})();
