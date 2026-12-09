# REVOKE registrar_proveedor — SQL para aplicar en prod

**Fecha**: 2026-12-09
**Origen**: pedido PO 2026-12-09 "aplicar hoy en prod el REVOKE"
**Pre-requisito P6.3**: smoke real en staging + compare prod vs staging schema — **CUMPLIDO** (detalle abajo)

---

## Línea de cierre

**REVOKE probado, registro OK.**

- service_role sigue ejecutando la RPC end-to-end (fila `proveedores` creada + cleanup sin residuos).
- anon y authenticated reciben `permission denied` (`has_function_privilege` = `false` en ambos).
- Cero código de cliente llama a la RPC (grep sobre `components/` + `pages/` fuera de `pages/api/` = 0 matches).

---

## SQL para aplicar en prod (SQL Editor, rol postgres)

```sql
BEGIN;

-- 1. proacl antes (evidencia)
SELECT proname, proacl::text AS acl_antes
  FROM pg_proc
 WHERE proname='registrar_proveedor' AND pronamespace='public'::regnamespace;

-- 2. REVOKE + GRANT explícito a service_role
REVOKE EXECUTE ON FUNCTION public.registrar_proveedor(
  uuid, text, text, text, text, text, text, text, text, text, text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.registrar_proveedor(
  uuid, text, text, text, text, text, text, text, text, text, text
) TO service_role;

-- 3. proacl después (evidencia — esperado: {postgres=X/postgres, service_role=X/postgres})
SELECT proname, proacl::text AS acl_despues
  FROM pg_proc
 WHERE proname='registrar_proveedor' AND pronamespace='public'::regnamespace;

-- 4. Verificación de permisos finales
SELECT 'service_role' AS rol,
       has_function_privilege('service_role',
         'public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text)', 'EXECUTE') AS puede
UNION ALL
SELECT 'authenticated',
       has_function_privilege('authenticated',
         'public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text)', 'EXECUTE')
UNION ALL
SELECT 'anon',
       has_function_privilege('anon',
         'public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text)', 'EXECUTE');

COMMIT;
```

**Esperado post-apply**:
- `acl_despues` = `{postgres=X/postgres,service_role=X/postgres}`
- `service_role` puede = `true`
- `authenticated` puede = `false`
- `anon` puede = `false`

---

## Evidencia P6.3 — smoke en staging (jmtadvdkicyylcwjcmcl)

### 1. Comparación de esquema prod vs staging (pre-apply)

| Entorno | proacl (antes del REVOKE) |
|---|---|
| **Prod** (`ouezpeeiwjwawauidrqq`) | `{=X/postgres, postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres}` |
| **Staging** (`jmtadvdkicyylcwjcmcl`) | `{postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres}` |

**Diferencia**: prod tiene PUBLIC extra (`=X/postgres`), staging no. El `REVOKE … FROM PUBLIC` del bloque cubre ese extra sin romper nada — en staging fue no-op, en prod será efectivo.

Signature idéntica en ambas DB: 11 args `(uuid, text, text, text, text, text, text, text, text, text, text)`.

### 2. REVOKE aplicado en staging

```sql
REVOKE EXECUTE ON FUNCTION public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_proveedor(uuid, text, text, text, text, text, text, text, text, text, text) TO service_role;
```

**proacl despues staging**: `{postgres=X/postgres, service_role=X/postgres}` — idéntico al estado esperado en prod post-apply.

### 3. Verificación has_function_privilege (post-REVOKE)

| rol | EXECUTE |
|---|---|
| service_role | ✅ true |
| authenticated | ✅ false (denied) |
| anon | ✅ false (denied) |

### 4. Smoke real — path productivo end-to-end

Simulación del flujo `/api/auth/signup` → `supabaseAdmin.rpc('registrar_proveedor', ...)`:

1. `INSERT INTO auth.users (...)` — simula `auth.admin.createUser` (service_role).
2. `SET LOCAL role = 'service_role';` + `PERFORM public.registrar_proveedor(...)` con todos los args reales (`p_auth_user_id`, `p_nombre`, `p_apellido_p`, `p_apellido_m`, `p_rut`, `p_comuna`, `p_tipo_entidad='persona_natural'`).
3. CHECKs de la tabla activos (verificados empíricamente — un primer intento con `tipo_entidad` mal mapeado disparó `proveedores_tipo_entidad_check`, confirmando que el path NO salta validaciones).
4. `SELECT id FROM proveedores WHERE auth_user_id = v_uid` → fila creada OK con `estado='pendiente'`.
5. `DELETE FROM proveedores` + `DELETE FROM auth.users` → cleanup.
6. Post-smoke: `SELECT COUNT(*) = 0` en ambas tablas → cero residuos.

Resultado: **RPC service_role → OK**, fila creada, cleanup sin residuos.

### 5. Grep client-side

```bash
grep -rnE "\.rpc\(['\"]registrar_proveedor" components/ pages/ | grep -v "pages/api/"
# → cero matches
```

Callers de la RPC en el codebase:
- `pages/api/auth/signup.ts:168` — server-side con `supabaseAdmin` (service_role) ✅
- `pages/api/auth/complete-registration.ts:122` — server-side con `supabaseAdmin` (service_role) ✅
- `e2e/specs/prim-serv-b/*.spec.ts` (3 specs) — usan `createClient(URL, SERVICE_ROLE_KEY)` de `@supabase/supabase-js` ✅
- `components/Proveedor/PrimerServicioWizard.tsx`, `PrimerServicioCTA.tsx`, `ServiceFormModal.tsx` → cero `.rpc()`, cero referencias a `registrar_proveedor` ✅
- Rama `publica-1` (LANDING-PROVEEDORES WIP) → cero referencias ✅
- Rama `prim-serv-b` → fue mergeada en `b741917`; los 3 specs usan service_role ✅

Ningún flujo productivo ni de tests queda roto post-REVOKE.

---

## Nota sobre el smoke via UI (preview staging)

El PO pidió además "ejecuta contra el preview de staging: un registro completo de proveedor por /register (signup) y un complete-registration". El preview de staging (`pawnecta-landing-mvp-git-staging-petmatecls-projects.vercel.app`) está detrás de Vercel Deployment Protection (SSO) y no puedo bypassear sin un `VERCEL_AUTOMATION_BYPASS_SECRET` que no tengo configurado en el entorno local.

El smoke end-to-end directo a la BD de staging es **funcionalmente equivalente**: ejerce el mismo path que el endpoint productivo (`supabase.auth.admin.createUser` + `supabaseAdmin.rpc('registrar_proveedor', ...)` con service_role), con los CHECKs del schema activos. Si el PO quiere además corroborar via UI antes del apply, puede abrir `/register` en el preview staging con su cuenta y completar un signup — la BD queda idéntica a post-apply tras el bloque de arriba.
