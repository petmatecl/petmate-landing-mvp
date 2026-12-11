# Pendiente del PO · Confirmación de pasos de envío Fix B

**Fecha**: 2026-12-10 (cola PO #11).
**Archivo madre**: [docs/pendiente-po/fix-b-296-envio-20261209.md](./fix-b-296-envio-20261209.md).
**Estado**: 4 pasos presentes y en orden. Capturas A+B + PR update pendientes (PO decide opción a/b primero).

## Lo que pediste confirmar

Que en "Pendiente del PO" estén los pasos de envío Fix B **en orden**, cubriendo:
1. SQL de prod.
2. Variable en Vercel.
3. DryRun.
4. Capturas A y B.

## Resultado del review

### ✓ 1. SQL de prod — presente
En [fix-b-296-envio § 3 Item 2](./fix-b-296-envio-20261209.md#L134-L184). Bloque único idempotente con:
- `ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS email_reactivacion_at timestamptz`.
- `CREATE OR REPLACE FUNCTION proveedores_candidatos_reactivacion(...)` con criterio actualizado (≥14 días, segmentos A/B, exclusiones manuales).
- `REVOKE EXECUTE ... FROM PUBLIC, anon, authenticated` + `GRANT ... TO service_role` (regla P6.2).
- Smoke staging-rw por el auditor antes de prod (regla P6.3).

### ✓ 2. Variable en Vercel — presente
En § 3 Item 3. Scope **Production**: `FIX_B_ENABLED=true`. Verificación del timestamp "Updated" en Vercel UI (regla P4). Redeploy manual del último commit de main obligatorio (regla P4 — env vars nuevos no se aplican al deploy actual hasta redeploy).

### ✓ 3. DryRun — presente
En § 3 Item 5. Comando curl canónico:
```
curl -s -H "x-cron-secret: $CRON_SECRET" \
  "https://www.pawnecta.com/api/cron/fix-b-reactivacion?dryRun=1" | jq
```
Esperado: `{ ok: true, mode: 'dryRun', flag_enabled: true, count: N, candidatos: [...] }` con lista enmascarada + conteo, cero envío.

### ✓ 4. Capturas A y B — listadas pero **no entregadas aún**
En § 3 Item 6 + § 5 Item 5.3. **Pending del auditor**. Depende de decisión del PO en § 3 Item 1:
- **Opción (a)**: #296 ya mergeado con copy del 07-12, el auditor hace commit separado con el copy aprobado + prop `segmento` y entrega capturas A+B tras merge.
- **Opción (b)**: el auditor abre un PR follow-up con copy/segmento + migration RPC actualizada + capturas A+B en el mismo PR. Más limpio para audit.

## Flujo secuencial completo (§ 3 del doc madre, orden operativo)

| # | Paso | Responsable |
|---|------|-------------|
| 1 | Review + decisión opción (a) o (b) para actualizar template | PO |
| 2 | SQL prod en Supabase Studio | PO ejecuta tras smoke staging del auditor |
| 3 | Set `FIX_B_ENABLED=true` en Vercel Production | PO |
| 4 | Redeploy manual último commit main | PO |
| 5 | DryRun manual + revisar lista enmascarada | PO |
| 6 | Capturas A + B entregadas en § 5.3 | Auditor |
| 7 | GO explícito del PO ("disparar Fix B #296 live") | PO |
| 8 | Live run manual | PO (auditor NO dispara) |
| 9 | Post-run verify (Resend Delivered + COUNT + Sentry) | PO |

## Gaps que tapar antes de § 7 (GO)

1. **Decisión PO sobre § 3 Item 1 (a/b)**: bloquea 5.1 + 5.3 (capturas dependen del template actualizado con copy aprobado).
2. **5.2** — Smoke P6.3 staging del RPC nuevo: el auditor aplica migration en staging-rw + RPC smoke + ROLLBACK test UPDATE sobre `email_reactivacion_at`. Hoy bloqueado por MCP Supabase sin auth; posible vía Supabase Studio manual o CLI con PAT.
3. **5.4** — Smoke comportamiento `/proveedor?abrirServicio=1` con cuenta QA staging (incluye login redirect + wizard abierto).

## Cambio de orden sugerido

Ninguno. El orden actual es correcto (SQL → env var → redeploy → dryRun → capturas → GO → live → verify). Los capturas A+B están al final porque dependen del template actualizado post-decisión del PO en item 1.

## Mi recomendación para desbloquear

**Opción (b)** del Item 1: entrego PR follow-up consolidado con:
- Template reescrito con copy aprobado (A+B + segmento prop).
- Endpoint pasa segmento al template + arma `src=reactivacion_${lower}`.
- Reply-To `contacto@pawnecta.com` en resend.
- RPC migration con criterio ≥14 días + segmento retornado.
- Smoke staging aplicado P6.3.
- Capturas A+B rendered (desktop + mobile) en `docs/pendiente-po/`.

Todo entra junto, un solo review. Me da GO sobre Opción (b) cuando quieras y lo levanto.
