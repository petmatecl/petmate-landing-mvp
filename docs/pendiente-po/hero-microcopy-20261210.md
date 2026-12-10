# Pendiente del PO · hero microcopy

**PR**: [#332 feat(hero-microcopy): franja gratis → microcopy inline bajo buscador](https://github.com/petmatecl/petmate-landing-mvp/pull/332)
**Branch**: `hero-microcopy`
**Preview Vercel**: https://pawnecta-landing-mvp-git-hero-microcopy-petmatecls-projects.vercel.app
**Fecha**: 2026-12-10

## Cambio

Franja de confianza "Gratis para tutores y proveedores" (sección propia bg-white border-b aterrizada en #319) → microcopy inline dentro del hero, bajo el SearchBar.

- Ícono `Check` (lucide, size=13, `text-accent-600`).
- Texto: "Gratis para tutores y proveedores · Sin comisiones" (`text-xs text-slate-500`).
- Tooltip preservado: "Sin comisiones: el precio lo acuerdas directo con quien presta el servicio."
- Mobile (hero flex-col): centrado bajo el buscador.
- Desktop (lg: flex-row): alineado al inicio del buscador.

## Capturas

### Mobile 390 (iPhone 13 Pro width)

![hero-microcopy-390](./hero-microcopy-20261210-390.png)

### Desktop 1440

![hero-microcopy-1440](./hero-microcopy-20261210-1440.png)

## Verificaciones hechas

- `npx tsc --noEmit` ✅
- `npm run build` ✅ (cero warnings nuevos)
- Preview Vercel READY (verificado antes de captura).
- Mobile 390: franja separada eliminada, microcopy renderiza bajo la píldora, "Explora por categoría" sigue inmediatamente debajo sin fila extra.
- Desktop 1440: franja separada eliminada, microcopy renderiza bajo el buscador en la columna del hero, "Explora por categoría" sigue inmediatamente debajo.
- "Por qué confiar en Pawnecta" (sección 875+), línea del pie de página y FAQ preservadas sin cambios (verificado en el diff del commit 9395d4b).

## Pendiente antes de merge

1. GO del PO sobre las capturas (desde celular según mensaje PO 2026-12-10).
2. Regenerar baseline visual del home (desktop + mobile) con la identidad del auditor — método a confirmar con PO ("No dispares el bot visual-update-snapshots"). Opciones:
   - a) Dispatch de `visual-update-snapshots` con `artifact_only=true` + commit manual del PNG (mismo patrón que #330 aprobado por PO 2026-12-10).
   - b) Otro método (Docker local, workflow custom one-shot, etc.) que el PO indique.
3. Merge una vez CI verde + GO PO.
