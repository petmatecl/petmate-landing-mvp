# Sprint ADMIN-SIDEBAR-UNIFY-B — plan local (pending GO)

**Trigger**: dispatch PO 2026-11-27 — preparar sprint en local mientras corre CI de #242/#240. Backlog original: `BACKLOG.md > ADMIN-SIDEBAR-UNIFY-B` (abierto · prioridad MEDIA · post-launch · no gating).

**Estado**: **GO del PO 2026-11-27 — Opción A** (descartar header rojo-slate). Implementación en PRs chicos con merge autónomo CI verde + capturas antes/después. Entra en cola después de Servicios funerarios.

## Alcance

Migrar 4 páginas admin del Patrón C (header top-of-page `<header>` sticky bg-slate-900, sin sidebar) al `AdminLayout` compartido:

- [pages/admin/evaluaciones.tsx](../../pages/admin/evaluaciones.tsx)
- [pages/admin/proveedores.tsx](../../pages/admin/proveedores.tsx)
- [pages/admin/metricas-proveedores.tsx](../../pages/admin/metricas-proveedores.tsx)
- [pages/admin/servicios.tsx](../../pages/admin/servicios.tsx)

**Referencia**: `pages/admin.tsx` (ya migrado en sprint ADMIN-SIDEBAR-UNIFY-A 2026-11-24) + `pages/admin/eventos/index.tsx` y `pages/admin/notificaciones.tsx` (siempre usaron AdminLayout).

## Decisión UX pendiente

### Opción A — descartar header rojo-slate

Remover el `<header>` sticky bg-slate-900 de cada página + usar el H1 común del `AdminLayout` main content. Match visual total con `/admin` + `/admin/eventos` + `/admin/notificaciones`.

- **Ventaja**: uniformidad visual perfecta en `/admin/*`.
- **Desventaja**: pierde el color-code visual que identificaba subsecciones admin "destructivas" (moderación, suspensiones) vs operativas (eventos, notificaciones).

### Opción B — mantener header rojo-slate reposicionado

Preservar el `<header>` bg-slate-900 pero reposicionado **dentro del main content** del `AdminLayout` (no sticky top), con el sidebar `AdminLayout` a la izquierda. Resultado: sidebar unificado + header de contexto subseccional preservado.

- **Ventaja**: uniformidad del shell + preserva identidad visual de subsecciones de moderación.
- **Desventaja**: 2 "cabeceras" verticalmente (el shell header + el header subseccional) — más densidad visual, menos aire.

### Mi recomendación (si el PO pide una)

**Opción A** por simplicidad + match 1:1 con el Patrón A/B. El color-code visual de moderación se puede aportar con otros signos (badge rojo en títulos de filas, borde izquierdo rojo en cards de reportes abiertos) que son más semánticamente correctos que un header completo rojo.

## Plan de ejecución (post-GO)

**Branch**: `admin-sidebar-b` (16 chars ✓).

**Commits** (uno por página migrada):
1. `refactor(admin/evaluaciones): migrar al AdminLayout — Opción X` + toda la migration del header.
2. idem para `proveedores.tsx`.
3. idem para `metricas-proveedores.tsx`.
4. idem para `servicios.tsx`.
5. `docs(admin-sidebar-b): cerrar backlog item + acta visual`.

**Scope código**: ~2-3h. Cada página tiene `<header>` top + body main — la migración es:
```tsx
// ANTES
<div>
  <header className="sticky top-0 bg-slate-900 ...">...</header>
  <main>...</main>
</div>

// DESPUÉS (Opción A)
<AdminLayout>
  <h1 className="text-2xl font-bold ...">Título</h1>
  ...main
</AdminLayout>

// DESPUÉS (Opción B)
<AdminLayout>
  <header className="bg-slate-900 ...">...</header>
  <main>...</main>
</AdminLayout>
```

**Testing**: visual review manual de las 4 páginas en preview (desktop + mobile) + screenshot del sidebar activo en cada una.

**CI**: `npm run build` + Playwright no toca admin pages (pendiente). Smoke manual del PO suficiente.

**Push timing**: respeta cola PR-ALTA-exclusive — detrás de #242 (merged), #240 (en CI), cookie-banner-mob, PR #247, eventos-isr, H2 unsubscribe.

## Decisión para el PO

Antes de que yo escriba código: ¿Opción A (descartar header rojo-slate) o B (mantener dentro del shell)?

Si no me respondés en el próximo turno de dispatch, asumo A (match 1:1 con Patrón A/B existente) y creo los commits — reversión a B es trivial (un revert del commit del header en cada página).
