# REGISTRO-PROVEEDOR-CORTO — Diagnóstico + propuesta

**Sprint**: Bloque D item 7 (cola activa PO 2026-12-07).
**Estado**: Pendiente del PO. **NO implementar hasta GO explícito**.
**Autor**: auditor Claude Opus 4.7.

---

## 1. Diagnóstico del wizard actual (`pages/register.tsx`, 1121 líneas)

### 1.1 Estructura: 4 pasos (1-3 input, 4 success screen)

| Paso | Rol | Título | Campos obligatorios (proveedor persona_natural) | Campos obligatorios (proveedor empresa) |
|---|---|---|---|---|
| 1 | Tutor + Proveedor | ¿Cómo quieres usar Pawnecta? | `rol` (radio) | `rol` |
| 2 | Tutor + Proveedor | Datos personales | nombre, apellido_p, apellido_m, email, password, passwordConfirm | + razonSocial, rutEmpresa (válido mod 11), nombreFantasia (opcional), giro (opcional), tipoEntidad='empresa' |
| 3 | **Solo Proveedor** | Datos de proveedor | comuna (strict lista), categoría (si `tipoPerfil='servicios'`), acepta política ✓ | + campos tienda si `tipoPerfil='tienda'\|'ambos'` (dirección, horario, sitio_web, zona_despacho, acepta_publicacion_tienda ✓) |
| 4 | Tutor + Proveedor | Success (post-signup) | — | — |

**Tutor** completa solo en el Step 2 (6 campos: nombre + apellido_p + apellido_m + email + password + confirm). No llega a Step 3.

**Proveedor persona_natural (más común)**: 11 campos obligatorios distribuidos en 2 steps + 1 checkbox política + 1 radio tipo_entidad.

**Proveedor empresa**: 13-15 campos (+razón social + RUT empresa + nombre fantasía + giro).

**Proveedor + tipo_perfil tienda/ambos**: 15-20 campos (+dirección + horario + zona_despacho + sitio_web + acepta_publicacion_tienda).

### 1.2 Validaciones que cortan el flow

**Pre-Step 1 → Step 2** (`proceedToStep2`):
- `rol` seleccionado.

**Pre-Step 2 → Step 3 / submit** (`proceedToNextStep`):
- `nombre || apellido_p || apellido_m || email || password || passwordConfirm` no vacíos.
- `password.length >= 8`.
- `password === passwordConfirm`.
- Si empresa: `razonSocial + rutEmpresa` + `validateRut(rutEmpresa)` (mod 11).

**Pre-submit final** (`handleFinalSubmit`, solo proveedor):
- Si `tipoPerfil='servicios'`: `categoria` seleccionada.
- Si `esTiendaWizard`: `aceptaPublicacionTienda=true`.
  - Si tienda física/mixta: `tiendaDireccion` no vacío.
  - Si tienda online/mixta: `tiendaSitioWeb` no vacío + `tiendaZonaDespacho.length >= 1`.
- `comunaQuery` no vacío (strict — error si no está en la lista de 346 comunas).
- Si `descripcion.trim().length > 0 && < 50`: error bloqueante.
- `aceptaPolitica=true`.

**Validación backend** (`/api/auth/signup`):
- Rate limit `authLimiter`.
- Email format.
- Rollback atómico si Auth OK pero INSERT en `proveedores`/`usuarios_buscadores` falla.

### 1.3 Eventos GA4 existentes (para medir abandono)

- `registro_paso_visto` (params: `{step, rol, tipoEntidad}`) — fire on `useEffect([step])`.
- `registro_proveedor_iniciado` — fire post-click Step 1 role=proveedor.
- `registro_proveedor_completado` — ⭐ KEY EVENT, fire post-success signup proveedor.
- `registro_tutor_completado` — ⭐ KEY EVENT, fire post-success signup tutor.
- `password_strength_change` — fire al escribir password si pasa umbral.

**Funnel actual** disponible en GA4: `registro_paso_visto step=1 → step=2 → step=3 → registro_proveedor_completado`. Abandono entre pasos es la métrica directa.

### 1.4 Tiempo estimado mobile 360×640 (sin smoke real)

Estimación conservadora por volumen de campos + scroll vertical:

- **Tutor**: ~90-120s (6 campos, 1 step de input).
- **Proveedor persona_natural sin tienda**: ~210-300s (~3-5 min — 11 campos, 3 steps, 1 selector categoría, 1 autocomplete comuna, política check, opcional descripción).
- **Proveedor empresa + tienda mixta**: ~360-540s (~6-9 min — 20 campos, zona_despacho multi-select, horario selector).

Smoke real contra preview mobile pendiente de Playwright local (la regla del PO 2026-12-07 dice "capturas en local contra el build de la rama" — scope sprint dedicado).

### 1.5 Hipótesis de abandono (cross-check con GA4 pendiente — PO)

- **Step 2 abandono alto** por: 6 campos de form + validación password confirm al final (user ingresa y descubre que debe repetir).
- **Step 3 proveedor abandono alto** por: autocompletado comuna strict (346 comunas, si tipea sin ver dropdown se bloquea el submit); checkbox política obligatorio a veces pasa desapercibido; sección tienda con 4-5 campos extra si no es el flow default del user.
- **Empresa abandono alto** por: RUT empresa con validación DV mod 11 (rechazos silentes si el user no sabe su DV).

Estos son hipótesis; GA4 Realtime + Funnels Exploration con los 4 steps vistos puede confirmar en qué step el proveedor real se cae más.

---

## 2. Propuesta de registro mínimo

### 2.1 Principio

**Lo mínimo para crear una cuenta** (cumple con requisitos legales + alcanza para onboarding post-registro) **se pide ahora**. **Lo demás se posterga al panel** con checklist "Mejora tu ficha" (ya existente, item 6 cola activa resuelto).

### 2.2 Campos que se piden ahora (registro mínimo propuesto)

**1 solo paso** (en vez de 3):

| Campo | Obligatorio | Validación |
|---|---|---|
| Rol (tutor / proveedor) | ✓ | Radio |
| Email | ✓ | Format válido + unique BD |
| Password | ✓ | Mín. 8 caracteres |
| Acepta Términos + Política | ✓ | Checkbox |

**Total**: 4 campos. Tiempo estimado mobile 360: **~30-45 segundos**. 6× más rápido que proveedor persona_natural actual.

### 2.3 Campos que se posterga al panel post-signup

| Campo | Cuándo se pide | Dónde |
|---|---|---|
| Nombre + apellido_p + apellido_m | Primer login al panel | Modal onboarding `/proveedor` o checklist "Mejora tu ficha" |
| Comuna | Primer login | Modal onboarding |
| Tipo entidad (persona/empresa) | Primer login | Modal onboarding |
| RUT empresa + razón social + giro | Primer login si tipo=empresa | Modal onboarding |
| Categoría principal | Al publicar primer servicio | Wizard "Primer servicio" (ya existe) |
| Descripción (bio) | Panel → "Mejora tu ficha" | Checklist ya expone este ítem |
| tipo_perfil (servicios/tienda/ambos) | Panel → "Mejora tu ficha" | Nuevo ítem del checklist |
| Campos tienda (dirección, horario, etc.) | Panel → sección Tienda | Modal dedicado si elige tipo_perfil tienda |

### 2.4 Cambio de regla de producto que implica

**Antes**: crear cuenta de proveedor exige datos legales + categoría + comuna + política.

**Después**: crear cuenta exige solo email + password + política. **Todos los demás datos son opcionales al momento de crear cuenta**; se pedirán progresivamente cuando el proveedor:
- Entre por primera vez al panel → modal onboarding con nombre + comuna + tipo_entidad (mínimo accionable para aparecer en catálogo).
- Publique su primer servicio → categoría + unidad_precio + descripción del servicio (ya hoy via wizard "Primer servicio").
- Quiera "activarse" (`estado='aprobado'` + aparecer en catálogo) → **requisito**: nombre + comuna + al menos 1 servicio publicado.

**Implicación downstream**:
- `pages/api/auth/signup.ts` debe aceptar payload parcial (nombre opcional) + crear fila `proveedores` con `estado='pendiente_onboarding'` (nuevo estado) hasta que complete onboarding.
- RPC `buscar_servicios` ya filtra por `estado='aprobado'`; proveedores `'pendiente_onboarding'` no aparecen en catálogo. Sin regresión visible.
- Admin panel: nueva pestaña "Pendientes onboarding" para ver proveedores signupeados sin completar. Nudge (crón email) a los 24h + 7d.

### 2.5 Impacto esperado

- **Conversion signup**: la literatura industria sugiere ~2-3× más signups con wizard de 1 campo vs 10+.
- **Abandono post-registro antes de primer servicio**: aumenta (usuarios signupean "para probar" y no vuelven), compensado por el nudge cron existente (`recordatorio-onboarding`).
- **Catálogo**: sin regresión (solo aprobados aparecen).

---

## 3. Propuesta visual (pendiente capturas)

### 3.1 Vista actual mobile 360×640 (3 pantallas secuenciales)

```
┌─────────────────────────┐    ┌─────────────────────────┐    ┌─────────────────────────┐
│ Step 1 (short)          │    │ Step 2 (long scroll)    │    │ Step 3 proveedor (long) │
│                         │    │                         │    │                         │
│ [radio Busco servicios] │ -> │ Tipo entidad: persona   │ -> │ Comuna: ___________     │
│ [radio Ofrezco]         │    │ Nombre: ___________     │    │ Categoría: v           │
│                         │    │ Apellido P: _______     │    │ Descripción (opt):     │
│ [Continuar]             │    │ Apellido M: _______     │    │ ___________________    │
│                         │    │ Email: ___________      │    │ [checkbox] política    │
└─────────────────────────┘    │ Password: ________      │    │                         │
                               │ Confirmar: ________     │    │ [Crear cuenta]          │
                               │ [Siguiente]             │    └─────────────────────────┘
                               └─────────────────────────┘
```

### 3.2 Vista propuesta (1 pantalla, same mobile viewport)

```
┌─────────────────────────┐
│ Pawnecta — Crear cuenta │
│                         │
│ Soy:                    │
│ [ ] Tutor / [ ] Proveedor│
│                         │
│ Email: ___________      │
│ Password: ________      │
│                         │
│ [✓] Acepto Términos +   │
│     Política de Privacidad│
│                         │
│ [Crear cuenta]          │
│                         │
│ Siguientes datos se     │
│ completan en el panel.  │
└─────────────────────────┘
```

**Capturas Playwright** contra el build local pendientes — regla del PO 2026-12-07 ("local contra build de la rama"). Scope aparte post-GO.

---

## 4. Riesgos + mitigaciones

| Riesgo | Mitigación |
|---|---|
| Emails fake / usuarios no-humanos signup masivo | Rate limit `authLimiter` + reCAPTCHA v3 (sprint propio si se detecta el patrón) |
| Proveedores signupeados que nunca completan onboarding | Nudge cron 24h + 7d (recordatorio-onboarding ya existe) |
| Métrica "proveedor aprobado" desalineada con "registros" | Dashboard admin PANEL-EMBUDO (item 10 ya cerrado) distingue registros vs. publicaron primer servicio |
| Backend `/api/auth/signup` rompe compat con llamadas existentes | Mantener payload actual compatible; nuevos campos opcionales con defaults |

---

## 5. Decisión pendiente del PO

1. **GO al enfoque** (registro de 4 campos vs 11-15 actual).
2. **Captura visual** si el PO quiere ver mock antes del código (Playwright local vs mock Figma vs código real).
3. **Scope de implementación**:
   - (a) Full refactor wizard + nuevos endpoints onboarding.
   - (b) Feature flag A/B (`NEXT_PUBLIC_REGISTRO_CORTO`) — mostrar 2 versiones del wizard por cohort.
   - (c) Rollout gradual (proveedor primero, tutor queda igual o también se simplifica).

**Estimación esfuerzo** (sin estimación precisa hasta GO del enfoque):
- (a) Full refactor: ~3-5 días (wizard + modal onboarding + endpoint + migration estado_pendiente_onboarding + specs e2e).
- (b) Feature flag A/B: +2 días sobre (a).
- (c) Rollout gradual: +1 día sobre (a).

---

**No implementar hasta GO explícito del PO.** Este documento es propuesta, cambia regla de producto.
