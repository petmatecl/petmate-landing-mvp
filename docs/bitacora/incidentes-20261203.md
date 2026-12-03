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
