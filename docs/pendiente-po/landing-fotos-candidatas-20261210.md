# /publica — candidatas de fotos verificadas (hero + servicios)

**Fecha**: 2026-12-10.
**Contexto**: PO aclaró que los 7 URLs Unsplash son para HOME-MOVIL-V2 (categorías), no landing. La landing requiere sus propias fotos. GO PO para auditor elegir sin esperar aprobación por foto, PO revisa publicadas.

Reglas PO (CLAUDE.md > blog-img-unsplash + landing 2026-12-09):
- Banco gratuito (Unsplash / Pexels / Pixabay) o fotos propias.
- Sin IA generada.
- Preferible persona NO frontal a cámara.
- Sin logos/marcas.
- Optimizadas (webp, ≤200-300 KB, lado mayor ≤1600 px).
- Alt descriptivo en tuteo.

## Resumen verificación (auditor via web-fetch agent)

### Hero (variantes A y B)

| slot | URL | descripción | autor | licencia | verdict |
|------|-----|-------------|-------|----------|---------|
| heroA | https://www.pexels.com/photo/unrecognizable-person-walking-pack-of-dogs-in-park-7210535/ | Paseador con 5-6 perros en parque soleado, toma amplia a espalda | Blue Bird (Pexels) | Pexels Free | ACCEPT |
| heroB | https://unsplash.com/photos/RmuJbMY0u-4 | Manos acariciando cabeza de perro en el pasto, íntimo cálido | Vinícius Costa (@viniciusnevescosta) | Unsplash License | ACCEPT |

Direct downloads:
- heroA: https://images.pexels.com/photos/7210535/pexels-photo-7210535.jpeg (5040x3360)
- heroB: https://images.unsplash.com/photo-1776880952098-1cc6dbbda513

### Secciones alternadas (fotos de servicios distintos)

| slot | tipo | URL | descripción | autor | verdict |
|------|------|-----|-------------|-------|---------|
| seccion1 | peluquería | https://unsplash.com/photos/LpK2xddrElI | Perro blanco pequeño con tijeras (verificar si aparecen manos de peluquero) | Buddy AN (@stbuddyp) | ACCEPT provisional |
| seccion2 | traslado | https://www.pexels.com/photo/dog-on-the-backseat-in-the-car-9217953/ | Perro asomándose desde baúl de auto, road trip | Mau Torres V (@mauroignaciotorres) | ACCEPT |
| seccion3 | veterinario | https://unsplash.com/photos/e4f87NzUJsU | Vet examinando dachshund (verificar si cara visible) | Alexander Mass (@alexandermassph) | ACCEPT provisional |

Direct downloads:
- seccion1: https://images.unsplash.com/photo-1719464454959-9cf304ef4774
- seccion2: https://images.pexels.com/photos/9217953/pexels-photo-9217953.jpeg (2548x3185, 4:5)
- seccion3: https://images.unsplash.com/photo-1770836037793-95bdbf190f71

### Sin candidata verificada

- Fotografía de mascotas (cámara apuntando a animal): no se encontró foto gratuita apropiada en Unsplash. Opción: ícono Lucide + fondo accent para seccion dedicada.
- seccion4, seccion5, seccion6 (4 secciones restantes del landing): el PO pidió solo 2-3 fotos de servicios, así que seccion1/2/3 cumplen el requisito mínimo. Las secciones 4/5/6 quedan con el placeholder color + ícono por ahora (cumple el fallback ya implementado en `LandingImageBlock`).

## Capturas reales del producto (staging)

Pendiente — PO pidió 3 capturas reales de staging QA (sin PII):
- seccion2_agenda: panel de agenda del proveedor con horarios configurados.
- seccion3_chat: chat interno con mensajes de muestra.
- seccion4_stats: dashboard métricas del proveedor.

Plan: Playwright MCP contra preview staging con cuenta QA `petmatecl+qa-primserv@gmail.com` → navegar → screenshot → recortar → optimizar → guardar en `public/landing/*.webp` → pin en `lib/landingContent.ts`.

## Dos variantes de hero funcionando

PO pidió: "Deja las dos variantes de hero (?hero=A y ?hero=B) funcionando con foto, para que yo elija."

Implementación:
- `lib/landingContent.ts` `LandingImages.heroA.src` = `/landing/hero-a.webp` (foto Pexels 7210535 optimizada).
- `lib/landingContent.ts` `LandingImages.heroB.src` = `/landing/hero-b.webp` (foto Unsplash RmuJbMY0u-4 optimizada).
- URLs post-deploy: `https://www.pawnecta.com/publica?hero=A` y `?hero=B`.

## Siguiente acción auditor

Al arrancar landing fotos sprint (post merges #319 + #323):
1. Download heroA + heroB + seccion1-3 originales.
2. Visual check cada uno (confirmar criterios no verificables desde metadata: caras visibles, logos no vistos en metadata).
3. Resize/crop a webp:
   - heroA: 1600x1067 (3:2).
   - heroB: 1200x1500 (4:5).
   - seccion1-3: 1200x900 (4:3).
4. Peso ≤200 KB cada uno.
5. Guardar en `public/landing/*.webp`.
6. Update `lib/landingContent.ts` `LandingImages.*`.
7. Update `public/landing/CREDITS.md` con autor + fuente + licencia + fecha consulta.
8. Playwright MCP capturas producto staging (agenda/chat/stats).
9. Smoke Playwright MCP del landing `/publica?hero=A` y `?hero=B` desde preview.
10. PR con evidencia → merge con CI verde (landing/publica no tiene restricción "GO PO explícito" porque el PO ya dio GO autónomo para la selección de fotos).

Entregable: 2 URLs `?hero=A` y `?hero=B` en prod para review del PO en su celular.
