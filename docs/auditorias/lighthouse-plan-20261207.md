# Re-audit Lighthouse — Plan de corrida 2026-12-07

**Sprint**: Bloque D item 12 (cola activa PO 2026-12-07). Informe sin cambios de código.
**Estado**: Plan + checklist para el PO. La corrida requiere Chrome + Lighthouse CLI local al PO (no hay tool disponible desde el auditor remoto).

---

## 1. Qué cambió entre la última corrida (2026-11-22) y ahora

Cambios de prod con impacto potencial en performance desde el último reporte histórico (ver `docs/auditorias/lighthouse-20261122/`):

| Sprint | Impacto esperado | Fecha |
|---|---|---|
| slider-stl-v2 (hero B default + CategorySlider variante C + grilla única filtrable home) | **LCP home mobile/desktop** — Hero B es más compacto, sin foto, menos bytes iniciales. Probable mejora LCP. | 2026-12-05 |
| meta-pixel + pixel-adv (script Meta carga con consent marketing) | **TBT** ligero si user acepta marketing. Sin cambios hasta consentimiento. | 2026-12-04 — 2026-12-05 |
| fix-pii-rpc (apellido inicial en RPC buscar_servicios) | **Cero impacto perf** (BD query misma complexity). | 2026-12-04 |
| hf-tiendas-ver (fix build /tiendas) | **Cero impacto** (páginas gated OFF). | 2026-12-07 |
| eventos-pixel-cs (Contact/Schedule/Lead client-side) | **Cero** hasta disparar evento. | 2026-12-07 |

Métricas a comparar: Performance, LCP, CLS, TBT, Speed Index, FCP.

---

## 2. Páginas a correr (prioridad)

Alineado con pedido PO: "home nuevo, /explorar, fichas y la landing de proveedores".

| # | URL | Desktop + mobile | Razón |
|---|---|---|---|
| 1 | `https://www.pawnecta.com/` | ambos | Home con hero B + grilla filtrable. Entry point principal. |
| 2 | `https://www.pawnecta.com/explorar` | ambos | Catálogo. LCP = primera foto de card. |
| 3 | `https://www.pawnecta.com/servicio/c1000001-0000-4000-8000-000000000006` | ambos | Ficha ancla "adiestramiento canino Vitacura" (seed estable). |
| 4 | `https://www.pawnecta.com/cuidado` (o categoría más popular) | ambos | Landing SEO por categoría. |
| 5 | `https://www.pawnecta.com/publica` | ambos | **Landing proveedores — hoy NO existe, cuando se implemente item 8**. Si no existe, correr el placeholder manual o skip. |
| 6 | `https://www.pawnecta.com/register?rol=proveedor` | mobile | Registro mobile (relevante item 7 REGISTRO-CORTO). |

**Dispositivo mobile**: emulación Moto G Power (patrón de los runs anteriores).

**Throttling**: `simulated` (Lighthouse default; da scores comparables entre runs).

---

## 3. Mediana de 3 runs por página (regla CLAUDE.md § convención anti-flake)

Cada URL × 3 runs secuenciales (~30s c/u) = **~18 min desktop + ~18 min mobile = ~36 min total** sin la landing #5 (si está).

Desde la terminal del PO con `lighthouse` CLI:

```bash
# Desktop
for i in 1 2 3; do
  lighthouse https://www.pawnecta.com/ \
    --preset=desktop \
    --output=json \
    --output-path=./lh-home-root-desktop-$i.json \
    --quiet
done
# Repetir para cada URL.

# Mobile
for i in 1 2 3; do
  lighthouse https://www.pawnecta.com/ \
    --form-factor=mobile \
    --output=json \
    --output-path=./lh-home-root-mobile-$i.json \
    --quiet
done
```

**Post-run** extraer mediana con `jq`:

```bash
jq -r '[.audits["largest-contentful-paint"].numericValue] | .[0]' lh-home-root-mobile-*.json | sort -n | awk 'NR==2'
```

(Cambiar `numericValue` por `score` para el performance score 0-1.)

---

## 4. Regresiones a sospechar + comparar vs. 2026-11-22

**Home mobile LCP** — con el cambio a hero B compacto, se espera **mejora** (menos bytes initial). Si regresión:
- Verificar `data-hero-variant="b"` renderizando correcto en el HTML.
- Verificar `priority` en primera card de la grilla.
- `images.unsplash.com` CDN responde rápido en el `<Image>`.

**CLS home** — grilla filtrable reemplazó franjas duales previas. Si CLS >0.1:
- Audit `layout-shifts` en LH report.
- Candidatos: slider CategorySlider carga sin `min-h`; grilla services que inyectan cards post-skeleton.

**/explorar** — sin cambios recientes significativos, debe matchear 2026-11-22 ±5 pts.

**Ficha servicio** — sin cambios recientes significativos, baseline similar.

**/register mobile** — relevante para item 7 REGISTRO-CORTO; medir **TTI** con DevTools throttling mobile baseline (user llega a la pantalla + el wizard pasa a Step 2 en <3s).

---

## 5. Hallazgos previos aún abiertos (resumen histórico)

De auditorías `lighthouse-20261110` → `lighthouse-20261122`:

- **CLS home** mejorado post sprints `cls-ficha` + `cls-footer` (2026-11-12). Verificar que sigue ≤0.1.
- **LCP mobile /explorar** mejorado con `priority` en 1ra card (2026-11-13 PR AUDIT-LH).
- **a11y color-contrast** amber-400→amber-500 (2026-11-13 PR AUDIT-LH Fix 3).
- **Pixel Meta** cargaba fbevents.js si había consent — ahora gate CSP correcto (2026-12-05). Verificar que no impacta TBT >100ms post-aceptación.

---

## 6. Entregable esperado post-corrida PO

El PO corre LH localmente + genera carpeta `docs/auditorias/lighthouse-20261207/`:

```
lighthouse-20261207/
├── home-root-desktop-{1,2,3}.json
├── home-root-mobile-{1,2,3}.json
├── explorar-desktop-{1,2,3}.json
├── explorar-mobile-{1,2,3}.json
├── ficha-servicio-desktop-{1,2,3}.json
├── ficha-servicio-mobile-{1,2,3}.json
├── cuidado-desktop-{1,2,3}.json
├── cuidado-mobile-{1,2,3}.json
└── reporte-mediana.md   ← tabla comparativa vs 2026-11-22
```

Opcional: `register-proveedor-mobile-{1,2,3}.json` para medir TTI pre-item 7.

El auditor consume los JSON + redacta `reporte-mediana.md` con:
- Mediana de 3 runs por URL×device.
- Delta vs. 2026-11-22 (verde si mejoró, rojo si cayó >5 pts).
- Hallazgos nuevos: `rootCauses` del `layout-shifts` audit, `largest-contentful-paint-element` audit, `render-blocking-resources` audit.
- Fixes propuestos chicos (si aplica) — merge autónomo del auditor según autonomía declarada (fixes 11+12 chicos autónomos).

---

## 7. Cuando correrlo

- **Blocker pre-campañas**: sí si el PO considera que una regresión LCP >10% o CLS >0.1 bloquea el encendido de ads. Ver "Plan lanzamiento nov 2026" + estado campañas.
- **No blocker normal**: sprint estabilización post-launch.

---

**Pre-requisito**: Chrome + `npm i -g lighthouse` en el equipo del PO. 10 min setup inicial; 36 min corrida completa.

**Opcional**: automatizar en CI via `@lighthouse-ci/cli` + umbrales. Sprint propio post-launch (no scope este informe).
