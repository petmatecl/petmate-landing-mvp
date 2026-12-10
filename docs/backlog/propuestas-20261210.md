# Backlog propuestas — 2026-12-10

Propuestas de deuda técnica y de producto que PO pidió aterrizar al backlog sin implementar. 5 ítems. Todos con diagnóstico + propuesta + estimación.

---

## 1. unidad-preserva [por hora]/[por viaje]/[por servicio] — ¿flake o bug?

**Spec**: `e2e/specs/prim-serv-b/unidad-preserva-al-guardar.spec.ts:126` (test parametrizado, 1 variante por unidad_precio).

**Historial observado 2026-12-10** sobre 10 runs del workflow `e2e-error-audit`:

| Variante | ✓ | ✘ | Patrón del fail |
|---|---|---|---|
| `[por hora]` | 9 | 1 | 0ms crash `createUser fail: already registered` |
| `[por viaje]` | 9 | 1 | 26.7s `page.waitForSelector` TimeoutError |
| `[por servicio]` | 9 | 1 | 20.4s `element(s) not found` |
| `[por mes]`, `[por noche]`, `[por paseo]`, `[por día]`, `[por consulta]`, `[por sesión]`, `[por visita]` | 10 | 0 | — |

**Observación clave**: las variantes rotan al fallar — no es una sola `unidad_precio` consistentemente rota. El fail aparece ~1 run de cada 10 en **alguna** variante distinta cada vez.

**Hipótesis**:
- **No es bug del select** de `unidad_precio` en `ServiceFormModal`: si lo fuera, la misma variante fallaría consistentemente (mismo valor del select).
- **Sí es flake del fixture**: el test crea una cuenta proveedora nueva por variante (patrón `createUser` en `beforeAll`). La rotación entre `[por hora] already registered` (idempotencia rota del email) y `[por viaje/servicio] element not found` (modal lento al abrir) sugiere dos causas combinadas:
  1. **Cleanup entre variantes incompleto** — un run previo dejó la cuenta del email generado y la 1ª variante que la encuentra crashea con `already registered`. Siempre la 1ª que corre después del leftover, por lo que la variante que falla rota según el orden alfabético/numérico que Playwright use para parametrizar.
  2. **Modal `ServiceFormModal` lento al abrir en preview cold** — las variantes posteriores cuando el worker ya navegó varias veces (preview Vercel caliente) corren más rápido; las primeras pueden hit timeout.

**Propuesta de fix** (sprint chico, <2h):
1. **Idempotencia del fixture**: `ensureAuthUser` debe hacer `admin.auth.admin.deleteUser(previous)` si ya existe antes de crear, no fallar con `already registered`. Patrón ya presente en `scripts/seed-demo-proveedor.ts`.
2. **Timeout del `ServiceFormModal` open**: subir `page.waitForSelector` timeout de default (5s) a 15s en la helper del fixture, para absorber cold start del preview.
3. **Dato empírico pre-fix**: medir mediana + p95 de `[por sesión]` + `[por consulta]` (variantes consistentemente verdes) para confirmar que los fails son outliers de la cola de distribución.

**Prioridad**: **Media**. Al 90%+ pass rate no es un bloqueador crítico, pero ruido en CI que confunde triage de otros PRs (ejemplo #335 iter 1 — se asumió flake pre-existente, correcto, pero costó un rerun autónomo y un diagnóstico).

---

## 2. CONVERSION-FORMULA-CAP — tasa de conversión puede pasar 100% en prod

**Contexto**: el dashboard de proveedor (`/proveedor` tab Métricas) calcula tasa de conversión como `contactos / vistas * 100%`. Si el proveedor recibe más contactos que vistas en la ventana medida, el valor pasa de 100% — hoy renderiza "122%", "187%", etc. sin cap.

**Por qué puede pasar en prod**:
- Las vistas (`eventos_tracking.vista_servicio`) se registran solo con cookie-consent otorgado (gate client-side). Los contactos (`contactos.*`) se registran siempre que el user autenticado complete la acción. Un user sin consent dispara `contacto` pero no `vista` → ratio ilimitado.
- También: ventanas de agregación distintas (vistas 7d vs contactos 30d) — si el proveedor tuvo pico contactos último mes pero no vistas esta semana, ratio > 100%.

**Propuesta**:
- Capar `conversionRate` a 100% en el display (`lib/useProveedorStats.ts`): `Math.min(100, (contactos/vistas)*100).toFixed(1) + '%'`.
- Opcionalmente, mostrar un tooltip con el valor crudo + explicación ("hay más contactos registrados que vistas en el período medido — algunos tutores contactan sin cookies de analítica").
- NO cambiar la fórmula del cron/report — solo el display.

**Prioridad**: **Media**. No es un bug crítico (los proveedores inteligentes entienden que es un número relativo), pero una cifra >100% genera reporte innecesario y da impresión de métrica rota.

---

## 3. EVENTOS-INSERT-ANTI-SPAM — proteger `eventos_tracking` de abuse

**Contexto**: tras merge de #331 eventos-fix (2026-12-10), los call sites `vista_servicio`, `click_chat`, `click_whatsapp` ahora disparan correctamente INSERTs contra `public.eventos_tracking`. Sin rate-limit ni validación anti-spam, un atacante puede abrir una ficha N veces en loop + ejecutar `fetch /rest/v1/eventos_tracking` con payload custom → inflar vistas del servicio o inyectar eventos falsos (ej. `click_whatsapp` sin clic real).

**Vectores reales**:
1. **Inflar vistas** de un servicio propio (proveedor "trucho") para subir en el dashboard — hoy requiere refresh manual pero puede automatizarse.
2. **Inflar vistas** de un competidor para descreditar su ratio de conversión.
3. **Inyectar `click_whatsapp`/`click_chat`** con `user_id` propio para generar señal de interés falso.

**Propuestas** (ordenadas por costo/beneficio):
- **A. Rate-limit por IP** (middleware): max N inserts/min por IP + servicio. Implementación simple con Upstash Redis (ya tenemos Pro). Usar `lib/rateLimit.ts` pattern.
- **B. Deduplicación por fingerprint**: hash (IP + servicio_id + hora) como `eventos_tracking.fingerprint` columna nueva. INSERT idempotente por `ON CONFLICT (fingerprint) DO NOTHING`. Requiere migration + columna indexada.
- **C. Validación server-side del tipo**: trigger BEFORE INSERT que valida (a) `tipo IN ('vista_servicio','click_chat','click_whatsapp')`, (b) `user_id` matchea `auth.uid()` si está presente, (c) `metadata.source` no contiene strings sospechosos.
- **D. Soft-delete de huérfanos**: cron job semanal que marca como `stats_bucket='excluido'` filas sospechosas (ej. mismo servicio_id + >100 vistas en 1h desde la misma IP).

**Mínimo viable**: A (rate-limit IP). B/C/D son defensas en profundidad para post-scale.

**Prioridad**: **Media**. Ningún abuse detectado en prod aún — pero #331 recién abrió la superficie, es cuestión de tiempo. Sprint chico sube la barrera >100x.

---

## 4. RLS-DRIFT — versionar policies de prod no en repo

**Contexto**: `CLAUDE.md` menciona 15 tablas prod + `contactos` con RLS policies únicamente en producción, no versionadas en `migrations/*.sql`. Cada cambio vive solo en Studio prod → deuda operacional severa:
- Cero rollback si una policy mala tumba catálogo.
- Cero diff entre prod y staging — bugs tipo "en prod funciona, en staging no" costosos de diagnosticar.
- Cero reproducibilidad si el proyecto Supabase requiere migración/clone.

**Propuesta**:
1. **Audit**: dump `pg_policies` de prod vía `supabase-prod-ro` MCP → archivo `migrations/_rls-baseline-prod-20261210.sql` (formato CREATE POLICY). Snapshot read-only.
2. **Diff staging**: mismo dump en staging → diff. Lista de divergencias conocidas.
3. **Migration incremental**: por cada divergencia, CREATE POLICY ... IF NOT EXISTS en migration numerada. Aplicada a staging + prod.
4. **Automación**: GitHub Action que compara semanalmente `pg_policies` de prod vs último migration committed → warn si hay drift.

**Tablas afectadas** (según CLAUDE.md):
- `servicios_publicados`, `proveedores`, `usuarios_buscadores`, `evaluaciones`, `conversations`, `messages`, `contactos`, `agendamientos`, `favoritos`, `notifications`, `certificaciones`, `eventos`, `eventos_tracking`, `event_rsvps`, `blog_posts`, `categorias_servicio`.

**Prioridad**: **Alta** operacional, **Media** urgencia. Sin este inventario el próximo bug grave de RLS en prod no se puede diagnosticar sin acceso a prod Studio directo.

**Esfuerzo**: Medio (1-2 días auditor + validación PO del diff).

---

## 5. CLEANUP-E2E-STAGING — huérfanos acumulados en staging

**Contexto**: #335 publica-fase3 CI falló iter 3 por timeout de `beforeAll` 60s. Log muestra el fixture F2 `cleanup orphans` limpiando **82-85 servicios "Cuidado de mascota (test F2-3)"** de runs previos. El cleanup serializado excede el timeout → F2 crashea antes de ejecutar.

**Causa raíz**:
- Los fixtures F2 crean servicios con prefijo determinístico pero el `afterAll` solo limpia los que el mismo run creó. Si un run crashea mid-way, los servicios quedan huérfanos.
- Al acumular 80+ huérfanos, el próximo `beforeAll` intenta limpiar todo lo histórico antes de empezar → timeout.

**Propuesta inmediata (una query SQL)**:
```sql
-- Staging-only. Verificar antes de ejecutar que estamos en staging (jmtadvdkicyylcwjcmcl).
DELETE FROM public.servicios_publicados
 WHERE titulo LIKE 'Cuidado de mascota (test F2-3)%'
   AND created_at < now() - interval '2 days';

DELETE FROM public.servicios_publicados
 WHERE titulo LIKE 'Servicio F2-2B (test e2e)%'
   AND created_at < now() - interval '2 days';
```
Expected: ~85 filas eliminadas. Tras ejecutar, re-push `publica-fase3` → esperado CI verde.

**Propuesta estructural (sprint chico)**:
1. **Cleanup cron**: GitHub Action diaria que ejecuta las 2 queries de arriba contra staging. Costo: un workflow + CRON_SECRET + llamada REST.
2. **Fixture robusto**: cambiar `afterAll` a un `global.teardown` script que corre al final de toda la suite, no por describe. Captura huérfanos de todos los specs.
3. **Alerting**: cuando `beforeAll` limpia >20 orphans, Slack/Telegram warning (no bloquea el run).

**Prioridad**: **Alta** (bloqueador activo de #335).

---

## Resumen de prioridades

| Ítem | Prioridad | Esfuerzo | Dependencia |
|---|---|---|---|
| 5. CLEANUP-E2E-STAGING | **Alta** | <1h (query) + medio día (cron) | Bloqueador #335 |
| 4. RLS-DRIFT | **Alta** op / **Media** urgencia | 1-2 días | — |
| 1. unidad-preserva fix | **Media** | <2h | — |
| 2. CONVERSION-FORMULA-CAP | **Media** | <1h | — |
| 3. EVENTOS-INSERT-ANTI-SPAM | **Media** | 1 día (A), 3 días (A+B+C) | #331 (ya mergeado) |

Agregar los 5 a `BACKLOG.md > PEDIDOS DIRECTOS DEL PO` o sección equivalente cuando PO confirme priorización.
