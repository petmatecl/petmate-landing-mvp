# Incidentes 2026-12-05

## 1. Loop detenido con cola ejecutable → conclusión "PO retoma control" fue errada

**Resumen**: al cierre del día 2026-12-04 ~20:12 UTC, tras mergear los 4 PRs del día (#290, #271, #291, #277), se detuvo el loop dinámico con `ScheduleWakeup(stop: true)` bajo la premisa "PO retoma control". El bloque D de la cola seguía ejecutable sin bloqueo del PO (slider-stl rebase, prim-serv-b B4/B5b/capturas, Fix B tras flag, e2e de registro, divergencia staging-prod, eventos de embudo, Tiendas asistente + puente, re-audits, admin-sidebar-c).

**Lo que sí funcionó**: `docs/ops/cola-activa.md` quedó correctamente marcado como **ACTIVA** (no se marcó inactiva al detener el loop, lo cual era el único comportamiento correcto). El watchdog externo (`.github/workflows/watchdog-cola.yml`) corrió a las 02:14 UTC del 2026-12-05, detectó inactividad >3h con cola ACTIVA, disparó `notify-telegram-po.yml` (run 47466294988 success, workflow_dispatch) → Telegram al PO entregado.

**Lo que falló**: la conclusión del auditor al cerrar el día. "Mergeados 4 PRs → cola activa pero sin acción inmediata → PO retoma control" es una lectura errada. "Pendiente del PO" y "ejecutable sin PO" son categorías distintas; el bloque D entero cabía en la segunda, no en la primera. La detención del loop con `stop: true` cuando la cola seguía con items ejecutables fue el error operacional.

**Corrección permanente**: la cola solo se marca inactiva — y el loop solo se detiene — cuando NO queda ningún ítem ejecutable sin el PO. Mientras haya **un solo ítem** ejecutable en la cola, el loop sigue + la cola queda ACTIVA + el watchdog puede alertar si pasa >3h sin actividad empírica. "Mergeé X PRs" no vacía la cola por sí mismo; vaciar la cola requiere que todos los items restantes dependan explícitamente de una decisión/acción del PO.

**Antídoto operativo pre-stop**: antes de llamar `ScheduleWakeup(stop: true)`, revisar la cola completa pregunta por pregunta: "¿este ítem puede avanzar sin GO del PO en el próximo turno?". Si la respuesta a UNO solo es "sí", NO se detiene el loop — se continúa con el próximo wakeup. El stop queda reservado al estado donde cada ítem pendiente dice literalmente "requiere GO del PO" o equivalente.

**Evidencia empírica del watchdog funcionando**: la alerta Telegram del 2026-12-05 02:14 UTC es la prueba positivo-conocido de que el sistema vigilante opera correctamente — detectó la inactividad y despertó al PO. Si en un cierre futuro el watchdog NO alerta mientras hay items ejecutables en cola, eso sería síntoma de la regla P8 (verificación silente); si alerta, el sistema funciona y el fallo es operacional del auditor, no del vigilante.

**Rollback / seguimiento**: no requiere rollback de código. Se aplica la enmienda operativa en el turno vigente (2026-12-05) — retomar la cola en el orden especificado por el PO: slider-stl → prim-serv-b completo → bloque D entero. ScheduleWakeup se programa antes de cerrar cualquier turno.

---

## 2. Meta Pixel no envía eventos en producción (CSP bloquea)

**Resumen**: tras el deploy del sprint META-PIXEL (#277, 2026-12-04) + configurar `NEXT_PUBLIC_META_PIXEL_ID` en Vercel Production + redeploy, el PO verificó en prod con consentimiento marketing TRUE que:
- `fbevents.js` se solicita (1 request a `connect.facebook.net/en_US/fbevents.js`).
- `window.fbq` sigue siendo el **stub** (no tiene `getState`), su `queue` tiene 4 llamadas sin procesar (`consent grant`, `set autoConfig false`, `init`, `track PageView`).
- CERO peticiones a `connect.facebook.net/signals/config/<PIXEL_ID>` (donde se baja la config del pixel).
- CERO peticiones a `www.facebook.com/tr?...` (donde salen los eventos tracked).

Conclusión del PO: el bundle sirvió el script pero el navegador no lo ejecutó. Cola sin drenar.

**Causa raíz**: `Content-Security-Policy` en `next.config.js` no permitía los dominios de Meta. El `script-src` solo listaba `https://www.googletagmanager.com`; `connect.facebook.net` estaba fuera de la whitelist → el browser baja el archivo (porque `img-src`/`connect-src` del `<img>` noscript lo gatilla indirecto) pero **se niega a ejecutarlo como script**. Sin ejecución, `fbq` nunca se reemplaza por la implementación real y queda como stub con queue pendiente.

**Fix aplicado** (sprint CSP-META-PIXEL, 2026-12-05):
- `script-src` agrega `https://connect.facebook.net` — permite ejecución de `fbevents.js`.
- `img-src` agrega `https://www.facebook.com` — permite el noscript `<img src="facebook.com/tr?...&noscript=1">` fallback.
- `connect-src` agrega `https://connect.facebook.net` + `https://www.facebook.com` — permite la request a `/signals/config/<ID>` + los POST/GET a `/tr` en cada event track.

Sin wildcards, solo los hosts específicos (regla CSP del proyecto).

**Verificación post-fix**: smoke del PO en prod con DevTools Network filter `facebook`:
- `connect.facebook.net/en_US/fbevents.js` → 200.
- `connect.facebook.net/signals/config/<PIXEL_ID>?...` → 200.
- `www.facebook.com/tr?id=<PIXEL_ID>&ev=PageView&...` → 200.
- Console: `typeof window.fbq.getState === 'function'` ✓ (ya no es stub).
- Sin consent marketing: CERO requests a dominios Meta.

Guía smoke completa: `docs/smoke/pixel-adv-match-po.md`.

**Lección para el e2e de #277** (pedido PO): el spec de #277 (`e2e/specs/meta-pixel/consent-gate.spec.ts`) solo verificaba el **gate** del pixel (sin consent → no requests) pero el pixel en preview está **deshabilitado por gate build-time** (`NEXT_PUBLIC_VERCEL_ENV !== 'production'` → `META_PIXEL_ENABLED=false`), por lo que el componente nunca monta el `<Script>` fbevents. El spec pasaba verde sin verificar que el pixel **funciona de verdad** cuando SÍ está habilitado. Nunca se probó el cuerpo del pixel ejecutándose.

**Protocolo nuevo para scripts de terceros**: cualquier `<Script>` de dominio externo que se agregue requiere, además del gate funcional:
1. Chequeo CSP explícito en el mismo PR: el host del script agregado a `script-src` + host de la API (si distinta) a `connect-src` + host del fallback imagen (si lo tiene) a `img-src`. Sin wildcards.
2. Un e2e que corra con el script **habilitado** en un entorno de prueba (preview flag o env var dedicada que active el gate sin ser `production`), que intercepte la red con `page.on('request')` y confirme:
   - El script externo se **ejecuta** (chequeo post-load: `typeof window.<SDK global>` deja de ser el stub).
   - Las requests outbound esperadas al dominio externo salen (config, eventos, etc.).
3. Smoke manual del PO en prod post-deploy para el flow end-to-end real — el e2e cubre el contrato, el smoke cubre la realidad empírica.

Este patrón se agrega a CLAUDE.md § "Content Security Policy" en sprint posterior.

**Costo del error**: ~24h con pixel aparentemente configurado pero sin enviar eventos. Detectado por el PO al inspeccionar DevTools en prod en vez de confiar en "el código está desplegado + env var presente = funciona". Instancia 13ª del meta-patrón P8 (el método de verificación falló mientras la realidad era otra — el e2e verificaba gate OFF, no comportamiento ON).

---

## 3. Preferencias de cookies: modal reabre con interruptores apagados aunque esté guardado true

**Resumen**: en producción, al abrir el modal "Preferencias de cookies" desde el footer (link "Configurar cookies"), los interruptores de Analíticas y Marketing aparecían siempre apagados, aunque la preferencia guardada en `localStorage.pawnecta-cookie-consent` tuviera `analytics: true, marketing: true`. Evidencia del PO: pixel de Meta cargado + fbq definido (consent marketing efectivamente en true en la sesión) pero el modal mostraba ambos switches en off.

**Causa raíz**: `components/CookieBanner.tsx` inicializaba `draftPrefs` con `{analytics: false, marketing: false}` en dos puntos cada vez que el modal se abría:
- Línea 31 (listener `open-cookie-settings` del footer).
- Línea 137 (botón "Personalizar" del banner inicial).

No se consultaban las preferencias guardadas al abrir el modal. La UI del modal siempre reflejaba el estado inicial del draft (false, false) en vez del estado persistido en localStorage.

**Riesgo asociado** (sin el fix): un user que reabría el modal por error o para "ver sus preferencias" veía ambos switches en off. Si presionaba "Guardar preferencias" sin tocar nada (por reflejo o para cerrar), su consentimiento se retiraba sin querer. Además eso disparaba `revokeMetaConsent() + location.reload()` en `ConsentScripts.tsx` (al pasar marketing de true → false), haciendo visible el cambio con una recarga. Pérdida silente de consentimiento marketing aceptado previamente.

**Fix aplicado** (sprint cookie-prefs-reopen-fix, 2026-12-05):
- `useConsent()` ya exponía `hasAnalytics` y `hasMarketing` derivados de localStorage; ahora el `CookieBanner` los consume al abrir el modal.
- Los 2 puntos que seteaban `draftPrefs` cambian a `{analytics: hasAnalytics, marketing: hasMarketing}`.
- Dependencia `[hasAnalytics, hasMarketing]` agregada al useEffect que registra el listener `open-cookie-settings` para que capture valores actualizados tras cualquier `consent-changed` event.

**Verificación**: 3 tests e2e en `e2e/specs/cookie-banner/reopen-reflects-prefs.spec.ts`:
1. Pre-seed localStorage con `analytics:true, marketing:true` → abrir modal → interruptores reflejan ambos ON.
2. Pre-seed → abrir modal → toggle off marketing → click Cancelar → localStorage sigue `marketing:true` (no se guardó el cambio descartado).
3. Pre-seed → abrir modal → click "Guardar preferencias" sin tocar nada → localStorage sigue `analytics:true, marketing:true` (no se retira el consent).

**Lección**: al abrir un modal que edita estado global persistido, el estado inicial del draft debe leer del estado persistido, no del default del componente. Patrón mínimo: `useState(() => currentPersistedValue)` o `useEffect` que sincroniza cada vez que el modal se abre (patrón usado acá por el gate `view === 'preferences'`). Agregar al protocolo de review PRs: modales que editan preferencias/estados globales deben tener un test de "abrir refleja persistido".

---

## 4. Build warning `/tiendas` getStaticProps: `proveedores_publicos.verificacion_estado does not exist` — propuesta booleano `verificado`

**Resumen**: desde que la vista `proveedores_publicos` se reescribió para el PII fix (sprint PII 2026-12-04), la columna `verificacion_estado` ya no está expuesta. Las páginas `pages/tiendas/index.tsx` + `pages/tiendas/[comuna].tsx` + `pages/tienda/[id].tsx` siguen consultando `verificacion_estado` → `getStaticProps` falla con `42703: column proveedores_publicos.verificacion_estado does not exist`.

**Impacto**: NO afecta producción porque la superficie Tiendas está gated `TIENDAS_ENABLED=false` (404 real en prod). El error aparece solo durante `next build` como log, no bloquea el build. Pero sí bloquea el GO visual de Tiendas — la primera vez que el PO encienda el gate, las 3 páginas Tiendas van a server-crash con HTTP 500.

**Pedido del PO (2026-12-05)**: "Si el buscador de tiendas necesita mostrar la verificación, propón qué exponer (por ejemplo un booleano 'verificado') en un SQL para el PO; no agregues columnas sensibles a la vista".

**Investigación consumer-side**: los 2 call sites de `verificacion_estado` en el código Tiendas lo usan **únicamente** para derivar un booleano:
- `components/Tiendas/TiendaCard.tsx:40`: `const esVerificada = verificacion_estado === 'aprobado';`
- `components/Tiendas/TiendaFichaView.tsx:69`: `const esVerificada = verificacion_estado === 'aprobado';`

No hay otro uso del estado literal (`'sin_enviar' | 'pendiente' | 'aprobado' | 'rechazado'`). La UI solo necesita saber "mostrar badge verificado SÍ/NO".

**Propuesta al PO** (pre-GO Tiendas — SQL para que el PO ejecute):

```sql
-- Reescribir proveedores_publicos agregando columna derivada `verificado`
-- booleana (NO expone el estado del proceso). Preserva security_invoker=false.
BEGIN;
SET LOCAL role = 'postgres';

CREATE OR REPLACE VIEW public.proveedores_publicos
WITH (security_invoker = false) AS
SELECT
    -- ... todas las columnas actuales (53) sin tocar ...
    -- NUEVA columna derivada:
    (COALESCE(p.rut_verificado, false) OR p.verificacion_estado = 'aprobado') AS verificado
FROM proveedores p
WHERE ...;  -- WHERE actual preservado

COMMIT;

-- Verificación post-apply:
SELECT column_name FROM information_schema.columns
 WHERE table_schema='public' AND table_name='proveedores_publicos' AND column_name='verificado';
-- Debe retornar 1 fila.
```

**Cambio TypeScript** (3 archivos, ~6 líneas):
- `pages/tiendas/index.tsx:182` y `pages/tiendas/[comuna].tsx:245` y `pages/tienda/[id].tsx:75`: reemplazar `verificacion_estado` por `verificado` en el `.select(...)`.
- Objetos `TiendaData`: campo `verificacion_estado: 'sin_enviar' | ...` → `verificado: boolean`.
- `components/Tiendas/TiendaCard.tsx:40` y `components/Tiendas/TiendaFichaView.tsx:69`: `const esVerificada = verificacion_estado === 'aprobado';` → `const esVerificada = verificado;`.

**Decisión pendiente del PO**: aplicar hoy como PR separado "hf-tiendas-verificado" o agendar junto con el próximo sprint de GO Tiendas. Depende de cuándo quiere encender la superficie.

**Nota de seguridad**: la columna `verificacion_estado` sí es semi-interna (expone el proceso de moderación). Reemplazarla por el booleano `verificado` también endurece la privacy del perfil público — un usuario curioso no puede distinguir "pendiente de revisión" vs "rechazado" vs "sin enviar". El booleano es monotónico (verificado o no).

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
