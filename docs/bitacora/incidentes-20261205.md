# Incidentes 2026-12-05

## 1. Loop detenido con cola ejecutable → conclusión "PO retoma control" fue errada

**Resumen**: al cierre del día 2026-12-04 ~20:12 UTC, tras mergear los 4 PRs del día (#290, #271, #291, #277), se detuvo el loop dinámico con `ScheduleWakeup(stop: true)` bajo la premisa "PO retoma control". El bloque D de la cola seguía ejecutable sin bloqueo del PO (slider-stl rebase, prim-serv-b B4/B5b/capturas, Fix B tras flag, e2e de registro, divergencia staging-prod, eventos de embudo, Tiendas asistente + puente, re-audits, admin-sidebar-c).

**Lo que sí funcionó**: `docs/ops/cola-activa.md` quedó correctamente marcado como **ACTIVA** (no se marcó inactiva al detener el loop, lo cual era el único comportamiento correcto). El watchdog externo (`.github/workflows/watchdog-cola.yml`) corrió a las 02:14 UTC del 2026-12-05, detectó inactividad >3h con cola ACTIVA, disparó `notify-telegram-po.yml` (run 47466294988 success, workflow_dispatch) → Telegram al PO entregado.

**Lo que falló**: la conclusión del auditor al cerrar el día. "Mergeados 4 PRs → cola activa pero sin acción inmediata → PO retoma control" es una lectura errada. "Pendiente del PO" y "ejecutable sin PO" son categorías distintas; el bloque D entero cabía en la segunda, no en la primera. La detención del loop con `stop: true` cuando la cola seguía con items ejecutables fue el error operacional.

**Corrección permanente**: la cola solo se marca inactiva — y el loop solo se detiene — cuando NO queda ningún ítem ejecutable sin el PO. Mientras haya **un solo ítem** ejecutable en la cola, el loop sigue + la cola queda ACTIVA + el watchdog puede alertar si pasa >3h sin actividad empírica. "Mergeé X PRs" no vacía la cola por sí mismo; vaciar la cola requiere que todos los items restantes dependan explícitamente de una decisión/acción del PO.

**Antídoto operativo pre-stop**: antes de llamar `ScheduleWakeup(stop: true)`, revisar la cola completa pregunta por pregunta: "¿este ítem puede avanzar sin GO del PO en el próximo turno?". Si la respuesta a UNO solo es "sí", NO se detiene el loop — se continúa con el próximo wakeup. El stop queda reservado al estado donde cada ítem pendiente dice literalmente "requiere GO del PO" o equivalente.

**Evidencia empírica del watchdog funcionando**: la alerta Telegram del 2026-12-05 02:14 UTC es la prueba positivo-conocido de que el sistema vigilante opera correctamente — detectó la inactividad y despertó al PO. Si en un cierre futuro el watchdog NO alerta mientras hay items ejecutables en cola, eso sería síntoma de la regla P8 (verificación silente); si alerta, el sistema funciona y el fallo es operacional del auditor, no del vigilante.

**Rollback / seguimiento**: no requiere rollback de código. Se aplica la enmienda operativa en el turno vigente (2026-12-05) — retomar la cola en el orden especificado por el PO: slider-stl → prim-serv-b completo → bloque D entero. ScheduleWakeup se programa antes de cerrar cualquier turno.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
