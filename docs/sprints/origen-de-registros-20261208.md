# ORIGEN-DE-REGISTROS — Implementación (item 5a cola PO 2026-12-07)

**Sprint**: 5a URGENTE (cola activa PO 2026-12-07/08).
**PR**: #… (rama `origen-registros`).
**Objetivo**: capturar UTM + src de la URL al signup para medir qué invitación/anuncio trae a cada proveedor nuevo.

**Urgencia**: el PO va a invitar proveedores por DM con links tipo `https://www.pawnecta.com/?src=invitacion_dm_aldo` → al registrarse quedan atribuidos.

---

## 1. Diseño

**First-touch session attribution**:
- `pages/_app.tsx` useEffect llama `captureFromQuery(router.query)` al mount + cada cambio de `router.query`.
- `lib/campaignAttribution.ts` revisa si ya hay atribución en sessionStorage → si existe, no sobrescribe (first-touch).
- `pages/register.tsx handleFinalSubmit` lee `getCurrentAttribution()` y agrega 5 campos opcionales al body.
- `pages/api/auth/signup.ts` acepta los campos (Zod schema), persiste via UPDATE post-RPC (mismo patrón que bio + tienda + auto-aprobar).
- Post-signup: `clearAttribution()` limpia sessionStorage (ya quedó asociado al perfil).

**Cero PII en columnas**. Solo metadata de campaña (fuente, medio, nombre, variante, src interno).

**Validación anti-inyección**:
- Client-side (`sanitize()`): trim + max 100 chars + regex `/^[\w\-.]+$/` (solo alfanuméricos + guiones + underscores + puntos).
- Server-side (Zod): mismo regex + max 100.

---

## 2. Archivos tocados

| Archivo | Cambio |
|---|---|
| `lib/campaignAttribution.ts` | Nuevo — módulo con `captureFromQuery` + `getCurrentAttribution` + `clearAttribution` + `PARAM_NAMES` |
| `pages/_app.tsx` | useEffect que captura al mount + cada cambio de router.query |
| `pages/register.tsx` | Lee atribución en handleFinalSubmit + body fetch; clearAttribution post-success |
| `pages/api/auth/signup.ts` | Zod schema acepta 5 campos; buildAttributionUpdate helper; UPDATE post-RPC en ambas tablas |
| `e2e/specs/origen-registros/captura-utm.spec.ts` | 5 tests client-side: captura, persistencia nav interna, first-touch no-overwrite, sin params, sanitización |
| `.github/workflows/e2e-error-audit.yml` | Agrega `e2e/specs/origen-registros/` a la lista de dirs |
| `migrations/20261208_add_atribucion_campania.sql` | DDL: 5 columnas por tabla + 4 índices parciales + COMMENTs. Aplicado staging via MCP. |

---

## 3. SQL — ya aplicado a staging, bloque idéntico para prod

**Staging**: aplicado 2026-12-08 via MCP `apply_migration` (name `add_atribucion_campania_20261208`). Guard actualizado via `CREATE OR REPLACE FUNCTION` con misma signature (P6.2: GRANTs preservados).

**Verificación post-apply staging**: 10 filas (5 columnas × 2 tablas) con `is_nullable=YES`, `data_type=text`. ✅

**P6.3 smokes staging empíricos** — evidencia comportamental para las 4 sub-preguntas del PO:

**Smoke 1a (UPDATE fallido no aborta INSERT)**:
- STEP 1: INSERT proveedor `e0b3b373-...` con nombre `SmokeUTM` → OK.
- STEP 2: `UPDATE proveedores SET utm_source=(1/0)::text WHERE id=<prov>` dentro de un DO con `EXCEPTION WHEN OTHERS THEN NULL` (simula `try { UPDATE } catch { console.warn }` del handler).
- STEP 3: `SELECT id FROM proveedores WHERE id=<prov>` → 1 fila con `utm_source=null`. **El INSERT persistió pese al error del UPDATE** ✅.
- Cleanup: 0 filas restantes.

**Smoke 1c parte 1 (columnas NO expuestas públicamente)** — verificado contra prod via MCP ro:
- `pg_get_viewdef('proveedores_publicos')`: SELECT explícito de columnas, NO incluye utm_*/src_interno ✅.
- Grep de vistas públicas con referencia a utm_source/utm_medium/utm_campaign/utm_content/src_interno → `[]` (0 filas) ✅.
- Grep de funciones/RPCs públicas con referencia a las mismas columnas → `[]` (0 filas) ✅.

**Smoke 1c parte 2 (bug confirmado + fix validado) — crítico**:
- Setup: INSERT proveedor `6f445aef-...` con `utm_source='invitacion_original'`, `utm_campaign='campania_real'`.
- **Pre-fix** (guard original SIN las 5 columnas nuevas): `SET LOCAL role='authenticated'` + jwt.claims con `sub=<auth_user_id del proveedor>` → `UPDATE utm_source='manipulado_por_proveedor', utm_campaign='campania_fake'` pasó. **Bug: owner pudo falsificar atribución**.
- Aplicar fix del guard (agregando 5 columnas al CREATE OR REPLACE).
- **Post-fix**: mismo intento como owner authenticated → bloqueado con SQLSTATE 42501 (`proveedores.utm_source is immutable (set at signup by service role)`) ✅.
- Service_role sí puede escribir (post-fix): `SET LOCAL role='service_role'; UPDATE utm_source='from_signup_service_role'` → OK ✅ (signup sigue funcionando).
- Cleanup: 0 filas restantes.

**Conclusión empírica 1c**: el guard actualizado bloquea la re-escritura por proveedor manteniendo la escritura por service_role (signup) y admin (correcciones).

**Bloque para PROD** (PO copia al SQL Editor):

**Bloque definitivo**: ver `migrations/20261208_add_atribucion_campania.sql` (archivo versionado en el repo, incluye DDL + guard update + verificación). Copiar completo al SQL Editor de Supabase prod. Esperado: `COMMIT` + 10 filas en el SELECT final.

---

## 4. Política de privacidad (update texto, aplicar junto con DDL prod)

Agregar a `pages/privacidad.tsx` sección "Cookies y tecnologías similares":

> **Atribución de campañas**: cuando llegas a Pawnecta desde un anuncio con parámetros en la URL (por ejemplo `?utm_source=meta&utm_campaign=lanzamiento`), guardamos estos valores en el almacenamiento temporal de tu navegador (`sessionStorage`) solo durante la sesión. Al crear tu cuenta, estos valores se guardan en tu perfil para que podamos medir qué anuncios traen usuarios. **No son datos personales**: son metadata de la campaña (fuente, medio, nombre de campaña). No usamos cookies persistentes para esto y los valores se borran al cerrar la pestaña si no te registraste. Si te registras, quedan asociados a tu cuenta.

**Decisión PO pendiente**: incluir la copy anterior en este mismo PR o en PR separado antes de activar campañas.

---

## 5. Uso operativo (post-merge + SQL prod)

El PO genera links de invitación tipo:

- `https://www.pawnecta.com/?src=invitacion_dm_aldo`
- `https://www.pawnecta.com/?utm_source=meta&utm_campaign=lanzamiento_dic26&utm_content=ad_v1`
- `https://www.pawnecta.com/publica?src=landing_oferta_proveedor` (cuando aterrice item 5b LANDING-PROVEEDORES)

Los parámetros NO deben contener PII (nombre_del_proveedor, email). Solo metadata de campaña. Si el PO pone `utm_content=usuario_12345` es error de uso — no enforce en código, documento la convención.

**Query SQL para medir** (ejecutable post-primera campaña):

```sql
-- Top 10 fuentes por volumen de registros proveedores últimos 30 días.
SELECT utm_source, utm_campaign, src_interno, COUNT(*) AS total
FROM public.proveedores
WHERE created_at > now() - interval '30 days'
    AND (utm_source IS NOT NULL OR src_interno IS NOT NULL)
GROUP BY utm_source, utm_campaign, src_interno
ORDER BY total DESC
LIMIT 10;
```

---

## 6. Panel admin (futuro, no en este PR)

`pages/admin/embudo.tsx` (PR #300 ya mergeado) tiene placeholder `origen_de_registros.disponible=false` → extender post-merge de este sprint para exponer breakdown por `utm_campaign` y `src_interno`.

Alcance separado: 0.5 día código.

---

## 7. Test plan

- [x] `npm run build` OK.
- [x] `npx tsc --noEmit` OK.
- [x] Staging DDL aplicado + verificación 10 filas.
- [x] P6.3 smoke staging UPDATE+ROLLBACK OK.
- [x] 5 tests e2e en `e2e/specs/origen-registros/captura-utm.spec.ts`.
- [x] `.github/workflows/e2e-error-audit.yml` incluye dir nuevo.
- [ ] PO ejecuta bloque §3 en prod + verificación final retorna 10 filas.
- [ ] PO decide incluir política de privacidad copy (§4) en este PR o separar.

---

## 8. Resto del sprint ORIGEN-DE-REGISTROS (post-merge)

- Items referenciados en [docs/sprints/origen-registros-plan-20261207.md](origen-registros-plan-20261207.md) § 6 — panel admin con breakdown por utm_campaign.

Sin GO del PO no se escribe código adicional.
