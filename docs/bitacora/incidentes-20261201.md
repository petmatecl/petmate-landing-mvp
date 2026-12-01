# Bitácora 2026-12-01

## Acta SQL prod aplicados — Funerarios + Unsubscribe unificado

**Ejecutor**: PO.
**Timing**: ~15:10 UTC.
**Rol SQL Editor**: `postgres` default (sin `SET LOCAL role`).
**Verificación independiente**: auditor via `supabase-prod-ro` MCP post-apply.

### (a) Servicios funerarios — INSERT categoría

Query verificación:
```sql
SELECT slug, nombre, descripcion, activa, orden
FROM public.categorias_servicio
WHERE slug = 'servicios-funerarios';
```

Resultado:
| slug | nombre | descripcion | activa | orden |
|---|---|---|---|---|
| `servicios-funerarios` | Servicios funerarios | "Acompañamiento sobrio y respetuoso cuando tu mascota necesita su despedida. Cremación, velorio y entierro." | **true** | **100** |

`SELECT COUNT(*) FROM categorias_servicio WHERE activa=true` → **10** (9 previas + 1 nueva).

**Estado**: ✅ aterrizado. Desbloquea sprint SERVICIOS-FUNERARIOS PR 4 (SEO landing) + PR 6 (e2e + capturas).

### (b) Unsubscribe unificado — `email_opt_outs`

Verificaciones:

- **Tabla existe**: ✅.
- **RLS enabled**: `pg_class.relrowsecurity = true` ✅.
- **3 policies** en `{authenticated}`:
  - `email_opt_outs_delete_own` (DELETE)
  - `email_opt_outs_insert_own` (INSERT)
  - `email_opt_outs_select_own` (SELECT)
- **4 índices**: `email_opt_outs_pkey` (PK), `email_opt_outs_user_cat_unique` (UNIQUE), `idx_email_opt_outs_category`, `idx_email_opt_outs_user` — match plan (2 explícitos + PK + UNIQUE).
- **Migración legacy**: `COUNT(*) WHERE source='migration_legacy' = 0`. Consistente con que no había `proveedores.nudge_opt_out = true` preexistentes (pool nudge: 4 con `nudge_count > 0`, cero con opt_out).

**Estado**: ✅ aterrizado. Desbloquea sprint EMAILS-UNSUBSCRIBE-UNIFIED (Opción B). Nota: diseño del esquema requiere refinamiento para destinatarios sin cuenta — ver sección "Unsubscribe sin cuenta" abajo.

## Evidencia positiva guard crons #243

**Merge guard**: 2026-11-30 20:57 UTC (`validateCronRequest` en 6 crons: `recordatorio-reserva`, `recordatorio-onboarding`, `recordatorio-mensajes`, `invitacion-resenas`, `reset-visitas-mes`, `cleanup-visitas-tracking`).

**Crons que corrieron post-merge con guard nuevo**:
- 2026-11-30 22:00 UTC → `recordatorio-reserva` (pool=0, 0 envíos — no es evidencia positiva per se).
- 2026-12-01 00:00 UTC → `reset-visitas-mes`.
- 2026-12-01 03:00 UTC → `cleanup-visitas-tracking`.
- 2026-12-01 10:00 UTC → `recordatorio-mensajes`.
- 2026-12-01 11:00 UTC → `invitacion-resenas`.
- 2026-12-01 14:00 UTC → `recordatorio-onboarding`.

**Evidencia positiva encontrada**: `reset-visitas-mes` del 2026-12-01 00:00 UTC. Query:

```sql
SELECT (SELECT COUNT(*) FROM proveedores WHERE visitas_mes > 0) AS pendientes_prov,
       (SELECT COUNT(*) FROM servicios_publicados WHERE visitas_mes > 0 AND activo=true) AS pendientes_serv,
       (SELECT COUNT(*) FROM proveedores WHERE visitas_mes = 0) AS cero_prov,
       (SELECT COUNT(*) FROM servicios_publicados WHERE visitas_mes = 0 AND activo=true) AS cero_serv;
```

Resultado (1-dic ~15 UTC):

| pendientes_prov | pendientes_serv | cero_prov | cero_serv |
|---|---|---|---|
| **1** | **1** | **29** | **23** |

Lectura:
- 29 proveedores + 23 servicios con `visitas_mes=0`.
- 1 proveedor + 1 servicio con `visitas_mes>0` (actividad del 1-dic post-reset).

**Mecanismo**: antes del reset (noviembre), estas filas tenían `visitas_mes` acumulado del mes. Si el cron del 1-dic 00:00 UTC **no hubiera pasado el guard**, todas mantendrían las visitas acumuladas de noviembre (no estarían en 0). El hecho de que 29+23 estén en 0 + solo 1+1 en >0 (actividad post-reset) demuestra que `reset_visitas_mes` RPC se ejecutó exitoso → **el cron pasó el guard nuevo**.

**Estado**: ✅ guard nuevo cubre invocaciones reales de Vercel Cron.

### Propuesta registro mínimo permanente (plan corto, sin implementar aún)

Agregar tabla `cron_runs` con:
```sql
CREATE TABLE cron_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cron_name text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  status text NOT NULL CHECK (status IN ('success', 'error', 'skipped_env', 'skipped_guard')),
  details jsonb
);
CREATE INDEX idx_cron_runs_name_started ON cron_runs(cron_name, started_at DESC);
```

Wire en cada handler cron: `INSERT` con `status='started'` al inicio + `UPDATE` con `status=success/error + ended_at + details` al cierre. Elimina la ambigüedad de pool=0 vs guard fail vs network. Consulta operativa:
```sql
SELECT cron_name, status, started_at
FROM cron_runs
WHERE started_at >= NOW() - INTERVAL '48 hours'
ORDER BY started_at DESC;
```

Scope: ~2h código (1 helper `recordCronRun` + wire en 6 crons + migration). Scope sprint dedicado post-launch.

---

## Acta cron_runs — SQL prod aplicado por PO

**Timing**: 2026-12-01 ~19:20 UTC.
**Ejecutor**: PO.
**Verificación independiente**: auditor via `supabase-prod-ro` MCP post-apply (2026-12-01 ~19:25 UTC).

Query de verificación:
```sql
SELECT
  EXISTS(SELECT 1 FROM information_schema.tables
          WHERE table_schema='public' AND table_name='cron_runs')                   AS tabla,
  EXISTS(SELECT 1 FROM pg_indexes
          WHERE indexname='idx_cron_runs_name_started')                              AS indice,
  (SELECT relrowsecurity FROM pg_class
    WHERE relname='cron_runs' AND relnamespace='public'::regnamespace)               AS rls_enabled,
  (SELECT COUNT(*) FROM pg_policies WHERE tablename='cron_runs')                     AS policies;
```

Resultado:
| tabla | indice | rls_enabled | policies |
|---|---|---|---|
| **true** | **true** | **true** | **1** |

**Estado**: ✅ migration aterrizada limpio en prod. `cron_runs` lista para recibir INSERTs de los 6 crons productivos al próximo tick de Vercel Cron.

**PR #266 cron-runs**: NO merge autónomo hasta (a) test fail-safe que demuestre `withCronRun` ejecuta trabajo si tabla no existe / insert reventa (hecho local, 7/7 pass, pendiente push) + (b) CI verde.

---

## Rechazo del SQL Tiendas opción A v1 — causa raíz

**Timing**: 2026-12-01 ~19:XX UTC (PO detectó el defecto antes de aplicar en prod).

**Qué iba a fallar**: `migrations/20261201_tiendas_directorio_opcion_a.sql` (v1) incluía:
```sql
CREATE INDEX IF NOT EXISTS idx_proveedores_tipo_entidad_estado
    ON public.proveedores (tipo_entidad, estado)
    WHERE tipo_entidad = 'tienda';
```
pero `proveedores.tipo_entidad` en prod tiene:
```sql
CHECK (tipo_entidad = ANY (ARRAY['persona_natural'::text, 'empresa'::text]))
```

→ el bloque habría aplicado sin error (ningún INSERT durante la migration), pero **el primer INSERT real de una tienda** con `tipo_entidad='tienda'` habría reventado con `23514 check_violation`. Bug latente.

**Hallazgo adicional** — la diff schema `proveedores` entre staging y prod **es cero**. El CHECK `tipo_entidad` es idéntico en ambos entornos (confirmado vía `supabase-prod-ro` + `supabase-staging-rw` el mismo turno). **Entonces la causa raíz NO es "divergencia de esquema"**, es:

> **Mi verificación en staging solo contó columnas, policies, indexes y constraints. Nunca intentó un INSERT real con `tipo_entidad='tienda'`. El CHECK constraint solo se activa en INSERT/UPDATE de ese valor → verificación superficial dio verde falso.**

Mismo patrón que P8 (resultado negativo sin control positivo): la verificación por conteo ejerce un camino que no toca el camino productivo del caso de uso.

**Rediseño v2 (aplicado tras GO PO)**:
- Nueva columna `tipo_perfil text NOT NULL DEFAULT 'servicios' CHECK IN ('servicios','tienda','ambos')` separada de `tipo_entidad` (sigue siendo persona_natural|empresa).
- Índice parcial usa `tipo_perfil IN ('tienda','ambos')`.
- Cubre "negocio tienda que además ofrece servicios" via `tipo_perfil='ambos'`.
- Vista `proveedores_publicos` extendida con las 8 columnas nuevas (tipo_perfil + tienda_*).
- GRANTs permissive + RLS strict — mismo patrón `categorias_servicio`.

**Evidencia smoke staging real** (no contar columnas — escribir caso de uso completo):
1. INSERT 3 `auth.users` + 3 `proveedores` (tipo_perfil='tienda', tipo_entidad='empresa', tienda_tipo ∈ fisica|virtual|ambas) + 6 vínculos `proveedor_categoria_tienda`.
2. `SET LOCAL ROLE anon` + `SELECT ... FROM proveedores_publicos WHERE tipo_perfil IN ('tienda','ambos')` → 3 rows retornadas con dirección, sitio_web, zona_despacho correctos.
3. `SET LOCAL ROLE authenticated` + `set_config('request.jwt.claims', '{"sub":"<uuid>"}')` → RLS "Owner full access" retorna solo el propio proveedor (1 de 3). ✅.
4. `DELETE FROM auth.users WHERE id LIKE 'aaaaaaaa-%'` → cascade: 0 proveedores restantes, 0 vínculos restantes.

Evidencia completa aterrizada en el commit del PR #263 post-rediseño (migration file + plan doc actualizados).

### Diferencias de schema `proveedores` staging vs prod (al 2026-12-01)

**Columnas**: idénticas en ambos entornos (confirmado info_schema.columns).

**CHECK constraints en prod**:
- `proveedores_estado_check`: `estado IN ('pendiente','aprobado','suspendido','rechazado')`.
- `proveedores_favoritos_total_check`: `favoritos_total >= 0`.
- `proveedores_tipo_entidad_check`: `tipo_entidad IN ('persona_natural','empresa')`.
- `proveedores_verificacion_estado_check`: `verificacion_estado IN ('sin_enviar','pendiente','aprobado','rechazado')`.
- `proveedores_visitas_mes_check`: `visitas_mes >= 0`.
- `proveedores_visitas_total_check`: `visitas_total >= 0`.

**CHECK en staging adicionales** post-intentos previos del sprint:
- `proveedores_tienda_tipo_check`: `tienda_tipo IS NULL OR tienda_tipo IN ('fisica','virtual','ambas')` — residuo de v1 staging apply.

Tras aplicar v2 en staging, ambos entornos convergerán con el mismo set + el nuevo `proveedores_tipo_perfil_check`.

**Triggers user-defined en prod** (idénticos a staging):
- `proveedores_guard_trigger` (BEFORE UPDATE, RLS adicional sobre columnas protegidas).
- `trg_proveedor_perfil_completo` (BEFORE UPDATE OF 9 columnas de perfil).
- `trg_proveedores_updated_at` (BEFORE UPDATE touch updated_at).

Ninguno interfiere con INSERT de tienda nueva; el guard solo rechaza UPDATE de columnas sensibles (estado, roles, rut_verificado, etc.) desde non-admin. Los nuevos tipo_perfil + tienda_* NO están en la lista de guard — se pueden actualizar libremente por el dueño.

**RLS policies en prod** (idénticas a staging):
- `Admin read all` (SELECT USING is_admin()).
- `Admin update all` (UPDATE USING is_admin()).
- `Owner full access` (ALL USING auth.uid() = auth_user_id).
- `Proveedores pueden actualizar su perfil` (UPDATE auth.uid() = auth_user_id).
- `Proveedores pueden crear su propio perfil` (INSERT WITH CHECK auth.uid() = auth_user_id).

Tiendas se crean por el mismo path INSERT — con `auth.uid()` matcheando `auth_user_id`. Sin fricción adicional.

---

## Regla nueva desde 2026-12-01: SQL prod requiere escritura real en staging + comparación de esquema contra prod

**Dispatch del PO**: 2026-12-01 PM, post rechazo Tiendas v1.

**Regla**: toda migration prod entregada al PO debe incluir evidencia de:

1. **Escritura real del caso de uso en staging** (no conteo de columnas): INSERT/UPDATE/DELETE de datos que ejerciten los paths productivos (INSERT real con todos los CHECKs activos, SELECT como anon y como dueño, cascade delete). Capturar resultado en el reporte/acta.

2. **Comparación de esquema contra prod** (no asumir paridad staging↔prod): usar `supabase-prod-ro` MCP para listar CHECK constraints, triggers, RLS policies, grants sobre las tablas afectadas + diff explícito contra el equivalente en staging. Si hay divergencia, aterrizar como hallazgo separado antes de la migration.

**Antídoto operativo pre-entrega SQL prod**:
- Script SQL de smoke staging que prueba EL caso de uso completo (insert real + lectura en roles cliente + cleanup). Si el smoke pasa limpio + verify matrix matchea → entregar al PO. Si falla → ajustar bloque + re-smoke.
- Query comparativa `pg_constraint`/`pg_policies`/`pg_trigger` staging vs prod en el reporte, no solo `information_schema.columns`.

**Caso canónico**: Tiendas v1 rechazado + Tiendas v2 aplicado tras smoke real (insert 3 tiendas + lectura anon/dueño + cleanup). Esta acta documenta ambos pasos.

Sprint que la origina: directivas PO 2026-12-01 PM — ver mensaje con las 7 directivas.

---

## Acta Tiendas opción A v2 — SQL prod aplicado por PO 2026-12-01 ~19:54 UTC

**Ejecutor**: PO.
**Timing**: 2026-12-01 ~19:54 UTC.
**Verificación independiente**: auditor via `supabase-prod-ro` MCP post-apply.

### Verify matrix prod

| Métrica | Esperado | Real prod |
|---|---|---|
| `tipo_perfil` columna + CHECK whitelist | 1 | **1** ✅ |
| `check_tipo_perfil` definición | `(tipo_perfil = ANY ('servicios','tienda','ambos'))` | **matchea** ✅ |
| Columnas `tienda_*` | 7 | **7** ✅ |
| Seed `categorias_tienda` | 5 | **5** ✅ |
| Policies RLS (categorias_tienda + proveedor_categoria_tienda) | 3 | **3** ✅ |
| Indexes (`tipo_perfil` parcial + `zona_despacho` GIN) | 2 | **2** ✅ |
| Vista `proveedores_publicos` con columnas nuevas | 4 | **4** ✅ |
| Proveedores existentes con `tipo_perfil='servicios'` | 30 | **30** ✅ |
| Visibles en vista proveedores_publicos | 30 | **30** ✅ |

### Permisos aplicados (post-revisión PO — mínimo privilegio)

Verificados via `pg_class.relacl` (porque `information_schema.role_table_grants` retornó `[]` por sesgo del rol MCP read-only — ver CLAUDE.md P6 excepción crítica 2026-08-14):

```
categorias_tienda:
  postgres=arwdDxtm/postgres
  anon=r/postgres                  (SELECT)
  authenticated=r/postgres         (SELECT)
  service_role=arwdDxtm/postgres   (ALL)

proveedor_categoria_tienda:
  postgres=arwdDxtm/postgres
  anon=r/postgres                  (SELECT)
  authenticated=arwd/postgres      (SELECT, INSERT, UPDATE, DELETE)
  service_role=arwdDxtm/postgres   (ALL)
```

### Vista proveedores_publicos — `security_invoker=false` preservado

`pg_class.reloptions` prod retorna `['security_invoker=false']` — la cláusula `WITH (security_invoker = false)` del bloque preservó la opción explícita que tenía en prod pre-apply. Sin esa cláusula, `CREATE OR REPLACE VIEW` la hubiera reseteado al default, con riesgo de cambio de comportamiento silencioso de RLS.

### Smoke público prod post-apply (sin login, browser-anónimo)

| Ruta | HTTP | TTFB |
|---|---|---|
| `/` | 200 | 599 ms |
| `/explorar` | 200 | 529 ms |
| `/servicios-funerarios` | 200 | 506 ms |
| `/proveedor/a8957ef4-...` (random existente) | 200 | 1.57 s |

**Estado**: ✅ cero regresión en flows públicos existentes.

### Smoke staging con permisos mínimos aplicados (real caso de uso)

Setup (service_role): 3 auth.users + 3 proveedores (tipo_perfil='tienda', tipo_entidad='empresa') con `tienda_tipo` variando `fisica`/`virtual`/`ambas`.

Alta de vínculos categoría **como dueño** (SET LOCAL ROLE authenticated + `set_config('request.jwt.claims','{"sub":<uuid>}')` por cada tienda):
- Dueño `eeeeeeee-...-001` (fisica) → INSERT 2 vínculos (alimento, accesorios). ✅
- Dueño `eeeeeeee-...-002` (virtual) → INSERT 3 vínculos (alimento, juguetes, higiene). ✅
- Dueño `eeeeeeee-...-003` (mixta) → INSERT 1 vínculo (general). ✅

Grants mínimos + RLS `pct_owner_write` validados: cada dueño solo puede escribir sobre SUS vínculos.

Lectura anon via `proveedores_publicos` + LEFT JOIN `proveedor_categoria_tienda` → retornó las 3 tiendas con `tienda_direccion`, `tienda_sitio_web`, `tienda_zona_despacho` + array de slugs categorías correcto por cada una.

Lectura dueño (mixta) via `proveedores` con RLS Owner full access → retornó 1 row (solo su propio proveedor). ✅

Cleanup DELETE auth.users cascade → 0 restantes en las 3 tablas.

### Rollback v2 disponible

Bloque completo (BEGIN/COMMIT + snapshot de vista pre-apply) comentado al final de `migrations/20261201_tiendas_directorio_opcion_a.sql`. Idempotente. Restaura la vista `proveedores_publicos` exactamente como estaba en prod antes del apply (49 columnas sin las 8 nuevas).

### Deuda: wizard de registro tienda

Formulario wizard (sprint tiendas-wizard, próximo) debe **avisar explícitamente** al dueño que `tienda_direccion` + `tienda_lat/lng` **serán públicas** en la ficha (la vista `proveedores_publicos` los expone sin redondear, a diferencia de `lat/lng` del proveedor servicios que van `round(x, 2)`). Decisión de producto correcta para local comercial — pero el consentimiento del operador debe ser explícito en el form.

Anotado en el plan `docs/planes/tiendas-directorio-opcion-a-20261201-plan.md` § 10 (wizard — avisos de privacidad).


