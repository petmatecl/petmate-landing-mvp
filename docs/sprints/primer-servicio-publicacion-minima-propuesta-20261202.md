# PRIMER-SERVICIO — Propuesta publicación mínima (punto 2.b del plan Fix A)

**Fecha**: 2026-12-02. **Estado**: propuesta esperando GO del PO. **NO implementada todavía**.

**Meta**: reducir el tiempo-a-publicación del primer servicio de ~6-11 min mobile a ~2-4 min, atacando el blocker dominante del funnel (14 de 16 caídos nunca crearon servicio).

**Mecanismo**: cambiar la regla de producto "obligatorios del servicio" para que un proveedor pueda publicar con un conjunto chico de campos + completar el resto después desde el dashboard. El servicio aparece en el catálogo apenas termina la versión corta.

---

## Inventario de obligatorios actuales

Validaciones duras en `handleSubmit` del modal ([ServiceFormModal.tsx:654-699](components/Proveedor/ServiceFormModal.tsx#L654-L699)):

| # | Campo | Validación | Fuente línea |
|---|---|---|---|
| 1 | `categoriaId` | existe | L654 |
| 2 | `titulo` | trim no vacío, <= 80 chars | L655-656 |
| 3 | `descripcion` | trim no vacío, >= 100 chars, <= 1000 chars | L657, L672, L695 |
| 4 | `precioDesde` | > 0 | L696 |
| 5 | `comunasCobertura.length` | >= 1 | L698 |
| 6 | `fotos.length` | >= 1 | L699 |

Sin validación dura pero presentes en el payload:
- `acepta_perros` / `acepta_gatos` / `acepta_otras` (3 booleanos) — sin check. Un servicio puede publicarse con los 3 en false (aceptaría cero mascotas).
- `agenda` (F1/F2) — opcional.
- `campos-categoria` (JSON) — opcional.

---

## Propuesta — qué queda, qué sale, qué se pide después

| # | Campo | Propuesta | Motivo |
|---|---|---|---|
| 1 | `categoriaId` | **Obligatorio al publicar** | Define en qué parte del catálogo aparece y qué iconografía recibe. Sin esto el servicio no se puede clasificar ni filtrar. Cost UX: el modal auto-selecciona la primera categoría al abrir ([L358](components/Proveedor/ServiceFormModal.tsx#L358)), así que para el user es cero clicks si no quiere cambiarla. |
| 2 | `titulo` | **Obligatorio al publicar** | Es el display name del servicio en todos los cards + ficha + SEO. Sin título el user en /explorar ve `<h2>null</h2>`. Cost UX: 10-20 chars. |
| 3 | `descripcion` ≥ 100 chars | **Pasa a opcional al publicar** → placeholder "Describe tu servicio" aparece en la ficha mientras falte, con CTA secundario "Completa tu descripción" en el dashboard. Pasa a **pedido post-publicación**. | El `>=100 chars` es el killer en mobile — redactar 100 chars de texto corrido en teclado de celular toma 2-3 min y es el único campo que exige redacción abierta. En /explorar y en la ficha el proveedor aparece igual con título + comuna; la descripción agrega profundidad pero no es gating de descubrimiento. |
| 4 | `precioDesde` | **Obligatorio al publicar** | Es el display "Desde $X.XXX" en todas las cards + filtro de precio. Sin precio el user filtra por precio y el servicio desaparece. Cost UX: un número. |
| 5 | `comunasCobertura` >= 1 | **Obligatorio al publicar** — pero con **default inteligente**: pre-seleccionar la comuna del proveedor (ya está en `proveedores.comuna` del signup). Si el proveedor acepta, 0 clicks. | Define en qué filtro de `/explorar` aparece. Sin comuna el servicio queda huérfano del filtro geográfico. Default al self cubre 80% de los casos. |
| 6 | `fotos` >= 1 | **Pasa a opcional al publicar** → placeholder en la card (icon Briefcase) + banner secundario "Agrega fotos a tu servicio" en el dashboard. Pasa a **pedido post-publicación** junto al banner de foto de perfil. | Subir fotos en mobile toma 2-5 min (galería / cámara + wait upload). Es la 2ª fricción más cara. La card ya maneja el estado "sin foto" (muestra placeholder Briefcase) — ver [pages/proveedor/index.tsx:1655-1660](pages/proveedor/index.tsx#L1655-L1660). /explorar lo mismo: card con placeholder. |
| 7 | `acepta_perros/gatos/otras` | **Agregar validación**: al menos 1 en true. Checkbox mascota es rápido (1-2 clicks). Default sugerido: todos marcados como true si categoría lo permite. | Hoy no hay validación → servicio puede quedar inconsistente (acepta cero mascotas). Fix es gratis UX (1-2 clicks con default on). |

### Conjunto obligatorio propuesto al publicar

1. Categoría (preseleccionada → 0 clicks si no cambia).
2. Título.
3. Precio desde.
4. Comuna cobertura (preseleccionada self → 0 clicks si no cambia).
5. Al menos 1 mascota (preseleccionadas las 3 → 0 clicks si no cambia).

**Total campos que el proveedor REALMENTE tiene que tocar**: 2 inputs (título + precio). El resto tiene defaults razonables que puede aceptar.

---

## ¿Qué mínimo exige la ficha pública y /explorar para no verse rotos?

Verificación contra el RPC `buscar_servicios` leído en vivo contra prod:

- **Precio**: la card muestra "Desde $X / unidad". `precio_desde` es NOT NULL en el schema → si pasamos de opcional a opcional-con-default, hay que mantener el obligatorio al publicar.
- **Título**: la card renderea `<h2>{titulo}</h2>`. Sin título = card vacía. Mantener obligatorio.
- **Categoría**: la card muestra la categoría pill (nombre + icono Lucide). Sin categoría = pill vacía. Mantener obligatorio (preseleccionada).
- **Comuna**: ficha muestra "Nombre • Comuna". Sin comuna = "Nombre • " con guión colgando + se cae del filtro `/explorar?comuna=X`. Mantener obligatorio (preseleccionada self).
- **Descripción**: ficha muestra bloque descripción con fallback del hero. La ficha ya hace fallback OK (ver `components/Servicio/ServiceDetailView.tsx` renderiza el bloque solo si hay contenido). **Puede estar vacía sin romper UI**.
- **Fotos del servicio**: card muestra placeholder con Briefcase icon si vacío. Ficha hero — verificar si el hero no colapsa.

Fallback para fotos del servicio en la ficha pública:
- Hoy el hero de `/servicio/[id]` usa `servicio.fotos[0]` para el fondo. Si falta, hay que agregar fallback: usar `getProxyImageUrl(proveedor.foto_perfil)` como background, o un gradiente accent con el icono de la categoría grande. Es un ajuste CSS + 1 condicional en el renderer del hero. No es bloqueante del cambio de regla pero hay que incluirlo en el mismo PR.

---

## Tiempo estimado mobile 360×640 con versión corta

Flujo "publicación mínima":

| Paso | Tiempo |
|---|---|
| Abrir modal (botón del dashboard) | 2s |
| Confirmar categoría preseleccionada o cambiar (dropdown) | 5-15s |
| Escribir título (10-20 chars) | 30-60s |
| Tipear precio (número) + confirmar unidad | 15-30s |
| Confirmar comuna preseleccionada o agregar más | 5-15s |
| Confirmar mascotas preseleccionadas (3 checkboxes marcados por default) | 5-10s |
| Click "Publicar" | 2s |
| **Total** | **~1:04 - 2:32 min** |

Reducción vs el flow actual (6-11 min): **80-85% menos tiempo**.

---

## Invitación a completar el resto después de publicar

Tras publicar el primer servicio, el proveedor regresa al dashboard → ve el tab "Servicios" con el nuevo servicio renderizado **más** una zona nueva de "checklist post-publicación" sobre el grid:

```
┌─────────────────────────────────────────────────────┐
│ ✓ Servicio publicado — ya aparece en Pawnecta       │
│                                                      │
│ Mejora tu ficha para recibir más consultas:         │
│                                                      │
│ □ Agrega una descripción (clientes ven el detalle)   │
│ □ Sube fotos del servicio (perfiles con fotos reciben│
│   3× más consultas)                                  │
│ □ Agrega tu foto o logo de negocio                   │
│                                                      │
│ [ Editar servicio → ]   [ Lo hago después ]         │
└─────────────────────────────────────────────────────┘
```

Cada checkbox del listado abre la sección correspondiente del `ServiceFormModal` **con la sección activa en la navegación lateral** (ya soporta `activeSection` via el sidebar que vimos en el inventory). Cerrar la lista con "Lo hago después" la oculta pero la mantiene disponible en el dashboard si cambia de idea.

Eventos GA4 nuevos a instrumentar (parte del PR de Fase 2.b):
- `checklist_post_publicar_visto` — mount del checklist.
- `checklist_item_click` — `{item: descripcion | fotos | foto_perfil}`.
- `servicio_completado` — todos los items del checklist resueltos.

---

## Impacto estimado

Si 14 caídos actuales + nuevos post-launch adoptan el flow corto:
- Supuesto: 50% publican vs 0% actual de los 14 (hipótesis). → **+7 proveedores activos** solo desbloqueando a los caídos existentes.
- Para campañas pagadas, el signup → publicación es el embudo dominante (el tutor no ve servicios si el proveedor no publica). Reducir 80-85% del tiempo del flow baja el churn pre-publicación significativamente.

---

## Scope si hay GO del PO

**PR** `publicacion-min` (<=13 chars), dependencia: después de merge Fix A `prim-serv-a`.

- Cambios en `ServiceFormModal.tsx`:
  - Reordenar `FORM_SECTIONS` → mínimo arriba, opcionales abajo con separator "Optimización post-publicación".
  - Elimina validación dura `descripcion >= 100 chars` del `handleSubmit`. Mantener límite `<= 1000 chars` para no explotar BD.
  - Elimina validación `fotos.length >= 1` del `handleSubmit`.
  - Agrega validación `(perros || gatos || otras) === true` con default todos = true.
  - Default `comunasCobertura = [proveedor.comuna]` al mount si vacío.
- Cambios en `pages/proveedor/index.tsx`:
  - Componente nuevo `ChecklistPostPublicar` que detecta servicios con descripción vacía / sin fotos / proveedor sin foto perfil, lo renderiza encima del grid.
- Cambios en `components/Servicio/ServiceDetailView.tsx`:
  - Fallback del hero cuando `fotos[0]` es null — gradiente accent + icono categoría grande.
- Cambios en `components/Explore/ServiceCard.tsx`:
  - Ya tiene placeholder Briefcase. Verificar que se vea decente sin foto (confirmación empírica con captura).

Estimación: ~3-4 h implementación + render-diff de 3 superficies (card /explorar, hero ficha, modal ServiceForm reordenado).

---

## Qué pide el PO del PO

1. GO explícito sobre convertir `descripcion` y `fotos` a opcional al publicar. Es cambio de regla producto — PO decide qué tradeoff hace entre "bajo volumen de servicios ricos" vs "alto volumen de servicios iniciales + completan después".
2. Confirmar el conjunto obligatorio reducido (5 campos, 2 que el user realmente toca).
3. Confirmar que el fallback del hero sin fotos es aceptable visualmente (lo redacto como diseño CSS en el PR, no es decision producto sino estética).
4. Confirmar que el checklist post-publicación es la forma correcta de empujar la descripción + fotos después, vs un banner tipo FotoRecordatorioBanner separado por item.
