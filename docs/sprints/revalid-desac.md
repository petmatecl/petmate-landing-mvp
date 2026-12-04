# Sprint revalid-desac — acta de cierre

**PR**: [#279](https://github.com/petmatecl/petmate-landing-mvp/pull/279) — MERGED 2026-12-03 19:46 UTC.
**Rama**: `revalid-desac` → main.
**Origen**: hallazgo del PO durante smoke de prod 2026-12-03 — tras desactivar un servicio, al buscarlo en `/explorar` llegó al 404; no quedó claro si la card seguía listada en otras superficies, llevando a tutores a 404 "huérfano".

## Las 5 superficies y los tiempos pre-fix

| # | Superficie | Strategy | Revalidate pre-fix | Staleness máxima pre-fix | Fix aplicado |
|---|---|---|---|---|---|
| 1 | `/explorar` | CSR + RPC `buscar_servicios` llamado en `useEffect` | — | **Instant** (próximo fetch = fresh con `activo=true + estado='aprobado'`) | Cero cambio necesario |
| 2 | `/` (home grilla) | SSG + ISR | 30s | hasta 30s | Agregado a `pathsToRevalidate` |
| 3 | `/[categoria]` (landing SEO categoría) | SSG + ISR | 3600s (1h) | **hasta 1h** ← peor caso | Agregado a `pathsToRevalidate` con mapa BD→SEO |
| 4 | `/[categoria]/[comuna]` (landing SEO cat-comuna) | SSG + ISR, `fallback: 'blocking'` | 60s | hasta 60s | Agregado a `pathsToRevalidate` por cada comuna en `comunas_cobertura` |
| 5 | `/proveedor/[id]` (perfil proveedor con sus servicios) | SSG + ISR + on-demand existente | 60s + revalidate on-demand ya existente | **Ya OK pre-fix** (se invalidaba en el mismo call) | Cero cambio |
| 6 | Buscador del header | No fetch, solo redirect a `/explorar` | — | N/A | N/A |

### Impacto pre-fix

- **Peor caso**: `/[categoria]` quedaba stale hasta **1 hora** tras desactivar un servicio. Un tutor que clickeara una card aterrizaba en `/servicio/{id}` con 404 porque `/servicio/[id]` SÍ se invalidaba inmediato por el endpoint existente.
- **Caso medio**: home y landing cat-comuna, 30-60s stale.
- Home es la superficie más visitada → impact alto.

## Fix aplicado

`pages/api/revalidate/servicio.ts` extendido:
- Mantiene los 2 paths históricos (`/servicio/{id}` + `/proveedor/{proveedor_id}`).
- Agrega `/` (home).
- Agrega `/{seoSlug}` (landing categoría) vía mapa `CATEGORIA_BD_TO_SEO` hardcoded (9 slugs, alineado con `getStaticPaths` de `pages/[categoria]/index.tsx`).
- Agrega `/{seoSlug}/{comunaSlug}` por cada comuna de `servicios_publicados.comunas_cobertura` (helper `comunaSlug` normaliza NFD + espacios → slug).
- `Promise.allSettled` para que un fallo en un path no bloquee los otros.
- Fire-and-forget preservado — si todo falla, el caché auto-expira en su `revalidate` original.

Cero cambio al caller (`applyToggleStatus` en `pages/proveedor/index.tsx` ya invoca `revalidateServicio(id)` tras el UPDATE).

## Rollback

Revertir el PR #279 desde GitHub → `/api/revalidate/servicio.ts` vuelve a `Promise.allSettled([res.revalidate('/servicio/{id}'), res.revalidate('/proveedor/{id}')])` (comportamiento histórico). Cero estado sucio: no se aplicó migration SQL ni cambio de schema; es solo cambio de código del endpoint.

## Verificación

- Test structural en [e2e/specs/revalid-desac/estado-actual.spec.ts](../../e2e/specs/revalid-desac/estado-actual.spec.ts): 4 asserts sobre el source del endpoint (paths, mapa, select, comunaSlug).
- Playwright e2e-error-audit verde post-rebase.
- Test NO ejecuta un flow end-to-end desactivar+esperar (requiere control del clock ISR — fuera de alcance razonable para este PR chico). El test structural garantiza que la lógica codificada cubre los 5 paths.

## Smoke manual recomendado al PO en prod

Opcional, si quiere confirmar empírico:
1. Desactivar un servicio seed en prod (service con `comunas_cobertura` cubriendo varias comunas, ej. Las Condes + Providencia).
2. Esperar 5 segundos (el endpoint es fire-and-forget pero rápido).
3. Navegar a `/`, `/<seoSlug>`, `/<seoSlug>/las-condes`, `/<seoSlug>/providencia` — la card debería NO aparecer (revalidadas al instante).
4. Reactivar el servicio → repetir — card debería aparecer de nuevo.
