# COMUNA-TEXTO-LIBRE — diagnóstico + propuesta de fix

**Fecha**: 2026-12-09
**Origen**: PO reporta proveedor registrado 08-12 23:18 CLT con comuna "Santiago de Chile y online".
**Alcance**: read-only prod. Cero escritura. Fix propuesto va a SQL aparte y a sprint de UI.

---

## 1. ¿Por qué el campo acepta texto libre?

[`pages/register.tsx:871-888`](../../pages/register.tsx#L871-L888) usa un combobox tipo "typeahead": un `<input type="text">` con un dropdown de sugerencias filtradas desde `COMUNAS_CHILE` (346 comunas oficiales). El dropdown **sugiere** pero NO fuerza selección — el handler del submit envía `comunaQuery.trim()` ([L419](../../pages/register.tsx#L419)) sin validar que el valor esté en la lista.

- Validación client-side ([L359](../../pages/register.tsx#L359)): solo chequea que no esté vacío.
- Schema server-side ([`pages/api/auth/signup.ts:18`](../../pages/api/auth/signup.ts#L18)): `z.string().max(100).optional()` — ni blacklist ni whitelist.

En contraste, [`components/Proveedor/ServiceFormModal.tsx`](../../components/Proveedor/ServiceFormModal.tsx) sí fuerza selección de la lista (chips agregados solo desde `COMUNAS_CHILE`), por eso `servicios_publicados.comunas_cobertura[]` en prod tiene **0 valores fuera de la lista oficial** (ver sección 2).

---

## 2. Datos en prod (read-only, 2026-12-09)

### 2.1 `proveedores.comuna` — distinct por frecuencia

18 valores distintos. Los que NO calzan con `COMUNAS_CHILE`:

| comuna raw | proveedores | estado | observación |
|---|---|---|---|
| `"la Florida"` | 1 | aprobado | case mismatch — matchea via `lower()` en el RPC |
| `"Pte alto"` | 1 | aprobado | abreviatura — NO matchea "Puente Alto" |
| `"Santiago de Chile y online"` | 1 | aprobado | texto libre — caso del PO (registro 08-12) |
| `"(vacío)"` | 1 | aprobado | NULL — admin interno |

Los otros 14 valores (Santiago, Las Condes, La Florida, Providencia, Quilpué, Puerto Varas, San Bernardo, Quilicura, La Reina, Buin, La Cisterna, Pudahuel, Conchalí, Maipú) sí calzan.

### 2.2 `servicios_publicados.comunas_cobertura[]` — distinct unnest

22 valores distintos de `comunas_cobertura` entre servicios activos. **Todos** calzan con `COMUNAS_CHILE` — cero divergencia.

### 2.3 ¿Los 4 proveedores problemáticos quedan fuera de `/explorar`?

El filtro de comuna en el RPC `buscar_servicios` es:

```sql
AND (
    p_comuna IS NULL OR p_comuna = ''
    OR lower(p.comuna) = lower(p_comuna)
    OR lower(p_comuna) = ANY(SELECT lower(x) FROM unnest(s.comunas_cobertura) AS x)
)
```

Hay dos ramas: por `p.comuna` (el texto del proveedor) o por `s.comunas_cobertura[]` (el multi-select del servicio).

- `"la Florida"` → la rama `lower(p.comuna) = lower(p_comuna)` sí matchea un filtro por "La Florida" (case-insensitive). **No queda fuera** si el proveedor publica servicios.
- `"Pte alto"` → NO matchea ningún filtro oficial. **Solo aparece** si el servicio tiene `comunas_cobertura` con valores oficiales (ej. `['Puente Alto']`) — cosa que ServiceFormModal fuerza al agregar.
- `"Santiago de Chile y online"` → mismo caso: `p.comuna` no matchea ningún filtro, depende de `comunas_cobertura` del servicio.
- `"(vacío)"` → `lower(NULL) = …` → NULL → mismo caso.

**Hoy (2026-12-09)**: los 4 tienen `COUNT(servicios_activos) = 0`. Ninguno aparece en /explorar porque la primera condición del RPC es `s.activo = true`. En el momento en que publiquen su primer servicio, aparecerán vía la rama `comunas_cobertura[]` (que se setea desde la lista oficial). El valor "feo" en `proveedores.comuna` solo afecta el display del perfil del proveedor (`/proveedor/[id]`), no la discoverability.

Tamaño real del problema **hoy**: 4 proveedores con comuna no oficial, 0 servicios activos afectados, 0 impacto sobre `/explorar`. El riesgo es futuro: si cualquiera publica, su perfil mostrará texto pobre ("Pte alto", "Santiago de Chile y online").

---

## 3. Propuesta de fix

### 3.1 UI de registro (sprint CORTO, backlog)

**En [`pages/register.tsx`](../../pages/register.tsx) + [`pages/api/auth/signup.ts`](../../pages/api/auth/signup.ts) + `complete-registration.ts`**:

a. **Combobox pasa a comportamiento "must-match"**: el `<input>` queda deshabilitado para submit si `!COMUNAS_CHILE.includes(comunaQuery.trim())`. Mientras el user tipea, mostramos las sugerencias; el gate de submit valida membership estricta. Error visible: "Elige una comuna de la lista". El valor solo se persiste cuando viene de un click en una sugerencia (equivalente a los chips que ya usa ServiceFormModal — mismo helper `agregarComunaDesdeLista`).

b. **Opción explícita para proveedores online / nacionales**: agregar checkbox separado "Ofrezco servicios online o a todo Chile" junto al combobox. Cuando está activo, la UI oculta el requisito de comuna y guarda `comuna: NULL` + un flag nuevo `cobertura_nacional: true` en `proveedores`. En `/explorar`, un filtro adicional "Servicios online / a todo Chile" muestra esos resultados aparte.

c. **Validación server-side**: `signup.ts:18` + `complete-registration.ts:43` pasan de `z.string().max(100).optional()` a `z.enum(COMUNAS_CHILE_TUPLE).or(z.null())`. Reject hard si un cliente mandara un texto fuera de la lista (defensa en profundidad).

**Impacto**: usuarios nuevos no pueden quedar con texto libre. Sin migration (todos los valores existentes se pueden normalizar con el SQL abajo).

### 3.2 SQL de normalización de los 4 casos existentes (para apply en prod por el PO)

```sql
BEGIN;
SET LOCAL role = 'service_role';  -- bypass trigger proveedores_guard_fn (ver CLAUDE.md regla SQL staging/prod)

-- Antes
SELECT id, nombre_publico, comuna FROM public.proveedores
 WHERE id IN (
   '8ea78842-300c-43ca-b9e5-dcd6b2ff47c4',  -- "la Florida" → "La Florida"
   '8779c68b-14f3-435a-91a5-4d2031df02f7',  -- "Pte alto" → "Puente Alto"
   '614c4e77-f374-4505-aba3-e32fd3a47880'   -- "Santiago de Chile y online" → "Santiago"
 );

-- Normalización
UPDATE public.proveedores SET comuna = 'La Florida'
 WHERE id = '8ea78842-300c-43ca-b9e5-dcd6b2ff47c4' AND comuna = 'la Florida';

UPDATE public.proveedores SET comuna = 'Puente Alto'
 WHERE id = '8779c68b-14f3-435a-91a5-4d2031df02f7' AND comuna = 'Pte alto';

UPDATE public.proveedores SET comuna = 'Santiago'
 WHERE id = '614c4e77-f374-4505-aba3-e32fd3a47880' AND comuna = 'Santiago de Chile y online';

-- Verificación post
SELECT id, nombre_publico, comuna FROM public.proveedores
 WHERE id IN (
   '8ea78842-300c-43ca-b9e5-dcd6b2ff47c4',
   '8779c68b-14f3-435a-91a5-4d2031df02f7',
   '614c4e77-f374-4505-aba3-e32fd3a47880'
 );

COMMIT;
```

**NO incluyo `47ba31f9…`** (comuna NULL, admin interno — queda NULL, correcto). Para el proveedor del 08-12 (`614c4e77…`), el PO puede querer preguntarle si cubre "Santiago" u otra comuna específica antes del normalizado; dejo "Santiago" como propuesta razonable del valor observable, pero si el PO confirma que es otro, basta cambiar el valor del UPDATE.

### 3.3 Medida defensiva mientras el sprint UI aterriza

Opcional (parche inmediato): agregar un CHECK constraint a `proveedores.comuna` que valide membership de la lista oficial. **No recomiendo** sin antes aterrizar el sprint 3.1 — romperíamos signups si alguien ya está escribiendo libre + queda complejo de migrar cuando agreguemos nuevas comunas al país (muy raro, pero hecho — ej. Región de Ñuble, Ley 21.033). Preferible gate en app + schema enum en Zod.

---

## 4. Cierre

**Hoy no hay pérdida de discoverability**: los 4 casos tienen 0 servicios activos. El fix es preventivo para cuando esos proveedores publiquen + para evitar que entren nuevos casos (el del 08-12 fue el primer caso reciente).

**No hice escritura en prod.** El SQL de la sección 3.2 queda listo para que el PO lo corra en SQL Editor cuando confirme el valor del proveedor `614c4e77…`.

**Propuesta de prioridad** (backlog): sprint `comuna-strict-registro` (~2-3 horas) — must-match + checkbox online/nacional + schema enum. Puede ir en cola después del blog + REVOKE + HOME-MOVIL-V2.
