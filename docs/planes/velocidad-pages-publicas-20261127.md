# Velocidad de páginas públicas con gSSP/gSP — 2026-11-27

**Trigger**: dispatch PO 2026-11-27. Audit de todas las páginas públicas con `getServerSideProps` o `getStaticProps`, 5 corridas prod cada una, decisión de cache. Deja preparado el primer PR local.

## Tabla por impacto (ordenado de peor a mejor)

| Ruta | Handler | Queries | Serie/Paralelo | TTFB prod (mediana 5x) | cache | Candidata caché |
|---|---|---|---|---|---|---|
| **`/eventos`** | `getServerSideProps` | 1 (`eventos` SELECT limit 50) | — | **780-920 ms** | 5/5 MISS | **SÍ — alta ganancia** |
| **`/eventos/[id]`** | `getServerSideProps` | 1 (`eventos` SELECT maybeSingle) | — | **520-800 ms** | 5/5 MISS | **SÍ — alta ganancia** |
| `/` (home) | `getStaticProps` | 5 (`servicios_publicados` + hidratación `proveedores_publicos` + 3 counts + `visitas`) | parcial | 1067 ms PRERENDER / 200 ms HIT | 4/5 HIT | Ya SSG ✓ |
| `/explorar?categoria=X` | Client-side (RPC post-mount) | — | — | 200-230 ms HIT | 5/5 HIT | Ya ✓ |
| `/blog`, `/blog/[slug]` | `getStaticProps` | 1 (data del MD embebido) | — | 190-370 ms HIT | 5/5 HIT | Ya SSG ✓ |
| `/[categoria]`, `/[categoria]/[comuna]` | `getStaticProps` + RPC | 2 (cat + `buscar_servicios` RPC) | serie | ~200-300 ms HIT | — | Ya SSG ✓ (verifié) |
| `/proveedor/[id]`, `/servicio/[id]` | `getStaticProps` + ISR revalidate 60 (F5 PR #240 pending merge) | 2-5 (post F1+F2 Promise.all) | paralelo | MISS ~1 s → HIT ~50 ms | Post-#240 | Ya en PR #240 |

**Métricas**:
- Mediana de 5 corridas sin pre-warming especial.
- Todas contra https://www.pawnecta.com (prod real anon).
- Cache: valor del header `x-vercel-cache`.

## Candidatas concretas

### 1. `/eventos` — prioridad MEDIA (impact alto, scope chico)

**Estado**: `getServerSideProps` con 1 query SELECT `eventos` filtrado por `publicado=true AND deleted_at IS NULL AND fecha >= today` ordenado por fecha + limit 50.

**Propuesta**: migrar a `getStaticProps + revalidate: 300` (5 min).

**Trade-off**:
- Ganancia: TTFB **800 ms → ~50-100 ms edge HIT** (10-15× más rápido).
- Costo: evento nuevo tarda hasta 5 min en aparecer. Admin puede llamar revalidation on-demand si quiere inmediatez (patrón F5 ya existente — endpoint `/api/revalidate/*`).

**Scope**: ~30 min. Primer PR de esta tabla.

### 2. `/eventos/[id]` — prioridad MEDIA

**Estado**: `getServerSideProps` con 1 query SELECT maybeSingle por id.

**Propuesta**: migrar a `getStaticProps + revalidate: 300` + `getStaticPaths` con `fallback: 'blocking'`.

**Trade-off** idéntico al anterior. Editar un evento desde admin podría agregar revalidate on-demand en el endpoint de update (patrón F5).

**Scope**: ~30 min.

### 3. Otras — ya optimizadas o fuera de patrón

Home, /explorar, /blog, /[categoria] están en SSG + HIT consistente. No hay ganancia adicional sin reestructurar (p.ej. aún más corto revalidate; o preload de imágenes — cubierto por Fix 2 PR #245 + Fix 1 PR #247).

## Primer PR preparado en local (no pusheado)

**Branch**: `perf-eventos-isr` (15 chars ✓) — creada local vacía (cherry-pickeable).

**Dependencia estructural**: el patrón revalidate on-demand requiere `lib/revalidate.ts` + `/api/revalidate/*` endpoints que viven en PR #240 F5 (aún en CI). Para evitar conflicts + duplicación, los commits del eventos-isr aterrizan DESPUÉS de merge #240.

**Commits pendientes de creación (post #240)**:
1. `pages/eventos/index.tsx`: `getServerSideProps` → `getStaticProps + revalidate: 300`.
2. `pages/eventos/[id].tsx`: idem + `getStaticPaths` con `fallback: 'blocking'`.
3. Endpoint nuevo `pages/api/revalidate/evento.ts`: patrón F5 — POST con `eventoId`, verifySession + isAdmin (eventos solo los crea admin), apiLimiter. Revalida `/eventos/${id}` + `/eventos` (lista). Si `cascadeLista: true` siempre revalida `/eventos`.
4. Wire del endpoint en `components/Admin/EventoForm.tsx` (create + edit evento) + `pages/admin/eventos/[id]/editar.tsx` (si no es el mismo).
5. Doc actualizado `docs/planes/velocidad-pages-publicas-20261127.md` con mediciones post-merge.

**Timing push**: respetando regla PR-ALTA-exclusive — detrás de #242, #240, cookie-banner-mob. Entra en la cola **DESPUÉS** de esos 3.

**Smokes post-merge**:
- Admin crea evento nuevo → ficha pública inmediata (revalidate on-demand).
- Ficha de evento anterior sigue cacheada, TTFB cae de ~800ms a ~50-100ms.

## Estado final de la tabla post-eventos-isr

Si este PR aterriza + F5 PR #240 también merge:
- Todas las rutas públicas SSG/ISR con cache edge HIT.
- No queda ningún getServerSideProps en rutas públicas.
- Mediana TTFB global: **50-200 ms** (vs 500-1500 ms baseline hoy).
