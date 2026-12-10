# RPC `proveedor_stats` — pasos para aplicar en staging y prod

**Fecha**: 2026-12-10.
**Rama**: `rpc-stats-fix` (PR abierto con CI verde).
**Prioridad**: ALTA — dashboard "Estadísticas" del proveedor rota en prod hoy (todos ven 0 vistas y 0 clics WhatsApp por falta de SELECT policy en `eventos_tracking`).

---

## Resumen

- **Bug**: `public.eventos_tracking` tiene RLS ENABLED pero cero policy de SELECT. El hook `lib/useProveedorStats.ts` lee la tabla vía cliente autenticado → RLS deniega → dashboard muestra 0 a todos los proveedores reales.
- **Fix**: RPC `public.proveedor_stats(p_proveedor_id uuid)` SECURITY DEFINER con `search_path = ''` + schema-qualified + validación ownership (`auth.uid()` = `proveedores.auth_user_id` OR `is_admin()`). Devuelve solo agregados — cero exposición de filas. Hook refactoreado a una sola llamada RPC.
- **Scope**: migration + hook + test paridad + ownership. CI verde en el PR.

---

## 1. Aplicar en STAGING (Studio → SQL Editor)

**Bloque único** (idempotente via `CREATE OR REPLACE`):

Copiar y pegar el contenido completo de [`migrations/20261210_rpc_proveedor_stats.sql`](../../migrations/20261210_rpc_proveedor_stats.sql) y correr.

Resultado esperado: `CREATE FUNCTION`, `REVOKE`, `GRANT` — tres statements OK.

## 2. Verificar en STAGING (lectura, un bloque por verificación)

### 2.1 — Existe la función con la firma esperada

```sql
SELECT n.nspname AS schema,
       p.proname AS name,
       pg_get_function_arguments(p.oid) AS args,
       pg_get_function_result(p.oid) AS result,
       p.prosecdef AS security_definer,
       p.proconfig AS config
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
 WHERE p.proname = 'proveedor_stats'
   AND n.nspname = 'public';
```
Esperado: `security_definer=true`, `config` contiene `search_path=`, args = `p_proveedor_id uuid`.

### 2.2 — Permisos correctos

```sql
SELECT grantee, privilege_type
  FROM information_schema.routine_privileges
 WHERE specific_schema = 'public'
   AND routine_name = 'proveedor_stats';
```
Esperado: `authenticated=EXECUTE` presente. NO debe aparecer `anon` ni `PUBLIC`.

## 3. Correr test de paridad local (con migration aplicada en staging)

Pre-requisito: `.env.staging` cargado y seed previo (`seed-staging-landing-captures.ts`) ejecutado.

```bash
npx ts-node -r dotenv/config scripts/rpc-proveedor-stats-paridad.ts \
  dotenv_config_path=.env.staging
```

4 tests:
- T1: RPC devuelve una fila con 7 campos.
- T2: paridad vs manual para conversaciones/contactos/rating/eval.
- T3: ownership — proveedor X pidiendo stats de proveedor Y → `forbidden_not_owner`.
- T4: anon → `unauthenticated`.

Exit code 0 si todo verde.

## 4. Capturar dashboard staging mostrando números > 0

Post-apply + seed + login staging as `acanocts@gmail.com`:
- `/proveedor?tab=estadisticas` → debe mostrar `Vistas de Perfil (7 días) = 187` (seed), `Clics en WhatsApp (30 días) = 34`, `Contactos recibidos = 963`, `Nuevos mensajes = ~1`, `Rating promedio = 5.0 (1 reseña)`.
- Esta captura destraba `seccion4_stats` de la landing (Phase 2 de landing-captures).

## 5. Aplicar en PROD (espera GO explícito del PO)

Mismo bloque SQL que staging ([`migrations/20261210_rpc_proveedor_stats.sql`](../../migrations/20261210_rpc_proveedor_stats.sql)) en Studio prod → SQL Editor.

**Pre-condiciones antes de aplicar en prod**:
- PR mergeado a main.
- Confirmación auditor: paridad test verde en staging.
- Dashboard staging muestra números esperados (captura adjunta al PR).

**Rollback** (si algo malo):

```sql
DROP FUNCTION IF EXISTS public.proveedor_stats(uuid);
```

El rollback deja el dashboard con 0s (estado previo al fix). Zero data loss porque la función no modifica datos.

## 6. Verificación post-prod-apply (un bloque, opcional)

```sql
-- Debe retornar una fila sin error (como admin o con contexto PO):
SELECT * FROM public.proveedor_stats('<proveedor_id_real>');
```

## Checklist operativo PO

- [ ] Correr migration en Studio staging.
- [ ] Correr block 2.1 + 2.2 (verificación firma + permisos).
- [ ] Avisar al auditor que staging está listo.
- [ ] Auditor corre test paridad → GO al PR si verde.
- [ ] Auditor captura stats dashboard staging con seed → adjunta al PR.
- [ ] PR mergeado a main.
- [ ] GO para aplicar en prod.
- [ ] Correr migration en Studio prod.
- [ ] Verificar post-prod con proveedor_stats de un proveedor real.
- [ ] Monitor dashboard prod en /proveedor cualquier cuenta real → ya no debe mostrar 0.
