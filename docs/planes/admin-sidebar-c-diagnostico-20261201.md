# admin-sidebar-c — diagnóstico del drawer z-index conflict

**Fecha**: 2026-12-01.
**Prioridad**: media (UX polish admin panel post-launch).
**Trigger**: sprint ADMIN-SIDEBAR-UNIFY-B reventó (2026-11-24) al envolver `pages/admin/proveedores.tsx` en `<AdminLayout>` → modales inline con `fixed inset-0 z-50` quedaron tapados / inaccesibles. El PR se revirtió. Esta deuda abre el plan correctivo.

---

## 1. Estado actual (2026-12-01)

- `pages/admin/proveedores.tsx` **NO usa AdminLayout**. Shell custom con `RoleGuard` wrapper + layout interno. Modales inline: aprobar, rechazar, suspender, reactivar, detalle (5 modales).
- El resto de pages `/admin/*` sí usan `<AdminLayout>`: `/admin` (dashboard), `/admin/evaluaciones`, `/admin/notificaciones`, `/admin/metricas-proveedores`, `/admin/eventos`.
- `components/Admin/AdminLayout.tsx:77` tiene link al `/admin/proveedores` desde el sidebar — pero al clickear, el user aterriza en una página sin sidebar. **UX inconsistente**.

## 2. Fail del intento ADMIN-SIDEBAR-UNIFY-B

Hipótesis (sin trace capturado en su momento — deuda del diagnóstico):

Los modales inline usan `<div className="fixed inset-0 z-50 ...">`. En teoría `fixed` posiciona respecto al viewport con `z-50`. **PERO**: cuando un ancestor tiene `transform`, `filter`, o `perspective` seteado, se crea un **nuevo stacking context** y `fixed` queda **relative to ese ancestor** (no al viewport). Resultado: el modal queda atrapado dentro del `<main class="flex-1 p-4 md:p-8">` del AdminLayout → aparece detrás del sidebar o cortado.

Candidatos probables de stacking context en AdminLayout:
- `<div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">` — flex. **Flex NO crea stacking context** por sí solo, pero combinado con otros puede.
- `<aside className="... md:sticky md:top-24 md:h-[calc(100vh-6rem)]">` — sticky position + z-index implícito = **stacking context**. Aside sticky con z=auto queda en mismo contexto que main.
- `<main className="flex-1 p-4 md:p-8">` — normal. Sin stacking context.

**Hipótesis más probable**: el modal `fixed inset-0 z-50` está dentro de `<main>` del AdminLayout. `main` es sibling del `<aside>` sticky. Al setearse `z-50` en el modal, compite con el sticky sidebar que tiene z implícito del sticky. Si el sidebar sticky resuelve a z-auto o z-10 implícito, el modal debería ganar — pero reportes del sprint B dicen que no ganaba.

Fix validable: capturar el DOM real (con DevTools stacking context tree) + ver qué ancestor crea el context atrapador. Pending — requiere repro del flow.

## 3. Opciones de fix

### Opción A — Portal al `document.body` (recomendada)

Mover los 5 modales a `<Portal>` via `createPortal(modalJSX, document.body)`. Elimina **cualquier** stacking context ancestor. El modal renderiza directo como hijo del `<body>` → `fixed z-50` compite solo con otros fixed root-level.

Pros:
- Fix limpio, cero dependencia del parent layout.
- Patrón idiomático React para modales (shadcn, Radix, Headless UI lo usan).
- Resuelve también casos futuros donde otro ancestor cree stacking context.

Cons:
- Requiere wrap de los 5 modales con `createPortal`. ~5 archivos editados o 1 componente `<Modal>` que haga el portal.
- SSR consideration: `createPortal` usa `document.body` — guard con `useEffect` + `mounted` state para evitar hydration mismatch.

Esfuerzo: 2-3h.

### Opción B — `getLayout` pattern

Exentar `/admin/proveedores` del AdminLayout global. Mantener layout custom del page.

Pros:
- Cero cambio al page.
- Reversible.

Cons:
- **UX inconsistente persiste**: sidebar desaparece al navegar a /admin/proveedores.
- Fix sintomático — no resuelve el problema estructural del z-index.

Esfuerzo: 1h.

### Opción C — Debug + fix puntual stacking context

Capturar DOM real → identificar el stacking context ofensor → removerlo. Posibles cambios: quitar `overflow-y-auto` del `<aside>`, quitar `sticky` + reemplazar por `fixed`, etc.

Pros:
- Fix exacto.

Cons:
- Fragile — cualquier cambio futuro al AdminLayout puede re-introducir el bug.
- Deuda: cada vez que se agrega un modal nuevo a cualquier page admin, reconfirmar que no queda atrapado.

Esfuerzo: 1-2h (incluye repro + capture).

## 4. Recomendación

**Opción A (Portal)** — fix estructural.

Plan de ejecución:

1. Crear `components/Shared/ModalPortal.tsx` — wrapper que `createPortal(children, document.body)` + guard mounted.
2. Envolver los 5 modales de `pages/admin/proveedores.tsx` con `<ModalPortal>`.
3. Smoke manual: PO loguea admin → sidebar → /admin/proveedores → abrir cada uno de los 5 modales (aprobar, rechazar, suspender, reactivar, detalle) → verificar que cada uno queda sobre el sidebar en desktop + sobre el header móvil en mobile.
4. Post-GO: aplicar el patrón ModalPortal a otros modales inline del admin (evaluaciones, eventos, notificaciones) para prevenir futuras regresiones.

## 5. Scope del PR correctivo (post-GO PO)

- Branch: `admin-sb-c-fix` (14 chars, P12 OK).
- `components/Shared/ModalPortal.tsx` (nuevo, ~30 líneas).
- `pages/admin/proveedores.tsx` — 5 modales envueltos. Diff mínimo.
- Spec e2e opcional (verificación de visibility de modal).

Scope: 2-3h código + smoke PO.

## 6. Trazabilidad

- Sprint origen: ADMIN-SIDEBAR-UNIFY-B (2026-11-24, revertido).
- Doc previo: `docs/planes/admin-sidebar-unify-b-20261127.md`.
- Deuda listada en summary PO 2026-12-01 ("admin-sidebar-c: /admin/proveedores drawer z-index diagnóstico").
- Entry en BACKLOG pendiente de aterrizar — este doc sustituye temporalmente.

---

**Siguiente**: PR `admin-sb-c-fix` tras GO del PO.
