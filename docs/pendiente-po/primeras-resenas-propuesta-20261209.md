# PRIMERAS-RESEÑAS — propuesta inicial

**Fecha**: 2026-12-09.
**Origen**: pedido PO 2026-12-09 vespertino. Prioridad media. Solo propuesta, cero implementación.
**Hecho que la motiva**: lectura prod-ro 2026-12-09 reporta **0 reseñas aprobadas**. Franja de confianza home no puede mostrar "Reseñas reales" hasta que haya al menos un puñado.

---

## 1. Gate actual de reseñas en Pawnecta (lo que ya existe)

Verificado en `components/Service/ReviewModal.tsx` + `components/Service/ReviewForm.tsx` + lógica en BD:

- Solo pueden escribir evaluaciones usuarios con contacto previo al proveedor (`contactos` + `conversations`).
- Cada evaluación pasa por moderación (`estado='pendiente'` → `'aprobada'` o `'rechazada'` por admin).
- `evaluaciones.usuario_id` referencia `auth.users.id`; un mismo usuario no puede evaluar dos veces el mismo servicio (unique constraint).

Deuda conocida ya aterrizada en `CLAUDE.md`: el gate hoy se dispara por count de filas en `contactos` matcheando `auth_user_id + servicio_id`. Un atacante autenticado podría abrir un chat trivial con un proveedor para gatillar `conversations` row + auto-moderar. Sprint dedicado propone mover el gate a evidencia fuerte (reserva F1/F2 confirmada + fecha pasada); por ahora es moderación humana estricta.

**Problema real**: proveedores tienen clientes fuera de Pawnecta (clientes históricos pre-plataforma, referidos, etc.) y no tienen un canal natural para pedirles una reseña dentro de Pawnecta.

---

## 2. Propuesta: link para compartir desde el panel

### 2.1 Qué añade

- En el panel del proveedor (`/proveedor`, sección "Mejora tu ficha" o módulo propio), un botón "Invitar a un cliente a evaluarme".
- Al hacer click, se genera un link firmado tipo `https://www.pawnecta.com/evaluar/{token}` que el proveedor comparte por su canal (WhatsApp, email, en persona).
- El tutor que entra al link ve una página corta con:
  - Ficha pública del proveedor (nombre, foto, servicios).
  - Form de evaluación (rating 1-5 + comentario, igual al ReviewForm existente).
  - Explicación: "El proveedor te invitó a dejar tu opinión."
- La reseña queda en `estado='pendiente'` + flag nuevo `invitada_por_proveedor=true` → moderación humana obligatoria (más estricta porque el gate de contacto queda sorteado).

### 2.2 Controles anti-fraude

El vector obvio: un proveedor comparte el link consigo mismo o con 5 amigos y sube su rating a 5.0 el día 1.

- **Captcha hCaptcha** en la página /evaluar/{token} (gratis hasta ciertas request/mes).
- **Rate limit por IP**: máximo 1 evaluación del mismo IP hacia el mismo proveedor cada 30 días.
- **Rate limit por link**: máximo N usos por link firmado (propuesta: N=10, configurable).
- **Token firmado con TTL**: expira a los 60 días desde emisión (fuerza al proveedor a regenerar + implica interacción real reciente).
- **Device fingerprint básico**: capturar `fingerprintjs` client-side → marcar reseñas con fingerprint repetido para revisar manualmente.
- **Email obligatorio del evaluador**: si no está autenticado, pedir email; si el email termina siendo el mismo del proveedor o idéntico a otra evaluación del mismo servicio → rechazar auto.
- **Moderación humana obligatoria**: todas las reseñas via invitación entran como `pendiente` y requieren revisión antes de aprobarse. Admin ve el `invitada_por_proveedor=true` flag en el panel de moderación + puede pedir prueba del contacto si sospecha.
- **Rate limit por proveedor**: máximo 30 reseñas via invitación / mes para evitar flood masivo. Alertar admin a los 20.

### 2.3 Cómo se relaciona con el gate actual

- **Gate existente (contacto Pawnecta)** sigue vigente para reseñas no invitadas. Un tutor que buscó, contactó y reservó puede dejar reseña sin necesidad de link.
- **Link del proveedor (nuevo)** es un segundo canal, con moderación humana obligatoria. No reemplaza el gate, lo complementa.
- **Badge futuro "Reseña verificada por Pawnecta"**: aplicable solo cuando la reseña viene del gate fuerte (reserva confirmada + fecha pasada, sprint pendiente). Reseñas via invitación muestran un badge diferente tipo "Cliente del proveedor" (más honesto — no afirma que Pawnecta puso al cliente ahí).

### 2.4 Lo que NO entra en esta propuesta

- Automatización masiva "pide reseñas por email a tus últimos 50 clientes". Solo link manual.
- Incentivos del tipo "deja reseña y recibe descuento". Probable que distorsione.
- Importar reseñas desde Google Maps / otros. Fuera de alcance.

---

## 3. Estimación

- Backend: endpoint firma link + endpoint recibe evaluación invitada + migration columna `invitada_por_proveedor` + rate limits. **~1 día.**
- Frontend proveedor: botón + modal share + link copiar. **~0.5 día.**
- Frontend evaluador: página /evaluar/{token} + captcha + moderación banner. **~0.5 día.**
- Admin panel: columna para distinguir reseñas invitadas + filtro + alerta. **~0.5 día.**
- Total **~2.5 días** (prioridad media per PO; no bloqueante para campañas).

---

## 4. Lo que el PO decide

- **a) GO a la propuesta completa** como está, auditor arranca sprint dedicado.
- **b) GO a versión reducida**: solo link manual + captcha + moderación humana, sin fingerprint ni rate limits automáticos. Más rápido pero más vulnerable a fraude.
- **c) GO a solo el link + ningún gate anti-fraude por ahora** (cobertura solo moderación humana). Solo viable si el flujo se usa muy poco y el admin puede revisar 1x1.
- **d) Rechazo**: diferir hasta que tengamos N reseñas vía gate existente (ej. post F1/F2 strong gate).

Zero implementación hasta GO explícito.
