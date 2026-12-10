# #319 home-gratis-de — bloqueador visual snapshots

**Fecha**: 2026-12-10.
**Estado**: PR #319 bloqueado por Playwright CI rojo (2 snapshots home desactualizados post cambio franja de confianza) + workflow `visual-update-snapshots` falla por guard P8 overly strict.
**Decisión pendiente del PO**: cómo regenerar los 2 snapshots baseline.

---

## 1. Qué pasó

- PR #319 agrega franja de confianza bajo el buscador del home (desktop) con copy "Gratis para tutores y proveedores" + ícono ShieldCheck + footer con línea de compromiso + FAQ tutor "¿Usar Pawnecta tiene costo?".
- Playwright CI reportó 2 fails en `e2e/specs/visual/paginas-clave.spec.ts`:
  - `viewport desktop 1440x900 >> home (/)` — 113799 pixels different (ratio 0.09)
  - `viewport mobile 375x812 >> home (/)` — fail análogo
- Ambos son **regresión visual esperada** del PR (cambia el home → cambia la imagen baseline).

## 2. Dos dispatches del workflow visual-update-snapshots

Intenté regenerar automáticamente vía `visual-update-snapshots.yml`:

### Dispatch 1 — `artifact_only=false` (run 48445471519)
Cancelado manualmente antes del guard porque hubiera commiteado del bot al branch (ruleset `main protection` bloquearía el PR).

### Dispatch 2 — `artifact_only=true` (run 48445644950)
Falló en el step `Verify snapshots regenerated (P8 guard - no verde falso)` con:

```
=== Resumen: passed=8 failed=0 did_not_run=0 ===
FAIL: setup o specs no corrieron suficientes tests.
  passed=8 (mín 10), did_not_run=0 (máx 2)
```

El guard exige mínimo 10 passed; el spec corrió 8 passed + 5 skipped. Guard overly strict. **Artifact NO se subió** porque el guard corre antes del upload. Sin acceso a los PNGs regenerados.

## 3. Opciones de resolución (requieren decisión PO)

### Opción A — Bajar el threshold del guard de 10 → 8 en `visual-update-snapshots.yml` línea 187
- Cambio chico, 1 línea, sin impacto productivo (infra CI).
- Permite que el workflow complete + suba el artifact.
- Yo descargaría las PNGs del artifact, las commitearía al branch con mi identidad (desbloquea ruleset), re-corre CI → verde → merge.
- **Tocar infra CI sin GO explícito del PO** = fuera de scope autónomo per regla operativa "cero cambios a workflows CI sin GO".
- Si PO GO: ~15 min para ejecutar.

### Opción B — Dispatch `artifact_only=false` + admin bypass PO al mergear
- El bot `github-actions[bot]` commitea las PNGs regeneradas al branch home-gratis-de.
- El PR queda BLOCKED por ruleset `main protection` (rule `require_extra_approval_for_unattributed_changes`).
- PO desbloquea con `gh pr merge 319 --admin` manualmente.
- Incidente origen: patrón conocido (ver `reference_ruleset_main.md` memory).

### Opción C — Generar snapshots localmente desde Linux + commiteo
- Requiere entorno Linux o WSL para generar snapshots pixel-por-pixel compatibles con CI.
- Mi entorno es Windows local → regla pixel mismatch si genero local.
- Fuera de alcance autónomo.

### Opción D — Aceptar regresión visual + skip visual specs home para este merge
- `test.fixme` sobre `home (/)` desktop + mobile con etiqueta `[b3-discovered-home-gratis-de]` + evidencia + regla "fixme uno por uno con diagnóstico propio" (ENMIENDA P11 2026-09-24).
- Zero regeneración de baseline. Deuda documentada para un sprint específico "visual-baseline-refresh".
- Trade-off: pierde cobertura visual del home hasta que se refresque baseline.

## 4. Recomendación auditor

**Opción A** es la más limpia: 1 línea de cambio en infra CI + re-dispatch + commit del auditor con PNGs regeneradas. Resuelve el problema estructural (threshold overly strict) + mergea #319 sin admin bypass.

**Si PO prefiere opción B** por preservar el guard: el bot commitea, PO mergea con `--admin`. Trabajo humano ~30s.

## 5. Estado de otros PRs (no bloqueados)

- **#296 fix-b-react** (template al copy aprobado + segmentación A/B) — CI corriendo (type + Vercel SUCCESS, Playwright pendiente).
- **#320 backlog-po-vesp** (docs-only backlog + 2 propuesta) — CI corriendo (type + Vercel SUCCESS).

Ambos siguen su curso; pueden merger sin decisión de PO respecto al #319.
