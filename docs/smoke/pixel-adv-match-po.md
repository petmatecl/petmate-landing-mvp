# Guía de smoke — Meta Pixel + Advanced Matching Manual (post-merge)

**Para**: el PO (Aldo), post-deploy del PR #292 (pixel-adv-match + CSP fix + cookie-prefs-reopen fix).

**Objetivo**: validar que (a) el Pixel de Meta efectivamente carga y envía eventos en producción, (b) el advanced matching manual pasa el hash SHA-256 del correo en `CompleteRegistration` sin exponer el email en claro, y (c) sin consentimiento marketing, cero requests a dominios Meta.

**Precondición**: esperar a mi aviso Telegram "Coincidencias avanzadas activas…" tras el merge y el deploy prod. Cero smoke manual mientras CI corra (regla operativa 2026-11-10 del CLAUDE.md).

## A. Pixel habilitado — con consentimiento marketing

1. Abrir Chrome (o navegador preferido) en **modo incógnito** (asegura localStorage limpio).
2. Abrir DevTools → pestaña **Network** → filtro `facebook`.
3. Navegar a `https://www.pawnecta.com/` (prod real).
4. En el banner de cookies, click **Aceptar**.
5. **Inspección esperada en Network**:
   - `https://connect.facebook.net/en_US/fbevents.js` → status **200**, type `script`.
   - `https://connect.facebook.net/signals/config/<PIXEL_ID>?...` → status **200**, type `xhr`. Si NO aparece, CSP sigue bloqueando (abre console y busca `Refused to load the script` o `Refused to connect`).
   - `https://www.facebook.com/tr/?id=<PIXEL_ID>&ev=PageView&...` → status **200**, type `image`. Es la petición del evento PageView del primer page load.
6. En Console, pegar: `typeof window.fbq.getState` — debe devolver `'function'` (ya no es stub). Si devuelve `'undefined'`, el script no se ejecutó.

## B. Advanced matching manual — evento CompleteRegistration

1. En la misma sesión (con marketing aceptado), ir a `/register` y hacer un signup real con un correo de prueba del PO (ej. `petmatecl+pixel-smoke-<timestamp>@gmail.com`).
2. Completar los pasos del wizard hasta el success screen.
3. En DevTools → Network, filtrar `facebook.com/tr` tras el signup.
4. Debe aparecer un POST (o GET con pixel query) a `https://www.facebook.com/tr?id=<PIXEL_ID>&ev=CompleteRegistration&...`. Click en el request.
5. **Inspección esperada en los query params / payload**:
   - Parámetro `ev=CompleteRegistration` ✓
   - Parámetro `cd[content_category]=tutor` (o `proveedor` según el rol del signup) ✓
   - Parámetro `ud[em]=<64-char hex>` — hash SHA-256 del correo normalizado ✓
   - **NO debe aparecer** el correo en claro en ningún parámetro (ni en `ud[em]`, ni en `ev`, ni en `cd`). Si ves `@gmail.com` o parte del correo literal, hay fuga.
   - **NO debe aparecer** teléfono, nombre, ciudad, país. Solo `em` + `content_category`.
6. Compara el valor de `ud[em]` con el hash local del correo normalizado:
   ```
   echo -n 'petmatecl+pixel-smoke-<timestamp>@gmail.com' | sha256sum
   ```
   Debe matchear exactamente.

## C. Herramienta de prueba de eventos de Meta

1. Abrir `https://business.facebook.com/events_manager2/list/pixel/<PIXEL_ID>/test_events` (o desde Events Manager → Pixel → Test Events).
2. Pegar el URL del sitio donde se hace el signup smoke (en otra pestaña: `https://www.pawnecta.com/register`).
3. Completar el signup.
4. La Herramienta debe mostrar el evento `CompleteRegistration` con:
   - `Match Quality` o `Advanced Matching Info`: sección con `em` hasheado (fingerprint visible, no el correo).
   - Nunca debe aparecer el correo en claro bajo ninguna sección.

## D. Pixel bloqueado — sin consentimiento marketing

1. Nuevo Chrome incógnito limpio.
2. DevTools → Network → filtro `facebook`.
3. Navegar a `https://www.pawnecta.com/`.
4. En el banner de cookies, click **Rechazar**.
5. **Inspección esperada**:
   - **CERO** requests a `connect.facebook.net` o `facebook.com/tr`. Si aparece alguna, el gate `hasMarketing` no está funcionando.
6. En Console: `typeof window.fbq` — debe ser `'undefined'`.

## E. Smoke del cookie-banner reopen fix (PR #292)

1. Chrome incógnito, aceptar marketing en el banner.
2. Scroll al footer → click "Configurar cookies" (o el link equivalente).
3. El modal se abre con los switches de **Analíticas** y **Marketing** en **ON** (reflejan la preferencia guardada).
4. Antes del fix: ambos aparecían en OFF → click "Guardar preferencias" sin tocar nada retiraba el consentimiento silente + recargaba la página.

## Reversibilidad

- Si algo de A/B/C falla, revisar:
  - `next.config.js` → entradas `connect.facebook.net` en `script-src` y `connect-src`, `www.facebook.com` en `img-src` y `connect-src`.
  - Console por errores CSP (`Refused to load the script` / `Refused to connect`).
  - Vercel env var `NEXT_PUBLIC_META_PIXEL_ID` presente en Production + redeploy post-change.
- Para apagar el pixel entero en prod: quitar la env var y redeploy. El gate `META_PIXEL_ENABLED` (que requiere `NEXT_PUBLIC_META_PIXEL_ID` truthy) caerá a `false` y el script no monta.
