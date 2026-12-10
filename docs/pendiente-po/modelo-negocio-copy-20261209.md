# MODELO-NEGOCIO-COPY — revisión términos vs compromiso aprobado

**Fecha**: 2026-12-09.
**Alcance**: diagnóstico read-only de `pages/terminos.tsx` contra el compromiso aprobado por el PO el 2026-12-09 vespertino:
> "Publicar tu servicio y recibir clientes seguirá siendo gratis. Lo que sea pagado será siempre opcional."
> "Pawnecta no cobra comisión ni participa de tus pagos."

---

## 1. Qué dice hoy `pages/terminos.tsx`

Cláusulas relevantes al modelo de negocio:

- **L78** — "Pawnecta es un marketplace en línea que conecta a dueños de mascotas con proveedores de servicios verificados en Chile. La plataforma facilita la conexión entre usuarios y proveedores, pero no es parte de los acuerdos de servicio ni procesa pagos entre las partes."
- **L89-92** — Sección "Pagos": "En este MVP, Pawnecta no procesa pagos ni transacciones entre las partes. Todo pago, reembolso o cobro se acuerda y ejecuta entre Usuario y Proveedor de servicios, fuera de Pawnecta."
- **L120** — "La entrega del RUT y de la documentación solicitada puede ser requisito para activar o mantener funcionalidades (por ejemplo, publicar un perfil de Proveedor de servicios o contactar usuarios)."
- **L186** — Enumera "Tarifa, forma de pago, reembolsos y política de cancelación" como parte del acuerdo entre Usuario y Proveedor de servicios (no de Pawnecta).

No hay menciones de "comisión", "cobro", "tarifa Pawnecta", "plan premium", "destacar", "publicidad", "marcas" en los términos actuales.

---

## 2. Compromiso aprobado

**Landing `/publica` sección "¿Por qué es gratis?"**:
- "No cobramos comisión por tus clientes."
- "Publicar tu servicio y recibir clientes seguirá siendo gratis. Lo que sea pagado será siempre opcional."
- "Nos financiamos con publicidad de marcas del rubro y con opciones de mayor visibilidad para quien las quiera."

**FAQ landing + FAQ general** (nueva "¿Cómo gana plata Pawnecta?"):
- "Pawnecta no cobra comisión ni participa de tus pagos. Nos financiaremos con publicidad de marcas relacionadas con mascotas y con opciones voluntarias para destacar tu ficha. Publicar y recibir clientes seguirá siendo gratis."

**FAQ tutor** ("¿Usar Pawnecta tiene costo?"):
- "No. Buscar, contactar y reservar es gratis. Solo pagas el servicio, directo a quien lo presta."

**Footer home**:
- "Pawnecta es gratis para tutores y proveedores. Sin comisiones."

---

## 3. Veredicto del diagnóstico

**Cero contradicciones directas**. Los términos actuales ya afirman "no procesa pagos" y dejan "Tarifa, forma de pago, reembolsos" como acuerdo entre Usuario y Proveedor — coherente con "no cobra comisión".

**Ambigüedad menor en L120** (RUT como "requisito para activar o mantener funcionalidades como publicar un perfil"): tras el sprint `badge-f1` (2026-08-18) el signup proveedor es **auto-aprobado** y el RUT quedó como verificación **opcional del badge de identidad**, NO como condición para publicar. El texto del término quedó desactualizado del flujo real pero no contradice el compromiso "publicar seguirá siendo gratis" (gratis ≠ sin requisitos; el badge opcional es gratis también). Recomendación: clarificar L120 en sprint aparte para alinear con el comportamiento actual, no urgente.

**Gap de cobertura** (no contradicción): los términos NO contemplan hoy canales de monetización mencionados en el compromiso (publicidad de marcas + opciones voluntarias para destacar ficha). Cuando se activen esos canales, los términos deberán actualizarse para reflejar: (a) presencia de publicidad de terceros con política de privacy/cookie compliance, (b) condiciones de servicios opcionales de destaque. Mientras no se activen, cero obligación de agregarlos.

---

## 4. Recomendación

- **Hoy**: ningún ajuste bloqueante. El compromiso de /publica y el footer son consistentes con los términos actuales.
- **Deuda chica (BACKLOG)**: clarificar L120 de `pages/terminos.tsx` para precisar que el RUT es para el badge de identidad opcional, no para habilitar la publicación.
- **Deuda mediana (al momento de monetizar)**: agregar secciones a términos cuando se encienda publicidad o destaques — vinculado al sprint futuro `MONETIZACION-DRAFT-TERMINOS`.

Ninguna acción requiere GO urgente del PO. Diagnóstico cerrado.
