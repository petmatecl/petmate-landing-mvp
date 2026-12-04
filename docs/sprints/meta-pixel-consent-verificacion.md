# META-PIXEL — Verificación de consent + lista de eventos + política

**Sprint**: META-PIXEL (PR #277, rama `meta-pixel`).
**Fecha**: 2026-12-03.
**Scope del entregable**: cumplir los 3 pedidos del PO antes del merge:

1. Test que demuestra que el Pixel **NO carga** sin consent marketing + **deja de cargarse** cuando se rechaza.
2. Lista explícita de eventos emitidos y parámetros.
3. Cambios de política de privacidad (sección cookies).

---

## 1. Verificación de consent gate

Spec [e2e/specs/meta-pixel/consent-gate.spec.ts](../../e2e/specs/meta-pixel/consent-gate.spec.ts) con 3 tests:

| # | Escenario | Assertion |
|---|---|---|
| 1 | Sin consent marketing (banner activo) | `connect.facebook.net/en_US/fbevents.js` NO es solicitado; `typeof window.fbq === 'undefined'` |
| 2 | Consent marketing aceptado (prod) | Flow sin crash; en prod `fbq` existe + fbevents.js cargado; en preview el gate `META_PIXEL_ENABLED` previene la carga aunque haya consent (comportamiento esperado por doble gate) |
| 3 | Retirar consent marketing tras primera carga | Nueva navegación NO re-solicita fbevents.js (gate `hasMarketing` deja de renderizar el `<Script>` + `routeChangeComplete` useEffect retorna early) |

**Mecánica del gate** (triple candado, los 3 deben ser true):

1. **`META_PIXEL_ENABLED`** — constante build-time en [lib/metaPixel.ts:48-50](../../lib/metaPixel.ts#L48-L50):
   `Boolean(META_PIXEL_ID && process.env.NEXT_PUBLIC_VERCEL_ENV === 'production')`. En preview/staging/dev local siempre es `false` → el script del Pixel no se renderiza, los helpers retornan early sin side-effects.
2. **`hasMarketing`** — reactivo del `useConsent()` en [components/ConsentScripts.tsx:41](../../components/ConsentScripts.tsx#L41). Se setea true solo cuando el user hace click "Aceptar todas" o marca explícito marketing en settings del banner. El default del banner es `{analytics: false, marketing: false}` → el gate es **opt-in explícito**, no opt-out.
3. **`META_PIXEL_ID`** — truthy por `NEXT_PUBLIC_META_PIXEL_ID` presente en env. Si la var no está seteada (preview/staging históricos), el gate falla aunque el user acepte marketing.

El `<Script id="meta-pixel-init">` solo se renderiza cuando los 3 son true ([components/ConsentScripts.tsx:97](../../components/ConsentScripts.tsx#L97)). Sin ese render, el snippet oficial de Meta nunca se ejecuta, `window.fbq` nunca existe, y los helpers `trackPageView` / `trackRegistration` retornan early vía `hasFbq()` ([lib/metaPixel.ts:52-54](../../lib/metaPixel.ts#L52-L54)).

**Revocación en runtime**: si el user retira marketing tras haber aceptado, `useConsent` dispara re-render de `ConsentScripts`, el `<Script>` desaparece del DOM. `window.fbq` queda definido en el tab actual (Meta no provee API de teardown), pero (a) el `routeChangeComplete` useEffect retorna early y no llama `metaPageView()`, (b) `trackRegistration` se llama solo post-signup server-success y el signup requiere un flow nuevo. En la siguiente navegación completa (reload / nueva tab) `window.fbq` ya no se inicializa. Smoke manual en preview está documentado en el test #3.

---

## 2. Lista de eventos emitidos

Solo **dos** eventos estándar de Meta. Cero eventos custom.

| Evento Meta | Trigger | Parámetros | Dónde se emite |
|---|---|---|---|
| `PageView` | (a) first page load, (b) cada `routeChangeComplete` del router Next | Ninguno (`fbq('track', 'PageView')`) | Inline script + useEffect en [components/ConsentScripts.tsx:97-109](../../components/ConsentScripts.tsx#L97-L109) + [lib/metaPixel.ts:56-60](../../lib/metaPixel.ts#L56-L60) |
| `CompleteRegistration` | Post-success de `/api/auth/signup` (server-confirmed, no on-submit) | `{ content_category: 'proveedor' \| 'tutor' }` | [pages/register.tsx:350-361](../../pages/register.tsx#L350-L361) |

**Cero PII en los parámetros**:
- `PageView` no lleva params.
- `CompleteRegistration` solo lleva `content_category` (string literal `'proveedor'` o `'tutor'`), que es la categorización del canal (no PII).
- No se envían email, teléfono, nombre, RUT, dirección, ID interno, ni ningún otro dato personal en los parámetros desde el código de Pawnecta.

**Confirmación empírica**: grep `trackRegistration\(` en el repo → 2 call sites, ambos pasan solo el string del rol. Grep `fbq\(` en `components/ConsentScripts.tsx` → 2 llamadas (`'init'` + `'track', 'PageView'`), ninguna con payload de datos.

---

## 3. Advanced Matching Automática

**Feature activado en Events Manager de Meta, NO en código** (enmienda PO 2026-12-03):
- Meta reconoce campos del DOM del usuario (`input[name="email"]`, `input[name="tel"]`, inputs de país/ciudad del signup) y los **hashea SHA-256 en el navegador** antes de enviar a Meta.
- El hashing ocurre en `fbevents.js` (script oficial de Meta, cargado desde `connect.facebook.net`), nunca en código de Pawnecta.
- Meta recibe solo hashes, nunca valores en claro.
- **Alcance geográfico y temporal**: solo cuando el user tuvo marketing aceptado + está dentro del flow de signup/login con inputs rellenados.

**Implicación para el código**: la regla "cero PII en params" que [lib/metaPixel.ts:11-13](../../lib/metaPixel.ts#L11-L13) declara sigue vigente — Advanced Matching no la viola porque no viaja como parámetro de los `fbq('track', ...)`; viaja por un canal interno del script oficial que el user puede inspeccionar en DevTools → Network → `facebook.com/tr` payload.

---

## 4. Cambios en política (ya aplicados en el PR)

Sección 8 de [pages/privacidad.tsx:138-139](../../pages/privacidad.tsx#L138-L139) agrega el bullet:

> Medir el desempeño de nuestras campañas publicitarias en redes sociales mediante el **Pixel de Meta** (Facebook e Instagram). El pixel registra eventos como cargas de página y registros completados. Como parte de la medición, Meta también recibe de manera **cifrada** (hash SHA-256 generado en tu propio navegador antes del envío) algunos datos de contacto que ingresas o con los que estás autenticado en el Sitio —correo electrónico, teléfono, país y ciudad—, con el único fin de mejorar la atribución de tus conversiones a nuestras campañas (función de «coincidencias avanzadas automáticas» configurada en el Administrador de eventos de Meta). Pawnecta no envía esos datos en claro ni los agrega como parámetros propios de los eventos que el pixel reporta. Lo activamos solo si aceptas cookies de marketing en nuestro banner de consentimiento.

**Qué cubre el párrafo**:
- Nombra al tercero (Meta — Facebook + Instagram).
- Enumera los eventos (PageView + CompleteRegistration bajo el término no técnico "cargas de página y registros completados").
- Declara los datos de Advanced Matching (correo, teléfono, país, ciudad) + que son hasheados **en el navegador** antes del envío.
- Explicita la finalidad (atribución de conversiones).
- Declara el gate: solo si el user acepta marketing en el banner.

**Deuda post-launch (no bloquea #277)**:
- Página de cookies independiente (`/cookies`) que detalle cada tecnología + categoría. Hoy la info está embebida en sección 8 de `/privacidad`. El banner de cookies linkea a `/privacidad` como hoja de aterrizaje.
- Nota sobre Meta Conversions API (server-side) + cookie first-party `_fbc` / `_fbp` cuando se habilite la pieza server-side (BACKLOG `META-CONVERSIONS-API`).

---

## 5. Checklist pre-merge (estado)

- [x] Gate `META_PIXEL_ENABLED` (env prod + ID) en `lib/metaPixel.ts`
- [x] Gate `hasMarketing` (consent explícito opt-in) en `components/ConsentScripts.tsx`
- [x] `PageView` inicial via inline script
- [x] `PageView` en routeChange via useEffect
- [x] `CompleteRegistration` post-signup server-confirmed (proveedor + tutor)
- [x] Cero PII en parámetros (solo `content_category`)
- [x] Advanced Matching documentado como feature del script oficial de Meta (no de nuestro código)
- [x] Política actualizada (sección 8 de `/privacidad`)
- [x] Spec e2e demostrando no-carga sin consent + revocación en runtime
- [ ] Smoke manual en prod post-merge (Events Manager → Realtime → verificar PageView + CompleteRegistration test desde un browser con consent)
- [ ] Verificar que `NEXT_PUBLIC_META_PIXEL_ID` existe en Vercel env `Production` scope (no preview) antes del merge
