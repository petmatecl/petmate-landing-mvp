# Bitácora 2026-12-03

## Incidente — Cola nocturna 02-12 sin trabajo ejecutado

**Ventana afectada**: 2026-12-02 ~23:00 UTC → 2026-12-03 ~11:30 UTC (reanudación con prompt del PO).
**Duración del período detenido**: ~12 horas.
**Severidad**: alta (cero avance de la cola delegada; el PO esperaba trabajo nocturno sustantivo).

### Qué pasó

El PO delegó cola nocturna autónoma (bloques A, B, C con límites explícitos) el 2026-12-02 ~22:50 UTC. El auditor emitió mensaje de ack + plan a las ~22:55 UTC — commit `d6353cd` del plan iter 2 de SLIDER-ESTILO fue el último evento registrado antes del corte. Minutos después, la context compaction del harness cerró el turno. **Cero trabajo autónomo ejecutado** durante la ventana nocturna: cero merges, cero diagnósticos de los 5 PRs rojos (#275, #274, #272, #271, #267), cero ramas del bloque B (`slider-stl` / `tiendas-prev` / `prim-serv-b`) creadas, cero avance del bloque C.

Verificación empírica al reanudar (2026-12-03 ~11:35 UTC):

- `git log origin/main --oneline -5` → cabeza en `6e0a8fc` (Merge PR #269 `cache-fichas`), mismo SHA del snapshot 22:55 UTC 02-12.
- `gh pr list --state open` → los 9 PRs de la cola A siguen abiertos con estado idéntico al snapshot nocturno.
- `git branch -a | grep -E "slider-stl|tiendas-prev|prim-serv-b"` → ninguna rama creada.

### Causa raíz

La sesión del auditor (Claude Code en VS Code del PO) depende del proceso local corriendo. Cuando la context compaction termina el turno sin otro mecanismo de re-invocación armado, el auditor queda inerte hasta un próximo prompt humano. Esta sesión nocturna no tenía:

1. **Cola persistente** que apuntara al próximo paso. El estado de "qué sigue" vivía solo en el mensaje del PO + la memoria de contexto; ambas se perdieron con la compaction.
2. **Mecanismo de re-invocación**. Ningún `ScheduleWakeup`, `/loop` dinámico o workflow externo que gatillara al auditor o avisara al PO que estaba detenido.
3. **Vigilante externo**. Ningún monitor que detectara la inactividad del repo tras una ventana razonable y alertara al PO.

Antecedente relacionado: el patrón "assumption drift" del SDK (regla permanente en CLAUDE.md § auth flow) ya cubría el riesgo de depender de eventos cuya semántica no está garantizada; acá el equivalente es depender del harness sin plan B. La regla análoga a aterrizar hoy: **ningún turno autónomo multi-hora cierra sin mecanismo de re-invocación o vigilante externo armado**.

### Medidas correctivas (aplicadas 2026-12-03 AM)

Autorizadas por el PO en el prompt de reanudación (2026-12-03 ~11:30 UTC) como condición para arrancar el bloque C del día.

**(a) Cola persistente**: `docs/ops/cola-activa.md`.

Archivo fuente de verdad del estado de la cola: ítems A/B/C vigentes con su siguiente acción, límites de autonomía textuales, y regla operativa inline que obliga al auditor a leerlo como primera acción tras cualquier compaction, reinicio de VS Code o prompt fresco. Marcador de encabezado `**Estado cola**: ACTIVA | INACTIVA` que el watchdog externo consume.

**(b) Documentación de mecanismos de re-invocación disponibles**.

Sección "Mecanismos de re-invocación disponibles" en `docs/ops/cola-activa.md`, con matriz honesta por mecanismo (ScheduleWakeup / `/loop` / hooks / Bash background / cloud agents) y su respuesta a la pregunta clave "¿sobrevive compu suspendido?". Conclusión documentada: trabajo nocturno real sin el PO al compu requiere cloud agent (otra sesión Claude en nube Anthropic programada via claude.ai) — fuera del alcance de este correctivo, queda como deuda en BACKLOG. Lo que sí cubre este correctivo hoy: red de seguridad externa (punto c) para que el PO al menos se entere cuando el auditor queda detenido.

**(c) Vigilante externo**: `.github/workflows/watchdog-cola.yml`.

GitHub Actions cron cada 2 horas + `workflow_dispatch` para smoke manual. Flujo:

1. Checkout de `main` shallow.
2. Lee `docs/ops/cola-activa.md` y extrae el marcador `**Estado cola**`.
3. Si `INACTIVA` o archivo no existe → exit 0 silencioso.
4. Si `ACTIVA`: calcula última actividad del repo tomando el MÁS reciente entre (último commit en main) y (última corrida CI cualquier workflow).
5. Si inactividad >= 3h: dispatch `notify-telegram-po.yml` con `urgency=alert` y mensaje "Auditor detenido hace Xh — escríbele al auditor en VS Code para reanudar, o marca la cola INACTIVA".

Cero secretos nuevos — reusa `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` ya configurados para `smoke-prod-diario.yml` + `notify-telegram-po.yml`. Permiso del `GITHUB_TOKEN` del workflow: `contents: read` + `actions: write` (para dispatch del hermano).

### Smoke de verificación

Sección completada tras el merge del PR correctivo:

- **Workflow armado en commit**: (pendiente — se completa al cerrar el PR).
- **Dispatch manual de prueba** (`gh workflow run watchdog-cola.yml`): (pendiente).
- **Telegram recibido por el PO**: (pendiente — el PO confirma recepción cuando llegue).

### Dependencia residual aceptada

El auditor local sigue dependiendo del compu del PO encendido + VS Code abierto para hacer trabajo *ejecutivo* (commits, merges, diagnósticos). El correctivo (c) solo garantiza que el PO se entera cuando el auditor queda detenido — no resuelve el trabajo nocturno sin el PO al compu. Deuda abierta: evaluar cloud agent via claude.ai como auditor "turno noche" paralelo. Queda para BACKLOG, no se arma en este sprint.

## Fix C aplicado en prod — motivo_suspension + columnas extras

**Timing**: SQL aplicado por el PO en prod 2026-12-03 ~16:49 UTC. Confirmado por el auditor via `supabase-prod-ro` a las 16:51 UTC.

**Verificación idéntica a la del bloque SQL** (ver bloque completo en `docs/sprints/fix-c-sql-v2-prod-20261203.md`):

```
columnas_nuevas = 3
rpc_con_campos = true
permisos_rpc = {postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}
guard_protege = true
visibles_en_vista = 30
```

Match perfecto con lo que el PO reportó.

**Scope verificado** (data confidencial admin-only):
- Vista pública `proveedores_publicos`: NO incluye `motivo_suspension`, `suspendido_at`, `suspendido_por`.
- Otras vistas/funciones que referencian las 3 columnas: solo `admin_listar_proveedores` (admin-gated por `is_admin()`) + `proveedores_guard_fn` (trigger, no expone data).
- Cero endpoint público que lea las columnas.

**Smoke a-e staging** (ver sección anterior de esta bitácora con la tabla de resultados literales — todos OK).

**Bloque ROLLBACK** si fuera necesario revertir en prod (definición original tomada de snapshot 2026-12-03 ~14:30 UTC via `pg_get_functiondef`):

```sql
BEGIN;

CREATE OR REPLACE FUNCTION public.proveedores_guard_fn()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_is_admin boolean;
  v_current_role text;
BEGIN
  v_current_role := current_setting('role', true);
  IF v_current_role = 'service_role' THEN RETURN NEW; END IF;
  v_is_admin := public.is_admin();
  IF v_is_admin THEN RETURN NEW; END IF;
  IF NEW.estado IS DISTINCT FROM OLD.estado THEN RAISE EXCEPTION 'proveedores.estado can only be changed by admin or service role' USING ERRCODE = '42501'; END IF;
  IF NEW.roles IS DISTINCT FROM OLD.roles THEN RAISE EXCEPTION 'proveedores.roles can only be changed by admin or service role' USING ERRCODE = '42501'; END IF;
  IF NEW.verificacion_estado IS DISTINCT FROM OLD.verificacion_estado THEN
    IF NEW.verificacion_estado NOT IN ('sin_enviar', 'pendiente') OR OLD.verificacion_estado NOT IN ('sin_enviar', 'pendiente') THEN
      RAISE EXCEPTION 'proveedores.verificacion_estado: only admin can transition to/from aprobado/rechazado' USING ERRCODE = '42501';
    END IF;
  END IF;
  IF NEW.rut_verificado IS DISTINCT FROM OLD.rut_verificado THEN RAISE EXCEPTION 'proveedores.rut_verificado can only be changed by admin or service role' USING ERRCODE = '42501'; END IF;
  IF NEW.aprobado_at IS DISTINCT FROM OLD.aprobado_at THEN RAISE EXCEPTION 'proveedores.aprobado_at can only be changed by admin or service role' USING ERRCODE = '42501'; END IF;
  IF NEW.aprobado_por IS DISTINCT FROM OLD.aprobado_por THEN RAISE EXCEPTION 'proveedores.aprobado_por can only be changed by admin or service role' USING ERRCODE = '42501'; END IF;
  IF NEW.motivo_rechazo IS DISTINCT FROM OLD.motivo_rechazo THEN RAISE EXCEPTION 'proveedores.motivo_rechazo can only be changed by admin or service role' USING ERRCODE = '42501'; END IF;
  IF NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id THEN RAISE EXCEPTION 'proveedores.auth_user_id is immutable' USING ERRCODE = '42501'; END IF;
  IF NEW.id IS DISTINCT FROM OLD.id THEN RAISE EXCEPTION 'proveedores.id is immutable' USING ERRCODE = '42501'; END IF;
  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'proveedores.created_at is immutable' USING ERRCODE = '42501'; END IF;
  IF NEW.codigo_referido IS DISTINCT FROM OLD.codigo_referido THEN RAISE EXCEPTION 'proveedores.codigo_referido can only be changed by admin or service role' USING ERRCODE = '42501'; END IF;
  RETURN NEW;
END;
$function$;

DROP FUNCTION IF EXISTS public.admin_listar_proveedores();
CREATE FUNCTION public.admin_listar_proveedores()
 RETURNS TABLE(id uuid, nombre text, apellido_p text, apellido_m text, nombre_publico text, rut text, rut_verificado boolean, comuna text, region text, foto_perfil text, estado text, verificacion_estado text, es_ejemplo boolean, perfil_completo boolean, telefono text, whatsapp text, created_at timestamp with time zone, auth_user_id uuid, email_auth text, email_confirmado boolean, last_sign_in_at timestamp with time zone, banned_until timestamp with time zone, n_servicios bigint, n_servicios_activos bigint)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'auth'
AS $function$
BEGIN
    IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501'; END IF;
    RETURN QUERY
    SELECT p.id, p.nombre, p.apellido_p, p.apellido_m, p.nombre_publico, p.rut, p.rut_verificado, p.comuna, p.region, p.foto_perfil, p.estado, p.verificacion_estado, p.es_ejemplo, p.perfil_completo, p.telefono, p.whatsapp, p.created_at, p.auth_user_id, au.email::text AS email_auth, (au.email_confirmed_at IS NOT NULL) AS email_confirmado, au.last_sign_in_at, au.banned_until, (SELECT COUNT(*) FROM public.servicios_publicados s WHERE s.proveedor_id = p.id) AS n_servicios, (SELECT COUNT(*) FROM public.servicios_publicados s WHERE s.proveedor_id = p.id AND s.activo = true) AS n_servicios_activos
      FROM public.proveedores p LEFT JOIN auth.users au ON au.id = p.auth_user_id ORDER BY p.created_at DESC;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_listar_proveedores() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_listar_proveedores() TO authenticated, service_role;

ALTER TABLE public.proveedores
  DROP COLUMN IF EXISTS motivo_suspension,
  DROP COLUMN IF EXISTS suspendido_at,
  DROP COLUMN IF EXISTS suspendido_por;

COMMIT;
```

**Siguiente paso**: abrir PR `fix-c-impl` (commit local `a2837e6`) cuando le toque su turno en la cola, con guard explícito de scope confidencial (motivo_suspension NO renderizado en superficies públicas — ver puntos verificados arriba). El admin actual sigue funcionando con la función nueva (devuelve 3 columnas extra que el código main ignora).
