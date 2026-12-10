# VERIFICACION-IMPULSO — propuesta inicial

**Fecha**: 2026-12-09.
**Origen**: pedido PO 2026-12-09 vespertino. Prioridad media. Solo propuesta, cero implementación.
**Hecho que la motiva**: lectura prod-ro 2026-12-09 reporta **1 de 31 proveedores verificado** (3.2% adopción). Franja de confianza home no puede mostrar "Identidad verificada" hasta que la adopción sea no-trivial.

---

## 1. Qué es "Identidad verificada" hoy

Verificado en `CLAUDE.md § Ejes independientes estado vs verificacion_estado`:

- Dos columnas: `proveedores.verificacion_estado` (`sin_enviar` → `pendiente` → `aprobado` / `rechazado`) + `proveedores.rut_verificado` (bool).
- El badge renderiza con `COALESCE(rut_verificado, false) OR verificacion_estado='aprobado'` en 3 superficies (cards `/explorar`, ficha pública `/proveedor/[id]`, perfil).
- Es **opcional**: NO condiciona publicar, aparecer en catálogo, ni recibir reservas. Es puro incentivo — badge de confianza.
- Flujo: proveedor sube foto carnet frontal + dorso desde su panel → `verificacion_estado='pendiente'` → admin revisa en panel admin (tab "Verificaciones" en `ProveedorApprovalList.tsx:197-198`) → `UPDATE verificacion_estado='aprobado', rut_verificado=true`.

**Problema hoy**: 97% de proveedores no inició el flujo (ni subió carnet). No hay fricción activa que los empuje — está escondido en el panel sin cue visual fuerte.

---

## 2. Propuesta de impulso

### 2.1 Destacar en "Mejora tu ficha" (`pages/proveedor/index.tsx`)

El módulo "Mejora tu ficha" es un checklist de pasos accionables que el proveedor ve al tope de su panel. Hoy tiene items como "Agrega foto de perfil", "Publica tu primer servicio", etc.

- Agregar un **nuevo item** al checklist: **"Verifica tu identidad"**.
- Icono Lucide `ShieldCheck`.
- Copy breve: "Sube tu carnet frontal + dorso. Los tutores confían más en proveedores verificados."
- Badge visual tipo "+30% de solicitudes" (copy honesto — ajustable al dato real cuando haya).
- CTA primario: "Verificar ahora" → navega a la sección de upload carnet en el panel.
- Se marca "completo" cuando `verificacion_estado='aprobado'`. Mientras está en `pendiente`, muestra "En revisión" + estimación "24-48h".

### 2.2 Destacar en el panel del proveedor (sección propia)

- Agregar un **módulo "Confianza"** debajo de "Mejora tu ficha" — tarjeta visual con el estado actual del badge + CTA para activarlo si falta.
- Estados visibles:
  - `sin_enviar`: fondo gris, icono outline ShieldCheck, CTA "Verificar identidad" primario.
  - `pendiente`: fondo amarillo tenue, icono amarillo, texto "En revisión (24-48h)".
  - `aprobado`: fondo verde tenue, icono verde, texto "Identidad verificada — tu ficha muestra el sello".
  - `rechazado`: fondo rojo tenue, texto "Rechazado: {motivo}" + CTA "Volver a intentar".

### 2.3 Copy en cards del catálogo

- Al tope del grid en `/explorar`, un mensaje una vez por sesión del tutor: "Los proveedores con sello azul han verificado su identidad con Pawnecta." — dismissable.
- NO condicionar ranking a `verificacion_estado` (todavía). Si en el futuro hay suficiente adopción, el sort puede priorizar verificados — aterriza en sprint separado.

### 2.4 Correo oportuno

- En el correo "Bienvenida proveedor" (ya existe) o un correo nuevo "Tu ficha necesita el sello azul" a los 7 días del signup, mandar CTA único a verificar.
- Respeta `email_opt_outs` + idempotencia (columna `email_verificacion_impulso_at`).

---

## 3. Confirmar el flujo end-to-end en staging

Pedido PO explícito: "confirma que el flujo de subir el carnet funciona de punta a punta en staging (incluida la vista del admin, que tenía la imagen rota)".

### 3.1 Bug conocido pre-existente (CLAUDE.md § Bugs conocidos)

> Admin verificación de carnet — imagen rota en prod. `components/Admin/ProveedorApprovalList.tsx:376,384` renderiza `<img src={prov.foto_carnet}>` con URLs `/storage/v1/object/public/documents/...` guardadas en BD. El bucket `documents` es **privado** → el endpoint `/object/public/` retorna 400 "Bucket not found" para buckets privados. El upload en `pages/proveedor/index.tsx:771-789` usa `getPublicUrl()` que genera URLs cosméticamente "públicas" pero inválidas para bucket privado. Fix: cambiar el upload a guardar el `path`; en el render del admin, `await supabase.storage.from('documents').createSignedUrl(path, 60)`.

Este bug **bloquea** la verificación admin: aunque el proveedor suba el carnet, el admin no puede ver la imagen → no puede aprobar → el badge nunca se activa. Posiblemente explica por qué solo 1/31 está verificado hoy (el único verificado podría ser legacy pre-bug, o un flujo manual donde el admin pidió el carnet por otro canal).

### 3.2 Plan de verificación staging

Smoke en staging antes del push de impulso:
1. **Login proveedor nuevo** (cuenta QA `acanocts@gmail.com` en staging per `CLAUDE.md § Testing con múltiples cuentas`).
2. **Subir carnet frontal + dorso** desde `/proveedor` sección "Verificación identidad".
3. **Verificar en BD** (via MCP staging-rw):
   - `SELECT verificacion_estado, foto_carnet, foto_carnet_dorso FROM proveedores WHERE auth_user_id = <uid>` → `verificacion_estado='pendiente'`, paths guardados.
4. **Login admin** (tab Verificaciones).
5. **Verificar que se renderizan ambas imágenes** → si rotas (es lo esperable hoy), ver que ese es el bug conocido.
6. **Aprobar desde admin** → `verificacion_estado='aprobado'`, `rut_verificado=true`.
7. **Volver al proveedor** → ver badge activo + copy "Identidad verificada".

### 3.3 Decisión sobre el fix admin-image

- **Opción A — Fix el bug antes del push de impulso**: migrar upload a guardar `path`, render admin con `createSignedUrl`. Sprint ~0.5 día. Sin este fix, el impulso trae proveedores al flujo pero el admin no puede completarlo — frustración acumulada.
- **Opción B — Impulso + workaround admin**: admin pide al proveedor envío por chat/email del carnet + verifica a mano. Zero fix de código, mucho trabajo manual, riesgo privacy.
- **Recomendación**: Opción A. El bug ya está diagnosticado + el fix es standard (createSignedUrl TTL 60s para render admin + path stored vs URL cosmética). Hacerlo primero multiplica el ROI del impulso.

---

## 4. Estimación

- **Fix admin-image** (opción A): ~0.5 día (migration upload path + render admin signed URL + smoke staging).
- **Item "Verifica tu identidad" en Mejora tu ficha**: ~0.5 día.
- **Módulo "Confianza" panel proveedor**: ~0.5 día.
- **Copy una-vez-por-sesión /explorar**: ~0.25 día (reusa dismissibles existentes).
- **Correo 7 días post-signup** (si PO GO): ~0.5 día.
- **Total mínimo (sin correo)**: ~1.75 días.
- **Total con correo**: ~2.25 días.

Prioridad media per PO; no bloqueante para campañas.

---

## 5. Lo que el PO decide

- **a) GO a la propuesta completa** (incluye correo + fix admin-image), auditor arranca.
- **b) GO reducido**: solo fix admin-image + item "Mejora tu ficha" + módulo Confianza, sin correo ni copy /explorar. Más chico.
- **c) GO solo fix admin-image** (destrabar el flujo que existe); impulso UI aterriza en sprint posterior.
- **d) Rechazo**: diferir hasta tener más señales de que la adopción baja por algo distinto al bug admin.

Zero implementación hasta GO explícito.
