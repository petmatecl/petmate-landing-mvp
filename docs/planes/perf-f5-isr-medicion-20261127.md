# F5 ISR — medición post-merge en producción

**Fecha**: 2026-11-27 19:28 UTC (5 min post-merge #240 commit `2e4939b`).
**Base**: https://www.pawnecta.com.
**Build ID prod post-merge**: `Sphzv-sk7BnYRk0LFO8eg`.
**Herramienta**: `scratchpad/perf/measure-f5-post.sh` — 10 corridas × 6 fichas HTML + 6 fichas `/_next/data`.

---

## Resultados — HTML routes

### Fichas de proveedor (/proveedor/[id])

| Ficha | Primer MISS TTFB | Mediana HIT TTFB (runs 2-10) | Cache hits |
|---|---|---|---|
| `60ec0388…` | 1.502 s | **~0.20-0.24 s** | 9/10 HIT |
| `a8957ef4…` | 1.617 s | **~0.19-0.22 s** | 9/10 HIT |
| `da84022c…` | 1.540 s | **~0.19-0.28 s** | 9/10 HIT |

### Fichas de servicio (/servicio/[id])

| Ficha | Patrón observado | TTFB warm (STALE/HIT) |
|---|---|---|
| `afcfb4af…` | 5 STALE (age 84-86s) + 5 HIT (age 1-3s) | **~0.20-0.36 s** |
| `c4434170…` | 5 STALE (age 87-89s) + 5 HIT (age 0-3s) | **~0.20-0.47 s** |
| `2b9c68da…` | 10 STALE + HIT | **~0.20-0.28 s** |

**STALE** = Vercel ISR sirve edge-cache anterior sin bloquear mientras revalida en background. Comportamiento ideal (stale-while-revalidate) — ningún usuario paga el costo del revalidate.

---

## Comparación antes/después (baseline F1+F2 vs F5)

| Ruta | Baseline (post F1+F2) mediana warm | Post F5 mediana warm | Δ TTFB |
|---|---|---|---|
| `/proveedor/[id]` | 1.23-0.98 s | **0.19-0.28 s** | **-75%** |
| `/servicio/[id]` | 1.39-1.00 s | **0.20-0.47 s** | **-72%** |

Baseline referenciado en [docs/planes/perf-ficha-servicio-20261127.md § 6.1](./perf-ficha-servicio-20261127.md) (medición pre-F5 del mismo sprint).

---

## Resultados — /_next/data (JSON de getStaticProps)

Todas las rutas `/_next/data/<buildId>/proveedor/<id>.json` y `/servicio/<id>.json` retornan **HIT age creciente** (0→18s en la ventana de medición), content-length estable, http 200. Significa que el bundle JSON de los props F5 ISR está cacheado en edge + se sirve en ~0.19-0.26 s consistente. Esto cubre navegación client-side (link hover prefetch, Next Link intercept).

---

## Veredict F5

**F5 funciona en producción**. Ganancia TTFB ~72-75% warm en ambas superficies (ficha proveedor + ficha servicio). Comportamiento STALE/HIT consistente con `revalidate: 60s` + stale-while-revalidate del edge Vercel.

**Pendiente de smoke manual del PO** (regla Playwright: prohibido navegar prod logueado con cuentas reales):
- Editar un servicio real desde `/proveedor` → verificar que la ficha pública `/servicio/<id>` muestra el cambio inmediatamente (revalidate on-demand via `/api/revalidate/servicio`).
- Desactivar un servicio → verificar que la ficha pública devuelve 404 inmediato.

Si ambos smokes OK → F5 cierre en verde. Si cualquiera queda stale → PO revert inmediato de #240 (regla "no parcheo en caliente").

---

## Trazabilidad

- PR merged: #240 `perf-f5-isr` → `2e4939b` @ 2026-11-27 19:23 UTC.
- Rerun P11 iter 1 consumido (preview stale post-rebase) — ver reporte en chat.
- Script medición: `scratchpad/perf/measure-f5-post.sh`.
- Output raw: `scratchpad/perf/results-post-final.txt`.
- Build ID prod: `Sphzv-sk7BnYRk0LFO8eg`.
