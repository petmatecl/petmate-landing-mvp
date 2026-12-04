// PL2 (Sprint PRELAUNCH-1): gate por entorno para no contaminar GA con
// tracking de staging/preview. Solo en producción real (NEXT_PUBLIC_APP_ENV
// === 'production' — única env var que llega al bundle client, VERCEL_ENV NO
// tiene prefix NEXT_PUBLIC_ y queda undefined en browser) exponemos el
// tracking ID. En cualquier otro entorno GA_TRACKING_ID es null → el
// condicional `hasAnalytics && GA_TRACKING_ID` en components/ConsentScripts.tsx
// impide inyectar el script de gtag → cero data enviada a GA.
// Los helpers pageview()/event()/trackEvent() abajo tienen guarda adicional
// (`!window.gtag`) como doble candado.
const IS_PROD_CLIENT = process.env.NEXT_PUBLIC_APP_ENV === 'production';
export const GA_TRACKING_ID: string | null = IS_PROD_CLIENT
    ? (process.env.NEXT_PUBLIC_GA_ID || "G-SCNG5J67E9")
    : null;

declare global {
    interface Window {
        gtag: any;
    }
}

// Sprint ga4-fix (2026-08-14) — patrón GA4 canónico para pageviews.
//
// La versión previa llamaba `gtag("config", GA_TRACKING_ID, {page_path: url})`
// en cada route change. Ese patrón es DEPRECADO en GA4: `config` reinicia
// el estado interno del measurement ID (unbind del binding original, potencial
// pérdida de events buffered). El patrón correcto GA4 es
// `gtag("event", "page_view", {page_path: url})` — solo dispara el evento
// sin tocar el config. Puede haber contribuido al bug de eventos custom
// no ingeridos (post-pageview el config quedaba en estado inconsistente).
// Ver: developers.google.com/analytics/devguides/collection/ga4/single-page-applications
export const pageview = (url: string) => {
    if (typeof window === 'undefined' || !window.gtag) return;
    window.gtag('event', 'page_view', {
        page_path: url,
        page_location: window.location.href,
        page_title: document.title,
    });
};

// https://developers.google.com/analytics/devguides/collection/gtagjs/events
export const event = ({ action, category, label, value }: any) => {
    if (typeof window === 'undefined' || !window.gtag) return;
    window.gtag("event", action, {
        event_category: category,
        event_label: label,
        value: value,
    });
};

// ============================================================================
// Sprint ANALYTICS-1 (2026-08-07) — Taxonomía GA aprobada PO 2026-08-04.
//
// Union type de los 11 eventos snake_case español (typo de evento = error de
// compilación, no dato sucio en el dashboard). Los 4 KEY EVENTS marcados
// abajo son las conversiones que Aldo marca en GA4 → Admin → Events →
// Mark as key event.
//
// Métrica norte: "conexiones semanales" = contacto_iniciado + reserva_confirmada
// (indicador del valor de mercado que Pawnecta genera — los 2 lados del
// funnel demanda que concretan interacción).
// ============================================================================

// Funnel Oferta (proveedor).
export type EventoOferta =
    | 'registro_proveedor_iniciado'      // click CTAs "Publica gratis" / "Soy proveedor"
    | 'registro_proveedor_completado'    // ⭐ KEY — POST /api/auth/signup rol=proveedor success
    | 'verificacion_enviada'             // submit wizard verificación (carnet front+dorso)
    | 'servicio_publicado'               // ⭐ KEY — INSERT servicios_publicados success
    | 'agenda_activada'                  // toggle F1/F2 guardado en ServiceFormModal
    // Sprint PRIMER-SERVICIO (2026-12-02) — funnel apertura → envío del modal
    // publicar, pedido PO Fix A reorientado. Resuelve el gap "cero medición
    // apertura vs envío" documentado en docs/analisis/primer-servicio-diagnostico-20261202.md
    | 'publicar_cta_visto'               // mount del CTA primario del dashboard cuando servicios.length === 0
    | 'publicar_modal_abierto'           // handlePublishClick ejecutado (dashboard o /explorar o cualquier entry)
    | 'publicar_seccion_completada'      // {seccion: info-basica|precio|agenda|mascotas|comunas|campos-categoria|fotos} — transición a siguiente sección sin error
    | 'publicar_error_validacion'        // {campo: string, seccion: string} — toast.error en handleSubmit
    | 'foto_banner_visto'                // mount del banner secundario "Agrega tu foto" post-primer-servicio
    | 'foto_selector_abierto'            // click al botón del banner que abre file picker
    | 'foto_subida'                      // {tamano_bytes, formato} — upload success a Storage
    | 'foto_error_subida';               // {reason: tamano_excedido|formato_invalido|network|other} — fallo capturado

// Funnel Demanda (tutor).
export type EventoDemanda =
    | 'busqueda_realizada'               // {categoria, comuna} — SearchBar submit / filtros apply
    | 'ficha_vista'                      // {servicio_id, categoria} — mount de /servicio/[id]
    | 'contacto_iniciado'                // ⭐ KEY — {canal: chat|whatsapp|telefono}
    | 'reserva_confirmada'               // ⭐ KEY — {familia: F1|F2|legacy} INSERT estado=confirmada
    | 'solicitud_enviada'                // INSERT estado=pendiente (flujo viejo)
    | 'resena_publicada'                 // post-approval evaluaciones.estado=aprobado
    | 'share_click'                      // {canal: whatsapp|copiar|share_nativo, entidad: servicio|proveedor_publico|proveedor_dashboard, entidad_id: <uuid>}
    // Sprint ANALYTICS-FUNNEL-TUTOR (2026-11-23) — 10 eventos nuevos del funnel
    // tutor granular pre-campañas. Origen: docs/analisis/funnel-contacto-tutor-detalle-20261122.md
    // § "Instrumentación GA4 granular propuesta". Naming en snake_case español
    // consistente con los 12 anteriores.
    | 'catalogo_visto'                   // {categoria?, comuna?, results_count?} — mount de /explorar, /[categoria], /[categoria]/[comuna]
    | 'perfil_proveedor_visto'           // {provider_id, verified, service_count?} — mount de /proveedor/[id]
    | 'cta_contacto_click'               // {service_id, source: ficha|card|busqueda, logged_in: bool}
    | 'cta_reservar_click'               // {service_id, tipo: F1|F2|legacy, logged_in: bool}
    | 'gate_login_mostrado'              // {action_intent: contacto|reserva|favorito|otro, source_service_id?}
    | 'gate_login_eleccion'              // {choice: iniciar_sesion|registrarse|cerrar}
    | 'registro_paso_visto'              // {step: 1|2|3|4, role: tutor|proveedor} — wizard progression
    | 'registro_tutor_completado'        // ⭐ KEY — POST /api/auth/signup rol=tutor success (gemelo de registro_proveedor_completado)
    | 'email_confirmado'                 // {role?, time_since_register_h?, has_return_url: bool} — landing /email-confirmado
    | 'primera_accion_post_login'        // {action_type: contacto|reserva|favorito|exploracion, time_since_confirm_min?}
    // Sprint TIENDAS opción A PR B (2026-12-01) — CTA externo de ficha
    // tienda (tienda_sitio_web). Dispara al click + mide conversión
    // desde la ficha hacia el sitio del tienda (virtual/ambas).
    | 'tienda_cta_external_click';       // {tienda_id, tienda_tipo: fisica|virtual|ambas, destino: hostname|invalid_url}

// Union completo — usar como `EventoTracking` para expresar "cualquiera de los 11".
export type EventoTracking = EventoOferta | EventoDemanda;

/**
 * Dispara un evento tracking a GA4 respetando el gate PL2 por entorno.
 *
 * Contrato:
 * - En prod (`NEXT_PUBLIC_APP_ENV === 'production'` + `window.gtag` cargado
 *   por ConsentScripts tras user acepta cookies) → envía event al ID real.
 * - En cualquier otro entorno (staging/preview/dev/Playwright/SSR) → NO-OP
 *   silencioso. Cero data contaminada al dashboard (esa fue la razón del
 *   fix PL2 del sprint PRELAUNCH-1).
 *
 * El typing del `nombre` como `EventoTracking` fuerza el catálogo cerrado
 * de la taxonomía aprobada — typo de evento es error de compilación TS,
 * no un evento sucio en GA que no sabemos que existe.
 *
 * @param nombre Uno de los 11 eventos de la taxonomía.
 * @param params Parámetros del evento (según definición de la taxonomía).
 */
export function trackEvent(
    nombre: EventoTracking,
    params?: Record<string, string | number | boolean>,
): void {
    // Guard SSR: window solo existe client-side.
    if (typeof window === 'undefined') return;
    // Guard de gate PL2: si GA_TRACKING_ID es null (staging/preview/dev),
    // ConsentScripts NO inyecta gtag → window.gtag undefined → early return.
    // Este check es redundante con el de abajo pero explicita el intent:
    // "cero data desde entornos non-prod, by design".
    if (!GA_TRACKING_ID) return;
    // Guard doble: gtag script puede no haber cargado aún (user no aceptó
    // cookies o script tardó). En ese caso también no-op silencioso.
    if (!window.gtag) return;

    // Sprint ga4-revert (2026-08-14) — REMOVIDA la assertion ruidosa del
    // sprint ga4-fix. Aquella assertion verificaba
    // `window.google_tag_manager[GA_TRACKING_ID]` como proxy de "config
    // registrado" y quería detectar el bug "Sending event to undefined".
    // Realidad descubierta post-diagnóstico:
    //   1) La assertion NUNCA disparó en ningún escenario, ni cuando
    //      creíamos que había fallo (el tagManager[ID] sí existía; el
    //      `undefined` que reportaba la extensión GA Debugger era el
    //      `destinationId` interno del objeto, distinto de la key del
    //      registry — no era la señal correcta).
    //   2) GA4 nunca estuvo roto. Verificado via Realtime dashboard:
    //      5 hits de registro_proveedor_iniciado en 24h post-deploy.
    //   3) La assertion validaba una condición que no era la real y su
    //      log ruidoso hubiera confundido al próximo diagnóstico con un
    //      hint incorrecto ("race entre <Script>" que no existía).
    //
    // Es exactamente el tipo de "smoke que valida el camino equivocado"
    // que P8 prohíbe. Removerla es mejor que mantenerla — una assertion
    // muerta que da hint erróneo es peor que no tener assertion.

    window.gtag('event', nombre, params ?? {});
}

// ============================================================================
// Sprint ANALYTICS-FUNNEL-TUTOR fase 2 (2026-11-23) — Helper coordinación
// cross-pages para primera_accion_post_login.
//
// Problema: el evento `primera_accion_post_login` requiere saber cuándo el
// user acaba de completar login/signup (marker) + disparar en el primer
// evento de acción posterior (contacto/reserva/favorito/exploracion). Son
// dos puntos del código en páginas distintas.
//
// Diseño: localStorage key `pawnecta_login_ts` con Date.now() seteada en
// /email-confirmado post-hidratación (o en /login success). Leída + borrada
// en el primer trackEvent de acción. La clave vive máximo 2 horas — si el
// user hace su primera acción después, no se considera "post-login" ya.
// ============================================================================

const LOGIN_TS_KEY = 'pawnecta_login_ts';
const WINDOW_POST_LOGIN_MS = 2 * 60 * 60 * 1000; // 2 horas

/** Marca el instante de un login/signup genuino. Llamar en /email-confirmado
 *  post-hidratación o en /login success. Guard try/catch para storage
 *  bloqueado (private browsing). */
export function markLoginForFirstAction(): void {
    try {
        if (typeof window === 'undefined') return;
        window.localStorage.setItem(LOGIN_TS_KEY, String(Date.now()));
    } catch {
        /* storage bloqueado — ignorar */
    }
}

/** Dispara `primera_accion_post_login` si hay marker reciente (<2h). Borra
 *  el marker post-fire. Idempotente: si no hay marker, no-op silencioso. */
export function firePrimeraAccionPostLogin(
    actionType: 'contacto' | 'reserva' | 'favorito' | 'exploracion',
): void {
    try {
        if (typeof window === 'undefined') return;
        const raw = window.localStorage.getItem(LOGIN_TS_KEY);
        if (!raw) return;
        const ts = parseInt(raw, 10);
        if (isNaN(ts)) {
            window.localStorage.removeItem(LOGIN_TS_KEY);
            return;
        }
        const elapsedMs = Date.now() - ts;
        if (elapsedMs < 0 || elapsedMs > WINDOW_POST_LOGIN_MS) {
            window.localStorage.removeItem(LOGIN_TS_KEY);
            return;
        }
        window.localStorage.removeItem(LOGIN_TS_KEY);
        trackEvent('primera_accion_post_login', {
            action_type: actionType,
            time_since_confirm_min: Math.round(elapsedMs / 60000),
        });
    } catch {
        /* storage bloqueado — ignorar */
    }
}
