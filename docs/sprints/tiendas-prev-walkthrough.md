# Tiendas prev — walkthrough del preview Vercel

**Rama**: `tiendas-prev`.
**Fecha**: 2026-12-03.
**Preview URL (post-push)**: `https://pawnecta-landing-mvp-git-tiendas-prev-petmatecls-projects.vercel.app`

## Piezas integradas

1. **Wizard de alta** (`pages/register.tsx`) — ya existía en `tiendas-wiz` previo: multi-step con AVISO REQUISITO público para tiendas (opt-in explícito a mostrarse en el directorio).
2. **Ficha pública dedicada** (`pages/tienda/[id].tsx`) — URL `/tienda/<uuid>` con hero + horario + mapa + categorías + CTA.
3. **Directorio buscador** (`pages/tiendas/index.tsx`) — `/tiendas` con filtros search + comuna + tipo (física/virtual/ambas), ISR 300s.
4. **Landing SEO por comuna** (`pages/tiendas/[comuna].tsx`) — `/tiendas/providencia`, `/tiendas/nunoa`, etc. con JSON-LD ItemList + LocalBusiness para indexado local.
5. **Admin tabs** (`components/Admin/ProveedorManagementList.tsx`) — `/admin/proveedores` con tabs Todos | Servicios | Tiendas | Ambos + count badges (query paralelo a `proveedores.tipo_perfil`).
6. **Bridge /explorar** (`pages/explorar.tsx`) — chip discreto bajo el hero: "¿Buscas productos? Ver directorio de tiendas".

## Pendiente del PO (Tiendas)

**Rutas a recorrer en el preview** (Deployment Protection activo → requiere login Vercel del PO):

| # | Ruta | Qué verificar |
|---|---|---|
| 1 | `/register?rol=proveedor` → paso Tiendas | Wizard arranca, se registra tienda ejemplo con AVISO REQUISITO público visible |
| 2 | `/tiendas` | Directorio muestra las 3 tiendas seed (PawShop Providencia, Mascoteros.cl, Garras & Patitas) + filtros funcionan |
| 3 | `/tienda/11111111-1111-1111-1111-111111110001` | Ficha PawShop Providencia (física) completa — hero, horario, dirección, mapa (si lat/lng), CTA |
| 4 | `/tienda/11111111-1111-1111-1111-111111110002` | Ficha Mascoteros.cl (virtual) — sin dirección física, sitio web + zonas despacho |
| 5 | `/tienda/11111111-1111-1111-1111-111111110003` | Ficha Garras & Patitas (ambas) — dirección + sitio web + horario |
| 6 | `/tiendas/providencia` | Landing SEO Providencia — 1 tienda (PawShop) + JSON-LD en view-source |
| 7 | `/tiendas/nunoa` | Landing SEO Ñuñoa — 1 tienda (Garras & Patitas) |
| 8 | `/tiendas/santiago` | Landing SEO Santiago — 1 tienda (Mascoteros.cl) |
| 9 | `/admin/proveedores` → tab "Tiendas" | Admin muestra 2 tiendas (fisica + virtual) con counts 2; tab "Ambos" muestra 1 (Garras & Patitas) |
| 10 | `/explorar` | Bridge chip visible bajo hero linkeando a `/tiendas` |

## Seed en staging (ya aplicado)

Script en [scripts/seeds/tiendas-ejemplo.sql](../../scripts/seeds/tiendas-ejemplo.sql). Idempotente (`ON CONFLICT (id) DO UPDATE`). Re-aplicable sin efectos secundarios. Las 3 filas tienen `es_ejemplo = true + estado = 'aprobado'`.

Cleanup (si el PO quisiera removerlas):
```sql
DELETE FROM public.proveedores
 WHERE id IN (
     '11111111-1111-1111-1111-111111110001'::uuid,
     '11111111-1111-1111-1111-111111110002'::uuid,
     '11111111-1111-1111-1111-111111110003'::uuid
 );
```

## Notas técnicas

- **SLUG_COLORS tiendas**: valor provisional espera merge slider-stl. Mientras tanto el admin + directorio no usan color del slider (tienen su propio UI).
- **Email auth_user_id = NULL**: las 3 tiendas seed no tienen cuenta auth asociada (es el fieldset legacy del wizard). No bloquea el render público ni el admin — admin solo lee RPC + `proveedores.tipo_perfil`.
- **Fotos**: las 3 tiendas no tienen `foto_perfil` ni galería. El fallback de `TiendaCard` renderiza un placeholder gris con ícono `Store`. Si el PO quiere agregar fotos, upload manual desde `/proveedor` tras loguearse como una de las tiendas — hoy no posible (sin auth_user_id).
