#!/usr/bin/env ts-node
// scripts/render-fixb-emails.tsx
// ---------------------------------------------------------------------------
// Sprint Fix B (2026-12-11) — renderiza el template ReactivacionEmail A y B
// a HTML para capturas de review del PO. Mismo patrón que
// scripts/render-emails-diff.ts.
//
// Uso:
//   npx tsx scripts/render-fixb-emails.tsx <output-dir>
// Ejemplo:
//   npx tsx scripts/render-fixb-emails.tsx docs/pendiente-po/fixb-capturas
// ---------------------------------------------------------------------------
import * as React from 'react';
import { render } from '@react-email/render';
import * as fs from 'fs';
import * as path from 'path';

import { ReactivacionEmail } from '../components/Emails/ReactivacionEmail';

async function main() {
    const outDir = process.argv[2];
    if (!outDir) {
        console.error('Usage: npx tsx scripts/render-fixb-emails.tsx <output-dir>');
        process.exit(1);
    }
    fs.mkdirSync(outDir, { recursive: true });

    const baseProps = {
        nombre: 'Daniela',
        panelUrl: 'https://www.pawnecta.com/proveedor?abrirServicio=1&src=reactivacion_a',
        recuperarUrl: 'https://www.pawnecta.com/forgot-password',
        unsubscribeUrl: 'https://www.pawnecta.com/api/unsubscribe?token=demo',
    };

    // Segmento A — ingresó alguna vez pero no publicó.
    const htmlA = await render(
        <ReactivacionEmail
            {...baseProps}
            segmento="A"
            panelUrl="https://www.pawnecta.com/proveedor?abrirServicio=1&src=reactivacion_a"
        />
    );
    fs.writeFileSync(path.join(outDir, 'fixb-A.html'), htmlA);
    console.log(`Written ${path.join(outDir, 'fixb-A.html')} (${htmlA.length} bytes)`);

    // Segmento B — nunca ingresó (añade párrafo "si no recuerdas tu clave").
    const htmlB = await render(
        <ReactivacionEmail
            {...baseProps}
            segmento="B"
            panelUrl="https://www.pawnecta.com/proveedor?abrirServicio=1&src=reactivacion_b"
        />
    );
    fs.writeFileSync(path.join(outDir, 'fixb-B.html'), htmlB);
    console.log(`Written ${path.join(outDir, 'fixb-B.html')} (${htmlB.length} bytes)`);
}

main().catch(e => { console.error(e); process.exit(1); });
