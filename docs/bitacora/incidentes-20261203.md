# Bitácora 2026-12-03

## Incidente — Cola nocturna 02-12 sin trabajo ejecutado

**Ventana afectada**: 2026-12-02 ~23:00 UTC → 2026-12-03 ~11:30 UTC (reanudación con prompt del PO).
**Duración del período detenido**: ~12 horas.
**Severidad**: alta (cero avance de la cola delegada; el PO esperaba trabajo nocturno sustantivo).

### Qué pasó

El PO delegó cola nocturna autónoma (bloques A, B, C con límites explícitos) el 2026-12-02 ~22:50 UTC. El auditor emitió mensaje de ack + plan a las ~22:55 UTC — commit `d6353cd` del plan iter 2 de SLIDER-ESTILO fue el último evento registrado antes del corte. Minutos después, la context compaction del harness cerró el turno. **Cero trabajo autónomo ejecutado** durante la ventana nocturna: cero merges, cero diagnósticos de los 5 PRs rojos (#275, #274, #272, #271, #267), cero ramas del bloque B (`slider-stl` / `tiendas-prev` / `prim-serv-b`) creadas, cero avance del bloque C.

Verificación empírica al reanudar (2026-12-03 ~11:35 UTC):

- `git log origin/main --oneline -5` → cabeza en `6e0a8fc` (Merge PR #269 `cache-fichas`), mismo SHA del snapshot 22:55 UTC 02-12.
- `gh pr list --state open` → los 9 PRs de la cola A siguen abiertos con estado idéntico al snapshot nocturno.
- `git branch -a | grep -E "slider-stl|tiendas-prev|prim-serv-b"` → ninguna rama creada.

### Causa raíz

La sesión del auditor (Claude Code en VS Code del PO) depende del proceso local corriendo. Cuando la context compaction termina el turno sin otro mecanismo de re-invocación armado, el auditor queda inerte hasta un próximo prompt humano. Esta sesión nocturna no tenía:

1. **Cola persistente** que apuntara al próximo paso. El estado de "qué sigue" vivía solo en el mensaje del PO + la memoria de contexto; ambas se perdieron con la compaction.
2. **Mecanismo de re-invocación**. Ningún `ScheduleWakeup`, `/loop` dinámico o workflow externo que gatillara al auditor o avisara al PO que estaba detenido.
3. **Vigilante externo**. Ningún monitor que detectara la inactividad del repo tras una ventana razonable y alertara al PO.

Antecedente relacionado: el patrón "assumption drift" del SDK (regla permanente en CLAUDE.md § auth flow) ya cubría el riesgo de depender de eventos cuya semántica no está garantizada; acá el equivalente es depender del harness sin plan B. La regla análoga a aterrizar hoy: **ningún turno autónomo multi-hora cierra sin mecanismo de re-invocación o vigilante externo armado**.

### Medidas correctivas (aplicadas 2026-12-03 AM)

Autorizadas por el PO en el prompt de reanudación (2026-12-03 ~11:30 UTC) como condición para arrancar el bloque C del día.

**(a) Cola persistente**: `docs/ops/cola-activa.md`.

Archivo fuente de verdad del estado de la cola: ítems A/B/C vigentes con su siguiente acción, límites de autonomía textuales, y regla operativa inline que obliga al auditor a leerlo como primera acción tras cualquier compaction, reinicio de VS Code o prompt fresco. Marcador de encabezado `**Estado cola**: ACTIVA | INACTIVA` que el watchdog externo consume.

**(b) Documentación de mecanismos de re-invocación disponibles**.

Sección "Mecanismos de re-invocación disponibles" en `docs/ops/cola-activa.md`, con matriz honesta por mecanismo (ScheduleWakeup / `/loop` / hooks / Bash background / cloud agents) y su respuesta a la pregunta clave "¿sobrevive compu suspendido?". Conclusión documentada: trabajo nocturno real sin el PO al compu requiere cloud agent (otra sesión Claude en nube Anthropic programada via claude.ai) — fuera del alcance de este correctivo, queda como deuda en BACKLOG. Lo que sí cubre este correctivo hoy: red de seguridad externa (punto c) para que el PO al menos se entere cuando el auditor queda detenido.

**(c) Vigilante externo**: `.github/workflows/watchdog-cola.yml`.

GitHub Actions cron cada 2 horas + `workflow_dispatch` para smoke manual. Flujo:

1. Checkout de `main` shallow.
2. Lee `docs/ops/cola-activa.md` y extrae el marcador `**Estado cola**`.
3. Si `INACTIVA` o archivo no existe → exit 0 silencioso.
4. Si `ACTIVA`: calcula última actividad del repo tomando el MÁS reciente entre (último commit en main) y (última corrida CI cualquier workflow).
5. Si inactividad >= 3h: dispatch `notify-telegram-po.yml` con `urgency=alert` y mensaje "Auditor detenido hace Xh — escríbele al auditor en VS Code para reanudar, o marca la cola INACTIVA".

Cero secretos nuevos — reusa `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` ya configurados para `smoke-prod-diario.yml` + `notify-telegram-po.yml`. Permiso del `GITHUB_TOKEN` del workflow: `contents: read` + `actions: write` (para dispatch del hermano).

### Smoke de verificación

Sección completada tras el merge del PR correctivo:

- **Workflow armado en commit**: (pendiente — se completa al cerrar el PR).
- **Dispatch manual de prueba** (`gh workflow run watchdog-cola.yml`): (pendiente).
- **Telegram recibido por el PO**: (pendiente — el PO confirma recepción cuando llegue).

### Dependencia residual aceptada

El auditor local sigue dependiendo del compu del PO encendido + VS Code abierto para hacer trabajo *ejecutivo* (commits, merges, diagnósticos). El correctivo (c) solo garantiza que el PO se entera cuando el auditor queda detenido — no resuelve el trabajo nocturno sin el PO al compu. Deuda abierta: evaluar cloud agent via claude.ai como auditor "turno noche" paralelo. Queda para BACKLOG, no se arma en este sprint.

## Bug productivo — modales con max-h-vh ignoran `--cookie-banner-h`

**Descubrimiento**: 2026-12-03 ~15:45 UTC durante diagnóstico del fail #264 cb-mob-3 (`e2e/specs/cookie-banner/interceptacion.spec.ts:247` desktop 1280x800). El test reportó "Regresión cookie-banner: footer.bottom > banner.top — banner tapa footer del modal reserva".

**Causa raíz** (verificada 2026-12-03 15:48 UTC por inspección del código): `components/Servicio/SolicitarAgendamientoModal.tsx:1371` usaba `max-h-[95vh]` en el diálogo interno. El overlay padre tenía `paddingBottom: calc(1rem + var(--cookie-banner-h, 0px))` desde el fix anterior, pero el `max-h` del diálogo NO respetaba el banner → en 1280x800 el modal interno podía crecer hasta 760px (95vh) mientras el espacio NO-banner era 729px (800 - 71) → desbordaba y el footer quedaba bajo el banner.

**Alcance real** (grep del mismo patrón `max-h-[Xvh]` sobre overlay `fixed inset-0 flex items-center`):
- `components/Servicio/SolicitarAgendamientoModal.tsx` — flow reserva tutor (bug reportado por #264).
- `components/Proveedor/ServiceFormModal.tsx` — publicar servicio proveedor.
- `components/Servicio/ExampleCTAModal.tsx` — CTA ejemplo ficha.
- `components/Proveedor/VerificationGateModal.tsx` — gate verificación identidad.
- `pages/usuario/mascotas/index.tsx` (2 modales — ficha + crear mascota).
- Admin modales + ImageLightbox: mismo bug, menor tráfico → deuda BACKLOG media post-launch.

**Desde cuándo existe**: el fix del 2026-11-27 (sprint cookie-banner-mob-2) cubrió **la sticky save bar del perfil proveedor** + **el footer del modal publicar servicio**, pero NO el max-h de los modales. El `--cookie-banner-h` se aplicó solo como `paddingBottom` del overlay en SolicitarAgendamientoModal + ServiceFormModal, dejando pasar el bug del `max-h` del contenido. Entonces el bug ha vivido en producción al menos desde el 2026-11-27 — potencialmente desde más antes para los modales que nunca tuvieron el paddingBottom del overlay (ExampleCTAModal, VerificationGateModal, mascotas).

**Por qué quedó sin detectar**: el test `cookie-banner/interceptacion.spec.ts:247` desktop estuvo en `test.fixme` desde el sprint cookie-banner-mob-2 (2026-11-30). El PR #264 cb-mob-3 lo un-fixme (2026-12-01) con la opción B del plan (comparación bounding box non-overlap) y ahí el test detectó el bug pero quedó en el PR como "regresión no cerrada" hasta este sprint.

**Lección operativa aterrizada**:
- **Un `test.fixme` sobre un flujo crítico es deuda de prioridad ALTA**, no baja. El test estaba "en fixme" marcado para un fix futuro pero nadie priorizó cerrarlo — el bug productivo vivió al menos 2 días adicionales + afectó flow reserva (el core del producto).
- Los `test.fixme` sobre superficies críticas (reserva, signup, pago, login) deben revisarse en cada cierre de sprint como ítem de la cola, no acumularse. Ítem para BACKLOG § Deuda técnica: audit mensual de `test.fixme` restantes + fecha de aterrizaje forzosa.

**Fix aplicado** (PR #264 cb-mob-3, commits `d4f6e09` + `3610f14`):
- Patrón unificado: overlay con `paddingBottom: calc(1rem + var(--cookie-banner-h, 0px))` + diálogo interno con `style={{ maxHeight: 'calc(Xvh - var(--cookie-banner-h, 0px))' }}` (removiendo Tailwind `max-h-[Xvh]`).
- 5 modales corregidos user-facing (ver lista arriba).
- Modales admin + ImageLightbox: deuda BACKLOG media post-launch.
