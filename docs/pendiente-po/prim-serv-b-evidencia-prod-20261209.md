# #288 prim-serv-b — evidencia de que el asistente + "Mejora tu ficha" funcionan en prod

**Fecha**: 2026-12-09.
**Merge #288**: `b741917` (2026-12-09 18:14 CLT = 21:14 UTC). En `main` HEAD y en el bundle prod activo.

---

## 1. Lo que puedo verificar sin crear cuentas en prod

### 1.1 El código está desplegado en prod

- `main` HEAD actual: `dcaf2e9` (merge PR #316, 2026-12-09 noche).
- Historial: `dcaf2e9 → 1e07853 (#315) → f57b2a7 → ... → b741917 (#288) → ...`. b741917 está en el lineage de main.
- Vercel autodeploya cada push a main. Deploy del commit actual `dcaf2e9` está `Ready` (verificado con Vercel plugin lectura — ver PR #316 Vercel check pass).
- `/proveedor` responde HTTP 200 anónimo (redirect a login en runtime JS después del hydration). Smoke `curl` cero errores 5xx.

### 1.2 Pool de signups pequeño — no da evidencia comportamental útil

Lectura prod-ro (2026-12-09 noche):
- 1 proveedor nuevo en diciembre 2026 (el del 2026-12-08 23:18 CLT que el PO reportó).
- 0 servicios creados tras el merge #288 (~6 horas de ventana, horario madrugada Chile, pool muy chico).
- 18 proveedores aprobados sin servicio activo (el pool legacy Fix B).

Esperable que el wizard no se haya ejercitado por un user real todavía — ventana muy corta + pool chico. "Cero uso" NO es evidencia de falla (sin método positivo conocido no se puede concluir, corolario P8).

### 1.3 Lo que NO puedo hacer (regla CLAUDE.md)

Prohibido navegar prod con cuentas reales (Playwright MCP + Chrome plugin). No puedo entregar screenshots del wizard funcionando en prod.

---

## 2. Qué entrego en el próximo turno autonomous (contra staging con cuenta QA)

Smoke contra preview staging (bundle idéntico al prod activo — `main` HEAD `dcaf2e9` deploya a los dos entornos con el mismo artifact JS; difieren solo en env vars como `NEXT_PUBLIC_SUPABASE_URL`):

1. Playwright MCP + cuenta QA `petmatecl+qa-primserv@gmail.com` (user_id `377d2531…` en staging, sin servicio activo).
2. Navegar incógnito a `/proveedor?abrirServicio=1&src=reactivacion_b` → verifica redirect `/login?redirectTo=...`.
3. Login con QA pass (ya rotada 2026-12-09, guardada en scratchpad local — no en este archivo por regla PO).
4. Tras login, vuelve automático a `/proveedor?abrirServicio=1` → verifica `PrimerServicioWizard` abre visible.
5. Screenshot del wizard abierto (paso 1: categoría).
6. Navegar a `/proveedor` desde una cuenta QA que ya tiene servicio activo (si existe en staging; sino preparar una) → verifica bloque "Mejora tu ficha N%" visible.
7. Screenshot del bloque "Mejora tu ficha".

Entrego screenshots + comportamiento confirmado en próximo tick autonomous (dependencia: CI #317 fuera de crítico).

---

## 3. Qué necesita probar el PO en prod — pasos acotados

Sin crear cuenta nueva (usa la del PO que es admin + tiene perfil proveedor):

### 3.1 Smoke anónimo (zero PII, zero riesgo)

1. Abrir Chrome incógnito → navegar a `https://www.pawnecta.com/proveedor?abrirServicio=1&src=smoke_po`.
2. **Esperado**: redirect automático a `/login?redirectTo=%2Fproveedor%3FabrirServicio%3D1%26src%3Dsmoke_po`.
3. Cerrar la pestaña. Zero acción adicional.

Si el redirect pasa limpio → el route guard funciona; sino hay bug que investigar.

### 3.2 Smoke logueado con tu cuenta admin

1. Login con `acanocts@gmail.com` en https://www.pawnecta.com/login.
2. Tras login, reemplazar manualmente URL a `https://www.pawnecta.com/proveedor?abrirServicio=1`.
3. **Esperado**: ves abrir el `PrimerServicioWizard` (modal con "Publicar mi primer servicio" + paso de categoría).
4. Si ves el wizard → click "Cerrar" o ESC sin publicar nada. **NO publicar** un servicio de smoke en prod.
5. Verificar en la misma página: el bloque "Mejora tu ficha N%" aparece arriba del listado de servicios.

Si ambas verificaciones pasan → el asistente funciona en prod + "Mejora tu ficha" renderiza.

### 3.3 Qué hacer si algo falla

- Captura del console DevTools (errores JS).
- Captura del Network tab (requests fallidos 4xx/5xx a `/api/...`).
- Compartir en el próximo turno para diagnóstico.

---

## 4. Conclusión parcial (antes del smoke staging pendiente)

Lo que sé:
- El SHA del bundle prod activo incluye el merge #288.
- No hubo errores de deploy (Vercel verde).
- `/proveedor` responde sin 5xx anónimo.

Lo que NO sé todavía:
- Si el wizard renderiza funcional end-to-end en el navegador.
- Si "Mejora tu ficha" calcula el score bien.

El smoke staging (§2) cierra las dos preguntas. El smoke PO (§3) las cierra en prod sin crear cuentas.
