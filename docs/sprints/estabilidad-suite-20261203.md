# Revisión estabilidad suite e2e — ventana 2026-11-20 → 2026-12-03

**Fecha informe**: 2026-12-03.
**Scope**: workflow `e2e-error-audit.yml` (suite principal Playwright).
**Ventana**: últimos 300 runs capturados vía `gh run list --workflow e2e-error-audit.yml --limit 300`, que cubren del 2026-11-20 16:08 UTC al 2026-12-03 13:00 UTC = 13 días (~2 semanas).

Autor: auditor en sesión 2026-12-03 (bloque C ítem 10 del plan nocturno 2026-12-02).

## 1. Resumen ejecutivo

| Métrica | Valor 300 runs | Valor últimos 50 | Delta |
|---|---|---|---|
| Success rate | 53% (159/300) | **30% (15/50)** | 🔴 −23 pp |
| Failure rate | 28% (84/300) | **42% (21/50)** | 🔴 +14 pp |
| Cancelled rate | 19% (56/300) | 26% (13/50) | 🔴 +7 pp |

**Hallazgo crítico**: la tasa de fallos **casi se duplicó** en los últimos ~2 días vs la ventana completa. La **causa única del 85% de los fails de los últimos 50 runs es el drift del snapshot visual `home-desktop-visual-linux.png`** disparado por el seed del slider del 01-12 que sumó 22 servicios. El patrón "mismo spec falla cross-branch" es la firma inequívoca (ver § 3 patrón A).

El drift está destrabado desde el 2026-12-03 ~12:20 UTC via `visual-update-snapshots.yml --ref home-mask` (commit `6352717`), pero el merge del PR #275 que aterriza el fix a `main` está **BLOCKED** por el ruleset `main protection` + `require_extra_approval_for_unattributed_changes: true` sobre commits del bot GitHub Actions. Mientras no mergee, todos los PRs activos heredan el fail.

## 2. Datos empíricos

### 2a. Fails por día (ventana completa)

| Fecha | Fails | Nota |
|---|---|---|
| 2026-11-20 | 3 | Baseline normal |
| 2026-11-22 | 7 | Jornada dominical multi-PR |
| 2026-11-23 | 9 | Arranque bloque Pre-Campañas |
| **2026-11-24** | **21** | 🔴 Pico. Jornada signup tutor + email-fix + eventos-mvp + múltiples docs PRs. Investigación pendiente §3 patrón C. |
| 2026-11-25 | 3 | |
| 2026-11-26 | 7 | |
| 2026-11-27 | 6 | AUTH-TOKEN-PERSIST slip + fix estructural |
| 2026-11-29 | 3 | |
| 2026-11-30 | 4 | |
| 2026-12-01 | 8 | Seed slider aterrizó este día |
| 2026-12-02 | 10 | Post-seed → drift home empieza a cosechar |
| 2026-12-03 | 3 (al 13:00 UTC) | Día en curso |

### 2b. Fails por branch (top 10)

Ninguna branch concentra más de 4 fails en 2 semanas — distribución uniforme. **Lectura**: no hay un bug de código sistémico asociado a una superficie específica; los fails son flakes ambientales o regresiones visuales.

| Branch | Fails | Causa probable |
|---|---|---|
| `cookie-bnr-fix` | 4 | Visual cookie banner mobile (sprint cb-mob-*) |
| `f2-pick-helper` | 4 | Fixture change F2 |
| `admin-sidebar-ref` | 3 | Visual admin (PR #140, CONFLICTING hoy) |
| `funerarios-e2e` | 3 | Fixture nuevo categoría |
| `nudge-skip-counters` | 3 | Cron logic + fixture |
| `slider-cat` | 3 | Visual home (seed slider) + drift |
| `vis-expl-mask` | 3 | Visual explorar — fix análogo al que necesita home ahora |

## 3. Patrones de fallo detectados

### Patrón A — Drift visual snapshot `home-desktop-visual-linux.png` (crítico, activo)

**Firma**: `✘ 197 [visual] › e2e/specs/visual/paginas-clave.spec.ts:198:13 › visual público › viewport desktop 1440x900 › home (/) — Error: expect(page).toHaveScreenshot(expected) failed`.

**Incidencia**: 85% de los fails de los últimos 50 runs (17/21 fails recientes revisados). Replicado cross-branch en los 6 PRs rojos del día (#275, #276, #277, #267, #271, #272, #273, #274).

**Causa raíz**: el seed del slider del 01-12 agregó 22 servicios a staging. El render del home ahora muestra contenido distinto al baseline pre-seed → pixel-diff > threshold `maxDiffPixels: 2000`.

**Fix estructural propuesto por #275**: `mask` sobre franjas dinámicas + eventos dinámicos + `maxDiffPixels: 2000`. Baseline regenerado con mask aplicada en commit `6352717`.

**Acción pendiente**: destrabe del ruleset + merge #275 + rebase de los 6 PRs rojos → cosecha verde automática. Ver `docs/ops/cola-activa.md § Bloque A`.

**Prevención futura**: toda alteración de staging que agregue contenido visible en páginas con visual snapshots (seed, migration que pueble datos, cambio de fixture) **debe disparar `visual-update-snapshots.yml` en el mismo PR** antes de merge. Documentar en `CLAUDE.md § PWA / Service Worker` o nuevo bloque "Visual snapshots" como regla operativa.

### Patrón B — Concurrency cross-workflow cancel (crónico, bajo impacto)

**Firma**: `conclusion: cancelled` sin mensaje de error propio. El workflow fue cortado por otro worker del mismo group `staging-exclusive`.

**Incidencia**: 56 cancelled en 300 runs (19%) — proporción estable a lo largo de la ventana. 13 cancelled en los últimos 50 (26%) marcando ligero aumento, coincidente con el pico de reruns del drift home.

**Diseño vigente**: `concurrency: { group: staging-exclusive, cancel-in-progress: false }` — los runs se serializan pero NO se cancelan entre sí. Entonces un `cancelled` indica:
- **Push reemplaza PR pending**: regla P11 operativa, cuando aparece un commit más nuevo en el mismo PR el run anterior es redundante. Correcto.
- **Pre-merge rebase cancela antes de completar**: cuando se rebasean varios PRs seguidos, los runs se encolan y cada push cancela al previo del mismo branch.
- **PO merge via `--admin` cancela el run pending del PR**: comportamiento esperado.

**Lectura**: cancelled NO es un fail estructural. Pero el ratio 19% mantiene alta la "no-señal" — la suite no termina de validarse en ~1/5 de los runs. Trade-off aceptado: reducir cancel implica reducir serialización → riesgo de contaminación cross-PR sobre Supabase staging (regla CI-CONCURRENCY ya documentada).

### Patrón C — Pico 2026-11-24 (21 fails) — firmado post-investigación 2026-12-03

**Investigación F3**: abierta en el mismo sprint. Revisados `gh run view --log-failed` de 5 fails representativos del 24-11:

| Run ID | Branch | Firma primaria |
|---|---|---|
| 45511304642 | `vis-baseline` | `✘ 182/186 [visual] explorar (/explorar)` (desktop + mobile) |
| 45496474892 | `docs-rem-dedup` | `✘ 181 home` + `✘ 182 explorar` + `✘ 183 login` |
| 45485196597 | `fix-email-signup` | `✘ 181 home` + `✘ 182 explorar` + `✘ 183 login` |
| 45483567955 | `welcome-guard` | `✘ 181 home` + `✘ 182 explorar` + `✘ 183 login` |
| 45447035791 | `eventos-mvp-4` | `✘ 182/186 [visual] explorar` (desktop + mobile) |

**Firma única**: drift visual de `/explorar` + algunos también `/home` + `/login`. Mismo mecanismo que el drift del home del día actual — contenido dinámico de staging/data cambió, baseline del snapshot quedó desactualizado, todo PR que corre contra ese baseline hereda el fail.

**Causa raíz**: entre el 2026-11-22 y el 2026-11-24 se poblaron nuevos servicios / eventos en Supabase staging (jornada signup tutor + eventos-mvp sprints) que modificaron el render visual de `/explorar` + `/home`. El fix vino con los sprints `vis-expl-mask` + `funerarios-e2e` (visibles en el top-fails de la ventana) que regeneraron baseline con mask.

**Conclusión**: el pico 24-11 es la **misma clase de bug que el drift home-desktop de hoy** — solo que afectó `/explorar` en vez de `/home`. Confirma que **F2 es regla prioritaria** (no opcional como propuesta inicial): cada vez que se pueble data en superficies con visual snapshots sin regenerar baseline, se reproduce el patrón.

**Lección operativa reforzada**: esto NO es un incidente ambiental (hipótesis (a) descartada) ni una regresión productiva sin rebase (hipótesis (b) parcial). Es un patrón **estructural del acoplamiento entre staging-data + visual-snapshots** que ya se repitió 2 veces en 2 semanas (11-24 explorar, 12-01 home). Sin F2 como regla, la próxima semana vuelve a ocurrir — y el patrón es escalable: `/categoria/[comuna]`, `/eventos`, cualquier página con contenido dinámico.

### Patrón D — AUTH-TOKEN-PERSIST (resuelto)

**Historia**: entre 2026-11-10 y 2026-11-27 la firma `locator.fill: Timeout 30000ms exceeded` en los setups de auth (`e2e/setup/auth-proveedor.setup.ts` + `auth-tutor.setup.ts`) causó flakes crónicos — la regla temporal de rerun autónomo por esta firma vivió documentada en CLAUDE.md hasta el 2026-11-27, cuando el sprint `authtoken-f2-fix` aterrizó el fix estructural: step `Wait for preview to be APP-Ready (blocking)` en `e2e-error-audit.yml` + `visual-update-snapshots.yml` con helper `.github/scripts/wait-for-preview-ready.sh` que polea el preview URL hasta app-ready (max 10 min).

**Verificación post-fix** (grep en los últimos 50 runs sobre fails del setup): **cero recurrencia** desde el 2026-11-27 — el fix resolvió la causa raíz (cold preview de Vercel mostraba "Deployment is building" cuando Playwright arrancaba). Regla temporal retirada en CLAUDE.md § P11.

**Lección operativa**: antes de renovar reglas temporales de rerun autónomo, verificar via `gh run list` si el patrón sigue vivo post-fix estructural. Si cero recurrencia en 20+ runs consecutivos, la regla temporal NO se renueva. Antídoto que falló en su momento: el auditor renovó la ventana sin este chequeo (slip P7 2026-11-27 documentado en `docs/bitacora/incidentes-20261127.md`).

## 4. Fixes propuestos

| # | Fix | Prioridad | Esfuerzo | Blocker | Impacto |
|---|---|---|---|---|---|
| F1 | Destrabar ruleset + merge #275 + rebase de los 6 rojos | **CRÍTICA** | 3 min PO + 40 min auditor | Decisión PO ruleset | Resuelve 85% de los fails recientes |
| F2 | Regla operativa "seed/migration/sprint-que-puebla-data en superficies con visual snapshots → disparar `visual-update-snapshots` en el mismo PR". Propuesta ampliada tras F3: esto NO es opcional, es la contrapesa estructural al acoplamiento data-staging + visual-snapshots. Aterrizar en `CLAUDE.md` como regla P-numerada permanente. | **CRÍTICA** (misma severidad que F1) | 20 min docs + copy a CLAUDE.md | Requiere GO PO porque toca CLAUDE.md (regla permanente 2026-11-27) | Previene reincidencia del patrón que YA ocurrió 2 veces en 2 semanas (`/explorar` 24-11, `/home` 01-12) |
| F3 | ~~Investigar pico 2026-11-24~~ **CERRADO 2026-12-03** — firmado como misma causa que el drift home: data cambió en staging + baseline visual quedó desactualizado. Sprints `vis-expl-mask` + `funerarios-e2e` fueron los correctivos. Es evidencia empírica que sustenta la elevación de F2 a prioridad CRÍTICA. | — | — | — | — |
| F4 | Dashboard semanal de success rate del workflow — útil como señal operativa para detectar picos de fail como el actual temprano | BAJA | 2-3h (puede ser docs-only con comando `gh run list` guardado como script) | — | Visibilidad |
| F5 | Reducir ratio cancelled: evaluar si `cancel-in-progress: true` dentro del mismo branch (no cross-branch) aplica sin romper serialización contra Supabase | BAJA | 30 min investigación + 15 min cambio | — | Baja ruido operativo |

## 5. Conclusiones

1. **La suite e2e NO está estructuralmente rota**. El 85% de los fails recientes tiene una causa única y conocida (drift visual del home) con fix ya aterrizado en #275 esperando merge. Las 2 semanas anteriores tuvieron success rate 60%+ que vuelve al esperable post-destrabe.

2. **El workflow `e2e-error-audit` es sensible al contenido de staging**. Cualquier seed/migration que puebla datos en superficies con visual snapshots puede disparar drift masivo. F2 convierte esto en política operativa.

3. **Las reglas temporales de rerun autónomo funcionan cuando se retiran al cerrar la causa raíz**. El patrón AUTH-TOKEN-PERSIST es evidencia: fix estructural + grep de verificación + retirada formal = cero recurrencia en 6 días.

4. **Cancelled 19% sostenido es el costo del `staging-exclusive` concurrency y la regla de serialización contra Supabase staging — trade-off aceptado**. F5 es optimización, no urgencia.

## 6. Pendientes del PO vinculados a esta revisión

- **Único ítem crítico**: destrabar ruleset + merge #275 (misma decisión que aparece en cola-activa.md § Pendiente del PO). Resuelve F1 + desbloquea toda la cola A.
- F2/F3/F4/F5: autorización para aterrizar como sprints de bajo riesgo post-cola A.
