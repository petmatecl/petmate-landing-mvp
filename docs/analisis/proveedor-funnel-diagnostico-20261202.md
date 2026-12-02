# PROVEEDOR-FUNNEL — Fase 1 diagnóstico 2026-12-02

**Lectura**: `supabase-prod-ro` el 2026-12-02 ~21:30 UTC. Cero PII — solo prefijos ID (8 chars) + flags por paso del funnel + cuentas agregadas. El cruce prefijo ↔ identidad del proveedor lo hace el PO internamente si necesita contactar.

**Universo**: proveedores con `estado='aprobado'` AND sin servicio `activo=true`. 16 filas (vs 12 reportados en snapshot 27-11 — crecieron 4 en 5 días).

## Resumen agregado (universo 16)

| Flag | Count | % |
|---|---|---|
| Sin foto de perfil (`foto_perfil IS NULL`) | 14 | 87.5% |
| Sin bio completa (`length(bio) < 20 OR NULL`) | 9 | 56% |
| Sin comuna | 1 | 6% |
| Nunca recibió nudge 48h (bloque 1 cron) | 9 | 56% |
| Nunca recibió nudge foto (bloque 2 cron) | 9 | 56% |
| `nudge_count = 0` (bloque 3 cron 7d) | 11 | 69% |
| `nudge_count = 1` (bloque 3 un envío) | 5 | 31% |
| `nudge_count = 2` (bloque 3 cap) | 0 | 0% |
| Tuvo servicio alguna vez (`servicios_publicados` histórico) | 2 | 12.5% |
| Desactivó un servicio (`activo=false`) | 2 | 12.5% |

## Clasificación por paso bloqueado (más temprano)

**Paso 2 — perfil incompleto (foto o bio o ambos)**: **14 de 16 (87.5%)**. Patrón dominante.
- Sin foto + sin bio (ambos): **7**.
- Sin foto, con bio: **6**.
- Con foto, sin bio + sin comuna: **1** (legacy outlier, también desactivó servicio histórico).

**Paso 4 — perfil completo pero nunca publicó servicio**: **1 de 16 (6%)**. Único con foto + bio + comuna + nudges recibidos, p4=false.

**Paso 6 — desactivó servicio existente**: **2 de 16 (12.5%)**. Uno con perfil incompleto (legacy), otro con perfil completo + nudges + desactivó recientemente (dias_signup=15).

## Cohortes por antigüedad

| Antigüedad desde signup | Count | Observación |
|---|---|---|
| 240-280 días (legacy pre-badge-f1) | 8 | Nunca recibieron nudges 48h/foto. Cron bloque 1-2 solo mira `created_at > cutoff7d` → legacy fuera de ventana. |
| 157-107 días | 2 | Idem. Legacy fuera de ventana nudge. |
| 97-19 días | 4 | Recibieron ambos nudges 48h+foto. 3 con `nudge_count=1` (bloque 3 corrió). |
| 8-15 días | 2 | Ventana activa — todavía puede recibir nudges. |

## Hallazgos preliminares (para decisión PO sobre Fase 2 fixes)

1. **Subir foto de perfil es el blocker #1**: 87.5% del universo no tiene foto. De estos, 6 ya escribieron bio (saben qué ofrecer, no lo bloquea desconocimiento del producto). La fricción está en el acto de subir imagen.

2. **Fuga de contacto a cohorte legacy**: los 10 proveedores con antigüedad >107 días nunca recibieron ningún email de reactivación. El cron `recordatorio-onboarding` tiene gate `created_at > cutoff7d` para bloques 1-2 y `created_at > cutoff60d` para bloque 3 — pre-badge-f1 queda huérfano. Fix candidato: cron nuevo "reactivación legacy >60d" con cap 2 envíos lifetime.

3. **Perfil completo pero no publica**: solo 1 caso (`a8957ef4`, dias=10). Muy bajo para ser el blocker dominante. Si Fase 2 fix de foto se aterriza + el 87.5% lo empuja al paso 4, aparecerán más casos — entonces instrumentación del modal "Publicar servicio" se vuelve prioridad (hoy sin eventos GA4 por paso del modal).

4. **Desactivación activa**: 2 casos, uno reciente (15 días). Hipótesis: creó servicio exploratorio y se arrepintió. Posible fricción: al desactivar servicio no hay prompt "¿por qué lo bajaste?" ni opción "pausar temporal". Fix de bajo costo: modal confirmación con razón + opción "pausar vs eliminar".

5. **Nudge 7d funciona poco**: de los que entraron en ventana (5), solo 1 llegó a publicar antes del nudge 2. Tasa de conversión ~0% nudge→publicación en esta cohorte pequeña. Audit Resend recomendado: ¿llegan los emails? ¿se abren?

## Reflejo a hipótesis del plan corto (`docs/sprints/proveedor-funnel-plan.md`)

| Hipótesis plan corto | Validada por datos | Nota |
|---|---|---|
| H1 — Modal publicar demasiados pasos | **No validable** aún | Solo 1 caso con perfil completo que no publicó. Falta instrumentación. |
| H2 — Dashboard sin CTA primario | **Indirecto** | 87.5% no sube foto → el dashboard tampoco los lleva a eso con fricción mínima. |
| H3 — Nudge deliverability | **Parcial** | Los legacy no reciben; de los que reciben, nudge_count queda en 1. Audit Resend necesario. |
| H4 — Decouple categoría signup-servicio | **No evidencia** | Dataset actual no incluye flag "cambió categoría entre signup y servicio". Requiere query extendido. |
| H5 — Admin latencia (pre-badge-f1) | **Sí, parcial** | 8 de 16 son legacy pre-badge-f1 (estado ya aprobado hoy, pero huérfanos de nudges). No es latencia aprobación, es fuga de reactivación. |

## Propuesta scope Fase 2 (para GO PO)

**Fix A — Reducir fricción subir foto** (14/16 blocked):
- Dashboard `/proveedor` con banner primario "Agregar foto al perfil" cuando `foto_perfil IS NULL`, con acción directa que abre el file picker + upload (sin pasar por "edit profile").
- Mobile: usar `<input type="file" capture="user">` para que el browser abra cámara directo si el dispositivo tiene.
- Instrumentar GA4 evento `foto_perfil_subida` para medir conversión post-fix.
- Esfuerzo: ~3 h.

**Fix B — Cron reactivación legacy** (10/16 huérfanos de nudges):
- Cron nuevo `/api/cron/reactivacion-legacy` diario que busca proveedores con `estado='aprobado' AND created_at < cutoff60d AND NO EXISTS servicio activo AND reactivacion_sent_at IS NULL`.
- Migration `ALTER TABLE proveedores ADD COLUMN reactivacion_sent_at timestamptz` con regla P6.3 (snapshot + apply + verify + rollback + smoke staging + diff prod).
- Template email dedicado (copy diferente al nudge 7d — "¿todavía quieres aparecer en Pawnecta?") con unsubscribe link firmado (patrón sprint A PR 4).
- Esfuerzo: ~4 h + QA Resend deliverability.

**Fix C — Modal "desactivar servicio" con razón** (2/16 desactivaron, señal débil pero fix barato):
- Cambio en `components/Proveedor/ServiceFormModal.tsx`: confirmación al desactivar con radios "no tengo tiempo | precio no funciona | probaré pausar vs eliminar | otra razón".
- Si elige "pausar temporal" → nueva columna `servicios_publicados.pausado_hasta timestamptz` → el servicio sigue `activo=false` pero reactivación automática a los 30 días (otro cron o UPDATE condicional al mount del dashboard).
- Esfuerzo: ~2 h código + migration P6.3.

**Recomendación prioridad**: **A** (impacto directo 87.5% del universo) → **B** (desbloquea canal de comunicación con 10/16) → **C** (bajo impacto cuantitativo, costo bajo).

---

**Entregable Fase 1 terminado**. Decisión Fase 2 pendiente PO.

**Zero PII**: el archivo no contiene nombres, apellidos, emails, RUT, teléfonos. Solo prefijos de ID (8 chars del UUID) para trazar casos específicos si el PO quiere mirar en Studio prod.

**Verificación cruzada que considerar**: ¿hay proveedores en cohorte 240-280d que efectivamente sean cuentas huérfanas (nunca tuvieron intención de vender) vs cuentas que querían pero se bloquearon? Dato no derivable del esquema actual. Opción para Fase 2: encuesta breve por email (1 pregunta) a los 10 legacy — "¿todavía quieres aparecer en Pawnecta? [sí / no]" con unsubscribe.
