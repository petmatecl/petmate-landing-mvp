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
