# PRIMER-SERVICIO — Diagnóstico corto (Fix A reorientado)

**Fecha**: 2026-12-02. **Lectura**: `supabase-prod-ro` + código local. **Zero PII**.

**Meta del sprint**: elevar `proveedores aprobados CON ≥ 1 servicio activo`. No "perfil completo".

---

## 1. Clasificación de los 16 caídos (lectura prod)

Query ejecutado 2026-12-02 21:40 UTC:

| Clase | Count | % |
|---|---|---|
| **Nunca creó un servicio** | **14** | **87.5%** |
| Creó un servicio y lo desactivó | 2 | 12.5% |
| Creó un servicio y fue eliminado | 0 | 0% |

**Hallazgo dominante**: 14 de 16 **nunca abrieron el flow productivo de publicar** (o lo abrieron y abandonaron sin guardar). El sprint tiene que atacar el barrier entre "entré al dashboard" y "primer servicio publicado".

---

## 2. ServiceFormModal — campos obligatorios y pasos

**Tamaño**: 3126 líneas, un único componente. **No es wizard multi-step** — es modal con 7 secciones scrolleables en un sidebar, con navegación lateral.

**Secciones** (orden visual, de `SECCIONES` top del archivo):

| # | Slug | Label | Obligatorio |
|---|---|---|---|
| 1 | info-basica | Información básica | ✅ sí |
| 2 | precio | Precio y disponibilidad | ✅ sí |
| 3 | agenda | Agenda | ❌ no |
| 4 | mascotas | Mascotas aceptadas | ✅ sí |
| 5 | comunas | Comunas de cobertura | ✅ sí |
| 6 | campos-categoria | Campos por categoría | ❌ no |
| 7 | fotos | Fotos | ✅ sí |

**5 obligatorios, 2 opcionales**.

**Validaciones que cortan el envío** (grep de `toast.error` + `if (!...) return`):

| Campo | Línea | Validación |
|---|---|---|
| `categoriaId` | L358 | Autoselect primera categoría si falta; sin UI block |
| `titulo.trim()` | L655 | `"El título es obligatorio."` |
| `precioDesde` | L696 | `"El precio desde es obligatorio."` |
| `duracionSlotMin` (si F1 activo) | L709 | Rango de opciones predefinido |
| `capacidadSlot` (si F1) | L712 | 1-20 entero |
| `anticipacionMinHoras` (si F1) | L715 | 0-168 entero |
| `anticipacionMaxDias` (si F1) | L718 | 1-365 entero |
| Fechas excepciones agenda (si F1) | L751 | `e.fecha` requerido en cada excepción |
| `capacidadEstadia` (si F2) | L789 | 1-20 entero |
| `anticipacionMinDias` (si F2) | L792 | 0-30 entero |
| `anticipacionMaxDiasEstadia` (si F2) | L795 | 1-730 entero |
| `minNoches` (si F2) | L798 | 1-90 entero |
| `maxNoches` (si F2) | L805 | 1-365 entero |
| `cancelacionMinHorasAntes` (si F2) | L818 | 0-168 entero |
| Bloqueos agenda (si F2) | L847 | `b.fecha` y `b.fecha_fin` requeridos |

**Observación crítica sobre agenda**: los 11 validadores de agenda F1/F2 **solo corren si agenda está activa**. Un proveedor que deja "Agenda" en off (opcional) no los enfrenta. Pero **si activa agenda, enfrenta 11 validaciones numéricas con rangos** que puede fallar sin saber qué está mal.

**Campos obligatorios REALES que impiden guardar el servicio** (sin activar agenda):

1. Categoría (preseleccionada → OK)
2. Título (string no vacío)
3. Precio desde (entero)
4. Al menos una mascota aceptada (perros / gatos / otras) — ¿validación visible? → **no está en el grep inicial, hay que confirmar**.
5. Comuna base (del proveedor, no del servicio) — ya existe en `proveedores`.
6. Al menos una comuna de cobertura — ¿validación visible? → confirmar.
7. Al menos 1 foto del servicio — ¿validación visible? → confirmar.

**Gap para la propuesta b)**: la lista "mínima" real del flow depende de si (4), (6), (7) tienen validación dura. Si no la tienen, un proveedor puede llegar al submit con mascotas vacío y pasa → el backend decide si acepta. Si la tienen, son obligatorios de verdad.

---

## 3. Tiempo estimado de llenado mobile 360×640

Estimación basada en el inventario de campos (sin instrumentación real):

| Sección | Campos a tocar | Tiempo mobile estimado |
|---|---|---|
| info-basica | Categoría (preseleccionada) + Título (10-20 chars) + Descripción (párrafo típico 2-4 líneas) | 2-3 min |
| precio | Precio desde (número) + unidad (dropdown) + opcionalmente precio_hasta | 30s-1 min |
| mascotas | 3 checkboxes | 10s |
| comunas | Buscador + selección de N comunas de cobertura (típico 3-5) | 1-2 min |
| fotos | Upload desde galería o cámara, 1-3 fotos, reintento posible | 2-5 min (incluye wait de upload) |
| **Total mínimo** (saltando opcionales) | — | **6-11 min** |

Plus: scroll por el sidebar lateral (7 items en 360px es apretado), la barra de progreso arriba, cierres accidentales del modal por tap fuera, fotos que fallan por tamaño/formato.

**Conclusión**: el flow mínimo es **largo para mobile**. Un proveedor que decide abandonar entre el momento "abrí el formulario" y "lo envío" tiene ~7-11 min de ventana de fuga.

---

## 4. Dashboard proveedor — qué ve hoy un aprobado con cero servicios

[pages/proveedor/index.tsx:1636-1647](pages/proveedor/index.tsx#L1636-L1647) — **empty state actual**:

```
Icon Briefcase (slate-300, 32px, en círculo slate-50 64px)
Heading: "No tienes servicios publicados"
Subtitle: "Ofrece hospedaje, guardería, paseos o visitas para empezar a ganar clientes."
Button: "Crear mi primer servicio" (pill accent-600)
```

**Observaciones**:
- Está DENTRO del tab "Servicios", no en el top del dashboard. El proveedor tiene que navegar al tab primero.
- El CTA es visible pero la copy de beneficio es tibia ("empezar a ganar clientes" — genérico, no dice cuándo, no dice cuánto, no diferencia valor).
- **El botón arriba del tab** ([L1626](pages/proveedor/index.tsx#L1626)): copy mobile es literal `"Nuevo"` (`<span className="sm:hidden">Nuevo</span>`). Confirma la observación del PO. En desktop dice "Publicar nuevo servicio".
- **Contexto arriba**: antes del tab Servicios está la barra "Perfil completo" con porcentaje + widget nudge. El proveedor con 0 servicios ve "Perfil 50%" o similar, lo que empuja hacia completar foto/bio ANTES que a publicar servicio. **Desalineado con la meta del sprint** — la barra priming empuja a pulir perfil en lugar de publicar.

---

## 5. Medición apertura vs envío del formulario

**No existe**. Único evento GA4 relacionado: [components/Proveedor/ServiceFormModal.tsx:1022](components/Proveedor/ServiceFormModal.tsx#L1022) `trackEvent('servicio_publicado')` disparado al guardar con éxito. Cero eventos para:
- Apertura del modal (click en CTA).
- Sección activa cambia (navegación por el sidebar).
- Submit intentado con error (`toast.error` dispara pero no GA4).
- Abandono (cerrar modal sin guardar).

**Consecuencia**: imposible saber qué porcentaje de proveedores ABREN el formulario y NO publican. Imposible saber en qué paso abandonan. Esto es el gap principal de observabilidad para el sprint. Se cubre con el punto 2.c) del plan.

Instrumentación propuesta (orden del PO en el punto 2.c):

| Evento | Dispara en |
|---|---|
| `publicar_cta_visto` | Mount del CTA primario del dashboard cuando servicios.length === 0 |
| `publicar_modal_abierto` | handlePublishClick ejecutado (dashboard o /explorar o cualquier entry) |
| `publicar_seccion_completada` | Transición a siguiente sección obligatoria sin error (una emisión por sección) |
| `publicar_error_validacion` | Cada `toast.error` del handleSubmit, con `{campo: string, seccion: string}` |
| `servicio_publicado` | ✅ Ya existe en L1022 |

---

## 6. Flow actual visual resumido

```
Signup wizard (OK para 16/16) →
    Aprobado automático (post badge-f1) →
        Dashboard /proveedor →
            Tab "Perfil" (default?) con barra progreso + nudges →
                Priming empuja a completar foto/bio →
                    [Decisión del user: completar perfil vs ir a publicar] →
                        (14 de 16 nunca llegaron al segundo caso)

Si llega: Tab Servicios → Empty state con CTA "Crear mi primer servicio" →
    Click → Modal 3126 líneas, 7 secciones, 5 obligatorias →
        6-11 min mobile si todo va bien →
            Submit success → trackEvent('servicio_publicado')
```

**Fugas conocidas del flow**:
1. Tab default del dashboard priming perfil, no publicar. (Hipótesis — confirmar leyendo el tab default — próximo paso del plan).
2. Botón mobile "Nuevo" sin contexto (fuera del empty state).
3. Formulario mobile largo, cero progreso guardado automático si cierra.
4. Agenda opcional pero visible como sección #3 — puede confundir al proveedor que cree que la tiene que configurar para publicar.
5. Cero feedback de "qué me falta" si llega al submit con un obligatorio vacío (toast rojo + sin indicador visual en el sidebar lateral).

---

## 7. Mapa a implementación (puntos del PO)

- **2.a)** Dashboard CTA primario "Publica tu primer servicio" para `servicios.length === 0`. Sube arriba del dashboard (fuera del tab), copy beneficio claro, botón mobile con texto completo. **Autónomo**.
- **2.b)** Propuesta de publicación mínima — categoría + título + precio + comuna base + 1 comuna cobertura + 1 mascota aceptada. Sin foto, sin descripción >50 chars, sin agenda. El resto se completa en pasos post-publicación. **Cambia regla de producto → GO del PO**.
- **2.c)** 5 eventos GA4 nuevos (listados arriba). **Autónomo**.
- **2.d)** Foto como segundo paso post-publicación — banner secundario en dashboard "Agrega tu foto o logo" con selector directo + capture mobile + HEIC + auditoría fallas. **Autónomo**.
- **2.e)** Respeto `--cookie-banner-h` en todo banner / sticky nuevo. Patrón canónico `style={{ bottom: 'var(--cookie-banner-h, 0px)' }}` ya en uso en 6 componentes. **Parte de a + d**.

**Deltas aún no verificados** (hacer al implementar):
- Tab default del dashboard proveedor (¿es Perfil o Servicios? — puede requerir cambio).
- Validaciones duras de mascotas / comunas-cobertura / fotos (grep más profundo del modal en el PR de implementación).

---

## 8. Entregable Fase 1 — terminado. Esperando GO para arrancar 2.a + 2.c + 2.d + 2.e local.

Punto 2.b (publicación mínima — cambio de regla producto) aparte, con capturas + propuesta concreta, Telegram urgency `decision` cuando esté listo.

Fix B del plan (correo reactivación): copy "invita a publicar el primer servicio" con enlace al formulario, no a subir foto. Ajuste registrado para cuando se aterrice.
