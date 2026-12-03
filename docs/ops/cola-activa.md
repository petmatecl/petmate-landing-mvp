**Estado cola**: ACTIVA
**Última actualización**: 2026-12-03 12:10 UTC
**Horizonte**: lanzamiento en semanas

---

# Cola activa del auditor

Archivo de cola persistente. Sobrevive a compaction del contexto, reinicio de VS Code y cambios de sesión. El watchdog externo (`.github/workflows/watchdog-cola.yml`) lo lee cada 2h y alerta al PO si la cola está ACTIVA y no hay actividad del repo en >3h.

## Regla permanente — primera acción al reanudar

Tras **cualquier** compaction del contexto, reinicio de VS Code, prompt nuevo del PO, o apertura de sesión fresca, **la primera acción obligatoria del auditor** es:

1. Leer este archivo completo.
2. Continuar desde el próximo ítem con `estado=pendiente` o `estado=en curso` en la "Cola activa", sin pedir confirmación al PO.
3. Pausar solo si el ítem dice explícitamente "requiere GO del PO" en su columna "Siguiente acción", o si está en los Límites de autonomía que siguen.

Esta regla reemplaza al patrón previo de "esperar prompt del PO para continuar". El PO no debería tener que re-explicar la cola tras cada corte.

## Regla dura — un push con e2e a la vez

**Sobre pushes que disparan el workflow `e2e-error-audit` (concurrency group `staging-exclusive`)**: UN solo push a la vez, y el siguiente push se hace **solo cuando el anterior haya terminado completamente** (cierre con `success`, `failure`, o `cancelled`). Regla dura, sin excepción, aterrizada tras 2 incidentes del mismo patrón el 2026-12-03 (push batch de 10 branches + dispatch batch de 10 branches, ambos cancelados entre sí por el comportamiento `cancel-in-progress: false` del workflow = máximo 1 running + 1 pending en el group).

El comportamiento **ya estaba documentado el 27-11** en el análisis `docs/analisis/ci-concurrency-e2e-20261123.md` pero los sprints posteriores lo trataron como "cola FIFO infinita" en vez de la realidad "1+1 slot con cancel de pendings anteriores".

Protocolo:
1. Push a rama con PR → ciclo arranca.
2. Esperar que el run cierre (polling via `gh run watch <id>` o monitor background).
3. Evaluar: si verde → merge; si rojo → diagnóstico/fix o estacionar.
4. **Después** del cierre, siguiente push.

Aplica también a dispatches via `gh workflow run` — cada dispatch cuenta como push al group.

## Límites de autonomía vigentes

Reglas que **no se saltan** dentro de la cola, aunque el ítem esté marcado pendiente:

- **Cero DDL ni writes en producción**. Todo SQL contra prod lo ejecuta el PO manualmente con el bloque entregado por el auditor (regla CLAUDE.md § MCPs con acceso a servicios).
- **Cero envíos reales de correo nuevo**. Fix B queda tras flag apagado + dryRun con conteo hasta GO explícito del PO.
- **No se mezcla sin GO explícito del PO**:
  - `slider-stl` (preview final + GO visual).
  - `tiendas-prev` (preview integrado + GO visual).
  - `prim-serv-b` (preview + capturas + e2e 360×640).
  - Encendido de Fix B (flag on).
  - Cualquier PR cuyo cierre dependa de SQL del PO aplicado primero a prod.
- **Cero cambio de CLAUDE.md que amplíe autonomía del auditor sin GO** (regla permanente 2026-11-27).
- **Nombre de rama ≤18 chars** (regla permanente P12). Verificar con `echo -n "<nombre>" | wc -c` pre-checkout.
- **Un PR con e2e a la vez**. Si hay otro PR con Playwright corriendo, esperar cierre antes de pushear el siguiente.
- **Cero pushes a un PR mientras su CI está corriendo** (regla operativa 2026-11-10).
- **Tuteo** en todo texto al PO (CLAUDE.md § español chileno). Lista pre-envío: `agregá / querés / tenés / podés / sabés / confirmás / navegás` → `tú`.

## Mecanismos de re-invocación disponibles

Documentación operativa del auditor sobre qué puede sostener trabajo entre turnos, ordenado por robustez:

| Mecanismo | Alcance | Sobrevive compu suspendido | Uso recomendado |
|---|---|---|---|
| `watchdog-cola.yml` (GHA cron) | Lee este archivo; alerta Telegram al PO si cola ACTIVA + >3h sin actividad | **Sí** | **Red de seguridad** del auditor. Única garantía de que el PO se entera cuando el auditor queda detenido. |
| ScheduleWakeup / `/loop` dinámico | Re-invoca esta misma sesión con delay 60–3600s | No (muere con VS Code) | Mientras el PO esté al compu con VS Code abierto. Sirve para avanzar colas mientras él hace otra cosa. |
| Hooks `settings.json` | Dispara comandos en eventos (pre-commit, stop, tool call) | No | Gates locales (build, grep anti-voseo), no re-invocación. |
| Bash background + Monitor | Proceso corriendo + notificación cuando termina | No | Poll de CI, build larga — mientras la sesión viva. |
| Cloud agent (routine claude.ai) | Otra sesión Claude en nube Anthropic, cron propio | **Sí** | Deuda BACKLOG — no armado hoy. Requiere setup via claude.ai, diferente a esta sesión Code. |

**Dependencia dura del auditor local**: el proceso corre en VS Code del PO. Si el compu se suspende o cierra, la sesión muere. La próxima sesión arranca leyendo este archivo y continuando desde "Cola activa".

## Cola activa

### Bloque A — Merge secuencial (orden del PO 02-12)

| # | PR | Rama | Estado CI | Siguiente acción | Estado |
|---|---|---|---|---|---|
| A1 | [#275](https://github.com/petmatecl/petmate-landing-mvp/pull/275) | `home-mask` | rojo e2e | descargar artifact + clasificar fail (P11) | pendiente |
| A2 | [#274](https://github.com/petmatecl/petmate-landing-mvp/pull/274) | `gastos-upd` | rojo e2e | descargar artifact + clasificar fail (P11) | pendiente |
| A3 | [#273](https://github.com/petmatecl/petmate-landing-mvp/pull/273) | `prim-serv-a` | e2e cancelled | rerun del workflow Playwright | pendiente |
| A4 | [#272](https://github.com/petmatecl/petmate-landing-mvp/pull/272) | `nudge-skips` | rojo e2e | descargar artifact + clasificar fail (P11) | pendiente |
| A5 | [#271](https://github.com/petmatecl/petmate-landing-mvp/pull/271) | `cron-health` | rojo e2e | descargar artifact + clasificar fail (P11) | pendiente |
| A6 | [#267](https://github.com/petmatecl/petmate-landing-mvp/pull/267) | `sitemap-cat` | rojo e2e | descargar artifact + clasificar fail (P11) | pendiente |
| A7 | [#265](https://github.com/petmatecl/petmate-landing-mvp/pull/265) | `resend-split` | verde | merge autónomo | pendiente |
| A8 | [#264](https://github.com/petmatecl/petmate-landing-mvp/pull/264) | `cb-mob-3` | verde | merge autónomo | pendiente |
| A9 | [#261](https://github.com/petmatecl/petmate-landing-mvp/pull/261) | `slider-cat` | verde | merge autónomo | pendiente |

Orden del PO 02-12: "Primero los 3 PRs verdes (#264, #265, #261) y el diagnóstico de los 5 rojos." Los 3 verdes se mergean primero esta sesión (A7–A9).

### Bloque B — Preview local (sin merge sin GO)

| # | Rama | Estado | Siguiente acción | Estado |
|---|---|---|---|---|
| B1 | `slider-stl` | no creada | implementar paleta iter 2 (SLUG_COLORS + CategorySlider + ServiceCard) + captura 12 casillas + tabla contraste WebAIM | pendiente |
| B2 | `tiendas-prev` | no creada | integrar registro + buscador + ficha + admin + SEO + aviso dirección pública wizard + tiendas online-only + colores mapa, todo en un preview único | pendiente |
| B3 | `prim-serv-b` | no creada | formulario corto 10 ajustes + checklist post-publicación + e2e 360×640 cronometrado + SQL P6.3 redactado (orden por foto) | pendiente |

### Bloque C — Cola secundaria (post-correctivos del día)

| # | Ítem | Siguiente acción | Estado |
|---|---|---|---|
| C1 | ANALYTICS 3 eventos pendientes | PR autónomo con GA4 fase 2 | pendiente |
| C2 | TUTOR-FUNNEL F-TR-10 (implementación) + F-TR-12 (código + SQL P6.3 separado) | código merge autónomo; SQL al PO en "Pendiente del PO" | pendiente |
| C3 | Fix B correo reactivación | redacción + código tras flag apagado + SQL P6.3 + dryRun con conteo — **NO encender**, requiere GO explícito | pendiente |
| C4 | 2 e2e pendientes (favorito + chat sin cookies) | implementar specs | pendiente |
| C5 | Re-audit Lighthouse + security desde 26-11 | ejecutar informe; fixes chicos seguros OK | pendiente |
| C6 | admin-sidebar-c PR | implementar sidebar unificado `/admin/proveedores` | pendiente |
| C7 | Revisión estabilidad suite 2 semanas | reportar fails/retries + causa + fix propuesto | pendiente |
| C8 | Fix C motivo al desactivar | plan corto | pendiente |

## Cómo marcar un ítem completo

1. Cambiar la columna `Estado` a `cerrado <SHA> <fecha>` o `estacionado <razón>`.
2. Push a la rama de trabajo del día (si aplica).
3. El watchdog verá la actividad y permanecerá silencioso.

## Cómo desactivar el watchdog

Cambiar la primera línea del archivo a:

```
**Estado cola**: INACTIVA
```

El watchdog hará `exit 0` sin verificar actividad. Usar cuando:
- Cola queda vacía (todos los ítems cerrados).
- PO declara pausa total (fin de semana, vacaciones).
- Emergencia operativa que hace irrelevante la actividad (ej. prod down + prioridad única).

Volver a ACTIVA cuando se arranca una cola nueva.

## Historial de incidentes relacionados

- **2026-12-02 noche** → cola nocturna sin trabajo ejecutado. Compaction post-ack cortó la sesión; cero mecanismo de re-invocación. Ver [docs/bitacora/incidentes-20261203.md](../bitacora/incidentes-20261203.md).
