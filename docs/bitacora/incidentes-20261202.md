# Incidentes auditor 2026-12-02 (miércoles)

## 1. Parálisis ~20 h con cola aprobada (slip operativo)

**Qué pasó**: entre 2026-12-01 ~21:59 UTC (CI de #261 slider cayó en FAILURE) y 2026-12-02 ~20:40 UTC (status request del PO), el auditor no diagnosticó el fail, no rebaseó ni corrió CI de #264/#265/#267 (que ya tenían GO del 01-12 para la cola secuencial post-slider), y no avanzó Tiendas C-G. Resultado: ~20 h con la cola aprobada quieta mientras el auditor esperaba GO visual del slider que jamás podía llegar sin resolver primero el rojo del CI.

**Causa raíz**: confusión de dos cosas distintas.
- **GO visual del PO** (merge del slider sin ver): cero autoridad del auditor.
- **Diagnóstico del fail CI, rebase de PRs ya autorizados, correr CI de esos PRs**: autoridad del auditor, no requiere GO.

El auditor leyó "esperar GO visual" como "congelar toda la cola" cuando en realidad era solo "no mergear el slider sin ver". Los otros 3 PRs eran ejecutables en paralelo sin ningún nuevo permiso.

**Antídoto operativo (2026-12-02)**: cualquier estado "esperando GO del PO" en la cola **no suspende** las tareas que no dependen de ese GO. Específicamente:
- Diagnosticar fail CI de cualquier PR: autorizado sin GO, incluso del propio PR bloqueado.
- Rebase de PRs ya autorizados: autorizado sin GO.
- Correr CI (`gh workflow run`, push de rebase) de PRs ya autorizados: autorizado sin GO.
- Avanzar trabajo local de PRs futuros ya decididos (Tiendas C-G): autorizado sin GO.
- Merge de PRs con GO ya dado en turnos anteriores: autorizado sin GO.

El único acto que requiere GO explícito en el turno vigente es **merge de un PR bloqueado por review visual/decisión producto** (como slider v3 con capturas). Todo lo demás corre mientras el PO revisa.

**Regla escrita en respuesta directa del PO 2026-12-02**: "No necesitas GO para diagnosticar un fail, hacer rebase, ni correr CI de PRs ya autorizados."

## 2. Voseo "querés" — 5ª instancia registrada

**Qué pasó**: en el status report del 2026-12-02 20:42 UTC el auditor escribió "Si querés, puedo arrancar en paralelo la Fase 1 docs-only de AUTH-TOKEN-PERSIST". **Debía** ser "Si quieres, puedo arrancar...".

**Historial** (ya documentado en CLAUDE.md § Tuteo):
1. 2026-08-11 sprint sentry-flush (snippets pegables al chat).
2. 2026-08-25 sprint email-landing session-timeout (snippets de debug).
3. 2026-11-05 Tramo 3 kickoff (4 voseos en prosa narrativa, no snippets).
4. 2026-11-XX instancia intermedia (sin localizar exacto, PO la contó).
5. **2026-12-02 status report** (hoy) — "querés" en 2ª persona dirigido al PO.

**Antídoto mecánico pre-envío reforzado**: releer cada verbo en 2ª persona del mensaje a enviar y chequear sufijo `-ás`/`-és` final. `querés` → `quieres`, `podés` → `puedes`, `tenés` → `tienes`, `navegás` → `navegas`, `confirmás` → `confirmas`. Cero tolerancia en tener que corregir después.

## 3. BACKLOG desactualizado — AUTH-TOKEN-PERSIST-FIX-ESTRUCTURAL

**Qué pasó**: la "Cola activa 2026-11-23+" de `BACKLOG.md` tenía como ítem **0a** al sprint `AUTH-TOKEN-PERSIST-FIX-ESTRUCTURAL` como `[abierto · arranca post-F5 merge]`. El sprint ya cerró con PR #241 el 2026-11-27 y la regla temporal de rerun autónomo se retiró en ese mismo merge (ver `CLAUDE.md § "Rerun autónomo único por AUTH-TOKEN-PERSIST — REGLA RETIRADA 2026-11-27 tras fix estructural mergeado"`).

**Impacto**: el status report del 2026-12-02 al PO listó este ítem como primer trabajo post-Tiendas. Si el PO no hubiera corregido, el auditor habría arrancado Fase 1 docs-only de un sprint YA cerrado — costo medio-alto de ciclo mental inútil.

**Causa raíz P8 11ª (atribución causal sin verificar)**: el auditor leyó `[abierto]` del BACKLOG como hecho vigente sin cruzar contra `CLAUDE.md` + merges recientes. La regla P8 11ª dice "atribución plausible sin contraste" — acá aplicó a `estado del ítem BACKLOG sin verificación simétrica` (regla ya escrita en la propia sección PEDIDOS DIRECTOS DEL PO).

**Antídoto**: aplicar la cláusula "Verificación simétrica (agregada 2026-08-18)" también a la "Cola activa pre-campañas", no solo a PEDIDOS DIRECTOS DEL PO. Antes de reportar la cola al PO: grep del ítem en `main` + CLAUDE.md por frase de cierre → si ya cerró, mover a sección cerrados o eliminar del BACKLOG.

**Acción**: este PR elimina AUTH-TOKEN-PERSIST-FIX-ESTRUCTURAL de la cola activa + revisa el resto de los 4 ítems restantes (2, 3, 4, 5) para confirmar status real.
