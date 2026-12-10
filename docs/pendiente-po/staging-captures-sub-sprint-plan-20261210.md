# Staging captures sub-sprint — plan

**Fecha**: 2026-12-10.
**Trigger**: post-merge CARDS-MOVIL #323.
**Prioridad**: ALTA (campaña Meta espera landing completa).

## Scope (per PO 2026-12-10)

Capturas reales de staging para completar los 7 slots placeholder de `/publica`:
- `seccion2_agenda` → agenda del proveedor con 6-8 reservas semana.
- `seccion3_chat` → conversación chat con tutor (4-6 mensajes).
- `seccion4_stats` → estadísticas creíbles (vistas, contactos).
- `seccion5_resenas` → ficha con 2-3 reseñas (placeholder PO dijo que no calzaba traslado — captura real sí calza).
- `seccion6_perfil` → perfil público completo.
- `paso1` → captura formulario de registro.
- `paso2` → captura wizard publicar servicio.
- `paso3` → captura bandeja de solicitudes.

## Data requirements (ficticia, solo staging)

PO exige:
- Nombres ficticios genéricos ("Carla M.", "Diego R.", etc).
- Sin RUT, teléfonos, emails reales.
- **Cero data en prod**.

### Seed script scope

Archivo: `scripts/seed-staging-landing-captures.ts` (TypeScript, idempotente).

Entidades a crear en staging:
1. **Proveedor QA** (si no existe): usar `acanocts@gmail.com` (auth_user_id ya existente) + poblar fields faltantes (bio, foto_perfil del banco verificada, galeria, ocupacion).
2. **6-8 servicios_publicados** del proveedor con agenda F1/F2 activa.
3. **Agendamientos**: 6-8 reservas semana en estado `confirmada` / `pendiente` / `realizada` mix:
   - Fechas: lunes a domingo próximos (idempotente usando `date_trunc('week', now()) + offset`).
   - Tutores ficticios: "Carla M.", "Diego R.", "Valentina S.", "Matías F.", "Josefa P.", "Gonzalo T.".
4. **1 Conversation** entre proveedor y "Carla M." con 4-6 messages:
   - Último mensaje del proveedor.
   - Timestamps espaciados ~5 min cada uno.
   - Copy natural tipo "Hola Carla, confirmamos reserva para el martes".
5. **Visitas**: `servicios_publicados.visitas_mes = N`, `visitas_total = M` creíbles (ej. 234 y 1847).
6. **Contactos**: 3-5 rows en `contactos` con `canal='mensaje'` o `'whatsapp'`.
7. **Evaluaciones**: 2-3 reviews en `evaluaciones` tabla:
   - Rating 5, 4, 5 estrellas.
   - Comentarios tipo "Excelente servicio, mi perro quedó feliz" (sin PII).
   - Usuario `acanocts+tutor@gmail.com` como autor.

Idempotencia:
- Antes de INSERT, SELECT por `id`/key predecible (ej. `titulo=Seed-Reserva-Lunes`).
- UPSERT via `on_conflict` donde posible.
- Al re-ejecutar: cero duplicados, cero error.

### Cleanup

El script NO borra data real. Para cleanup manual pre-regen: `DELETE FROM ... WHERE titulo LIKE 'Seed-%'` (patrón a documentar).

## Captures (Playwright MCP)

Viewports: 390px (mobile) + 1440px (desktop).

Pages a capturar:
| slot | URL | viewport | área |
|------|-----|----------|------|
| seccion2_agenda | /proveedor (tab agenda) | 1440 + 390 | agenda widget semana |
| seccion3_chat | /mensajes (conversación Carla M.) | 390 | chat completo |
| seccion4_stats | /proveedor (dashboard stats) | 1440 | widget stats |
| seccion5_resenas | /servicio/{id} (ficha pública) | 390 | bloque reseñas |
| seccion6_perfil | /proveedor/{id} (perfil público) | 1440 + 390 | encabezado + servicios |
| paso1 | /register wizard step 1 | 390 | formulario |
| paso2 | /proveedor (PrimerServicioWizard paso categoría) | 390 | wizard |
| paso3 | /proveedor (solicitudes tab) | 390 | bandeja |

## Image processing

Por captura:
1. Recortar a lo relevante (crop sharp).
2. Wrap en frame CSS/SVG (phone frame o browser frame según viewport).
3. Optimizar a webp (lado mayor ≤1200 px, ≤100 KB).
4. Alt text descriptivo tuteo (ej. "Vista mobile de la agenda del proveedor con reservas de la semana").
5. Guardar en `public/landing/*.webp`.

## Frame CSS/SVG

Mobile frame (390px):
- Rounded rectangle con border + shadow.
- Notch top center.
- Camera dot.

Desktop frame (1440px):
- Browser top bar con 3 dots (close/min/max).
- URL bar con "pawnecta.com/..." truncado.

Componente nuevo: `components/Landing/DeviceFrame.tsx` con prop `type="mobile"|"desktop"`.

## Caption "Imágenes referenciales"

Debajo de cada captura, texto chico (text-xs text-slate-500) "Imágenes referenciales".

Implementación: `LandingImageBlock` agregar prop opcional `caption` o componente wrapper nuevo.

## Entregable PR

- Branch: `landing-captures` (16 chars, OK).
- Commits:
  1. `scripts/seed-staging-landing-captures.ts` + README.
  2. `components/Landing/DeviceFrame.tsx`.
  3. 7-8 webp captures en `public/landing/`.
  4. `lib/landingContent.ts` src paths + caption.
  5. `pages/publica.tsx` renderizar frames + caption.
- Evidencia PR: captura 1440 + 390 de `/publica` full page (pre vs post).
- CI verde → merge autónomo per PO GO.

## Riesgos

- La seed inserta data fija. Si el PO decide cambiar nombres ficticios, re-ejecutar seed + regen captures.
- Si staging tiene data real que choca con los IDs predecibles del seed, idempotencia puede fallar. Necesita `--force` flag opcional en seed script.
- Frames CSS/SVG caseros vs frames pre-existentes (Mockuphone, etc) — PO dijo "simple... hecho en CSS o SVG" → usar propios, sin dependencia externa.

## Siguiente acción

Ejecutar post-merge CARDS-MOVIL #323.
