# REVOKE `registrar_proveedor` · pendiente del PO · 2026-12-09

**Rol**: Pendiente del PO. El auditor NO ejecuta. El PO aplica prod tras GO mental + smoke staging del auditor (con GO del PO en el turno vigente).

**Pedido PO (verbatim 2026-12-09)**: "REVOKE de registrar_proveedor: SQL aparte, con P6.3, a 'Pendiente del PO'."

**Alcance**: cerrar el GRANT EXECUTE residual sobre `public.registrar_proveedor(...)` para `PUBLIC`, `anon`, y `authenticated`. `service_role` se mantiene (único caller legítimo: `supabaseAdmin.rpc(...)` desde API routes server-side).

---

## 1. Estado actual (snapshot vía MCP 2026-12-09)

**Signature** — idéntica en prod y staging:
```
registrar_proveedor(
    p_auth_user_id uuid,
    p_nombre text,
    p_apellido_p text,
    p_apellido_m text,
    p_rut text,
    p_comuna text,
    p_tipo_entidad text,
    p_razon_social text,
    p_rut_empresa text,
    p_nombre_fantasia text,
    p_giro text
)
```

**ACL diferente** entre prod y staging (observación relevante para P6.3b):

| Entorno | ACL `pg_proc.proacl` |
|---|---|
| **Prod** | `{=X/postgres, postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres}` |
| Staging | `{postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres}` |

**Diferencia**: prod tiene `=X/postgres` (GRANT EXECUTE TO PUBLIC) **además** de los grants por rol. Staging no. El REVOKE prod debe cubrir **PUBLIC + anon + authenticated**; el REVOKE staging solo cubre **anon + authenticated**.

**Impacto operativo**: en prod, cualquier rol — autenticado o no, anónimo o firmado — puede llamar `supabase.rpc('registrar_proveedor', {...})` sin pasar por la lógica server-side (`/api/auth/signup.ts`). Vector real: atacante crea fila en `proveedores` sin `auth.users` matching + sin rate limit + sin Zod + sin email bienvenida.

---

## 2. Callers legítimos (grep del codebase 2026-12-09)

Grep: `rpc.*registrar_proveedor` + `registrar_proveedor` en `pages/api/**` y `scripts/**`.

Los 3 callers productivos usan `createClient(..., SUPABASE_SERVICE_ROLE_KEY)`:
1. `pages/api/auth/signup.ts:~168` — signup real desde el wizard.
2. `pages/api/auth/complete-registration.ts:~122` — flujo invitación.
3. `e2e/specs/prim-serv-b/*.spec.ts` — fixtures test.

**Ninguno** usa anon o authenticated. REVOKE es safe funcionalmente.

---

## 3. SQL staging (smoke antes de prod — requiere GO del PO en el turno)

```sql
-- staging-rw, idempotente.
REVOKE EXECUTE ON FUNCTION public.registrar_proveedor(
    uuid, text, text, text, text, text, text, text, text, text, text
) FROM anon, authenticated;

-- Verificación inmediata post-REVOKE:
SELECT p.proname, p.proacl::text
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
 WHERE n.nspname='public' AND p.proname='registrar_proveedor';
-- Esperado: `{postgres=X/postgres, service_role=X/postgres}`
```

**Smoke post-REVOKE (regla P6.3 — comportamiento, no conteo)**:
1. Login client staging con cuenta anon → `supabase.rpc('registrar_proveedor', {...})` debe devolver `42501 permission denied for function registrar_proveedor`. Confirma que anon no puede llamar.
2. Signup real desde `/register?rol=proveedor` staging → debe completar end-to-end sin error. Confirma que el canal legítimo server-side con service_role sigue funcionando.

---

## 4. SQL prod (el PO aplica)

```sql
-- prod SQL Editor, idempotente.
-- Prod tiene PUBLIC extra (no está en staging) — incluir en el REVOKE.
REVOKE EXECUTE ON FUNCTION public.registrar_proveedor(
    uuid, text, text, text, text, text, text, text, text, text, text
) FROM PUBLIC, anon, authenticated;

-- Verificación inmediata post-REVOKE:
SELECT p.proname, p.proacl::text
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
 WHERE n.nspname='public' AND p.proname='registrar_proveedor';
-- Esperado: `{postgres=X/postgres, service_role=X/postgres}`
-- (desaparece el `=X/postgres` inicial, desaparecen anon y authenticated)
```

**Smoke post-REVOKE prod** (el PO ejecuta uno de los dos):
- **Opción A** (segura, cero footprint): el PO abre devtools en www.pawnecta.com (sesión anon, logout previo) + ejecuta en consola:
  ```javascript
  await supabase.rpc('registrar_proveedor', {
      p_auth_user_id: '00000000-0000-0000-0000-000000000000',
      p_nombre: 'smoke', p_apellido_p: 'smoke', p_apellido_m: null,
      p_rut: null, p_comuna: 'Providencia', p_tipo_entidad: 'persona_natural',
      p_razon_social: null, p_rut_empresa: null, p_nombre_fantasia: null, p_giro: null
  })
  ```
  Esperado: `{ data: null, error: { code: '42501', message: 'permission denied for function registrar_proveedor' } }`.
- **Opción B** (confirmación end-to-end): registro real de un proveedor de prueba vía `/register?rol=proveedor` prod. Si completa, service_role sigue funcionando. Después el PO borra la cuenta de prueba.

---

## 5. Rollback

```sql
-- Si por cualquier razón hay que revertir (prod):
GRANT EXECUTE ON FUNCTION public.registrar_proveedor(
    uuid, text, text, text, text, text, text, text, text, text, text
) TO anon, authenticated;
-- Nota: NO re-grant PUBLIC. El grant original a PUBLIC era residuo
-- histórico; staging nunca lo tuvo, el rollback no debería restaurarlo.
```

---

## 6. Trazabilidad — migration versionada

Tras el apply prod del PO + smoke OK, el auditor crea `migrations/20261209_revoke_registrar_proveedor.sql` con el bloque REVOKE y actualiza el BACKLOG:
- `[abierto · HALLAZGO AUDITORÍA 2e]` → `[cerrado 2026-12-09 <sha> · prod verified]`.

---

**Co-auditado con**: `supabase-prod-ro` (lectura) + `supabase-staging-rw` (lectura, zero escritura hasta el smoke pre-prod con GO explícito).
