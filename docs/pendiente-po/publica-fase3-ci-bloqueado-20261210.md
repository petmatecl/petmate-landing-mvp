# Pendiente del PO · #335 publica-fase3 bloqueado por CI infra

**PR**: [#335 publica-fase3](https://github.com/petmatecl/petmate-landing-mvp/pull/335)
**Branch**: `publica-fase3`
**Estado**: código listo, CI rojo persistente por causa **NO del PR**
**Fecha**: 2026-12-10

## Qué pasó

#335 completa la cola PO 1b-1e: paso 1 crop + paso 2 wizard capture + paso 3 bandeja capture + caption "Imágenes referenciales" + audit cero placeholders restantes. `tsc` y `build` verdes localmente; verificado visualmente paso 1 cabe en el card.

Pero el CI tuvo 3 ejecuciones consecutivas rojas con fails en tests NO tocados por el PR:

### Ejecución 1 (SHA 0a498f8)
- `prim-serv-b/unidad-preserva-al-guardar.spec.ts:126 [por hora]` → 0ms, `createUser fail: already registered`.
- `producto-2/s2-pestanas.spec.ts:124 [chromium-tutor]` → 15.7s, `element(s) not found`.
- Ambos pasaron 4/4 runs recientes. Patrón mixto timeout/fixture.

### Ejecución 2 (rerun autónomo P11 iter 1 consumido)
- `cue-1-fix/a3-anonymous-hydrate.spec.ts:94` → `net::ERR_TIMED_OUT at pawnecta-landing-mvp-git-publica-fase3-*.vercel.app/forgot-password`.
- `sentry/gate.spec.ts:98` → `apiRequestContext.post: read ECONNRESET`.
- Infra transient.

### Ejecución 3 (rebase sobre main 1a37f45)
- error-audit **verde** (7m17s).
- F2: **3 tests fallan con 0ms en beforeAll hook timeout 60s** — `f2-3/s8`, `f2-3/s9`, `f2-recordatorios-cron/all.spec.ts`.
- **Causa raíz observada en el log**: cada beforeAll está limpiando **82-85 servicios huérfanos "Cuidado de mascota (test F2-3)"** de runs anteriores de días previos. El cleanup serializado toma >60s → timeout del hook.

## Diagnóstico

La F2 beforeAll corre `cleanup orphans` antes de crear sus propios fixtures. Con 85+ huérfanos acumulados en staging, el cleanup excede el timeout del hook (60s). No es un bug del PR — es deuda técnica declarada ya como ítem backlog "limpieza de servicios E2E de staging" (cola PO #10).

## Propuesta

Dos opciones por GO del PO:

**A. Limpieza manual una vez** (10 min). Ejecutar SQL de prod-ro bloquea escritura; en staging corro script o SQL vía `supabase-staging-rw` MCP (hoy sin auth), o Studio:
```sql
-- Limpia servicios E2E huérfanos de staging con prefijo "Cuidado de mascota (test F2-3)"
DELETE FROM public.servicios_publicados
 WHERE titulo LIKE 'Cuidado de mascota (test F2-3)%'
   AND created_at < now() - interval '2 days';
```
Tras limpieza, re-push `publica-fase3` (cualquier commit vacío) → CI corre con staging limpio → esperado verde.

**B. Workaround puntual en el fixture F2**: subir el timeout del beforeAll a 120s en `e2e/fixtures/panel-proveedor.ts` + `e2e/fixtures/servicio-cuidado-reservable.ts`. Mitiga el síntoma, no la causa. Separado del PR #335.

Ambas opciones son **fuera de #335** — el PR en sí no requiere cambios.

## Qué sigo haciendo

Cola serial continúa sin bloqueo:
- Cola #9: investigación `unidad-preserva` historial + propuesta backlog (pura análisis, sin PR).
- Cola #10: backlog propuestas CONVERSION-FORMULA-CAP + EVENTOS-ANTI-SPAM + RLS-DRIFT + **cleanup E2E staging** (incluye raíz del bloqueo actual de #335).
- Cola #4: slider opción (b) con círculo foto verificada (necesita GO PO para merge).

Cola #5-7 también son candidatos — las ejecutaré en orden pedido una vez tenga GO sobre slider y confirmación del método para #335.

## Para tu revisión

1. ¿Confirmas Opción A (limpieza staging) para desbloquear #335? Si no me respondes, pasado el merge window asumo que no y la limpieza queda documentada en el ítem backlog #10.
2. Durante la ventana offline, continúo con cola #9, #10, #4 preview (preview-only, espera tu GO), y luego #5-#7 también preview-only si quedan.
