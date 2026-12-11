# Pendiente del PO · Vercel preview builds fallando (4 PRs bloqueados)

**Fecha**: 2026-12-10 ~24:00 UTC (21:00 CLT)
**Severidad**: Alta (bloquea toda la cola de PRs abiertos)

## Qué pasa

Los 4 PRs actualmente abiertos tienen `Vercel: Deployment has failed` en la UI de GitHub:
- [#338 hf-pub-335](https://github.com/petmatecl/petmate-landing-mvp/pull/338) — docs pendiente-po #335.
- [#339 bk-prop-10](https://github.com/petmatecl/petmate-landing-mvp/pull/339) — backlog propuestas.
- [#340 branch-check](https://github.com/petmatecl/petmate-landing-mvp/pull/340) — hook + CI guard de largo de rama.
- [#341 comuna-online](https://github.com/petmatecl/petmate-landing-mvp/pull/341) — flag atiende_online + migration.

Los 4 reciben **`Deployment has failed`** en el commit status del bot Vercel, sin detalle público sobre la causa. El `typecheck-and-build` del CI de GitHub pasa verde en todos (TS + Next build OK local y en Linux CI).

## Evidencia de que NO es nuestro código

1. **main deploy prod OK**: `www.pawnecta.com` responde HTTP 200 (verificado `curl -sI`).
2. **#338 es docs-only** (1 archivo md + 62 insertions). No cambia nada del build. Fallar Vercel con ese diff solo es posible si Vercel rechaza por razones no relacionadas al código.
3. **Fresh empty commit** (`78ab439` pushed a `hf-pub-335`) **también falla**. Nuevo deployment ID (`dpl_8L3WB6PbbsnepxEQdUobsQRqXaEk`), mismo resultado. Confirmado: no es transient.
4. **Preview URL responde 302 → Vercel SSO** (hostname resuelve, deployment existe en el edge), pero el bot GitHub lo marca como "failed".

## Hipótesis (necesitan dashboard Vercel)

1. **Cuota mensual de builds Pro agotada**: Vercel Pro plan incluye 6000 build-minutes/mes. Si se consumieron, previews fallan pero main (ya construido) sigue sirviendo.
2. **Deployment Protection cambió de modo**: si "Standard" → "All Deployments" o similar, el preview SSO nunca cede al bypass token y queda "building" indefinidamente hasta timeout.
3. **Integration GitHub ↔ Vercel desconectada/corrupta**: webhook falla al reportar éxito, marca todo failed.
4. **Vercel platform incident parcial** solo en previews del team `petmatecls-projects`.

## Qué necesita hacer el PO

1. Abrir [Vercel dashboard](https://vercel.com/petmatecls-projects/pawnecta-landing-mvp) → ir a cualquiera de las 4 deployments listadas (ej. `dpl_8L3WB6PbbsnepxEQdUobsQRqXaEk` para #338) → leer los build logs.
2. Revisar **Settings → Usage** del project — ¿quedan build-minutes?
3. Revisar **Settings → Deployment Protection** — ¿quedó en algún modo distinto al habitual?
4. Si Vercel muestra un incident parcial: esperar + reintentar.
5. Si fue un error puntual: redeploy manual con "Redeploy" button.

## Mientras tanto — qué hago yo

- Continúo con cola de tareas de **análisis/docs puro** (que no necesitan Vercel preview para validar):
  - Cola #11 Fix B confirm pasos.
  - Prep detallado de Cola #4 Slider opción (b) — código + docs para cuando Vercel vuelva.
  - Prep de Cola #5 HOME-MOVIL-V2 — diseño de filtros drawer/filas/ficha móvil.
  - Prep de Cola #7 BLOG-SEGUROS — audit de cifras + plan.
- NO pusho nada nuevo que dependa de Vercel preview verde hasta tener diagnóstico.
- Cuando Vercel se recupere, retry push + merge autónomo por orden FIFO (#338, #339, #340, #341).

## Nota sobre #335

Sigue bloqueado por infra staging (85 huérfanos) + ahora también por este bloqueo Vercel. Doble bloqueo.
