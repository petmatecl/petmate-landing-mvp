import Script from 'next/script';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useConsent } from '../lib/useConsent';
import { GA_TRACKING_ID, pageview } from '../lib/gtag';
import { META_PIXEL_ID, META_PIXEL_ENABLED, trackPageView as metaPageView, revokeMetaConsent } from '../lib/metaPixel';

/**
 * Sprint ga4-revert (2026-08-14) — REVERT del patrón atómico del sprint
 * ga4-fix (`createElement + appendChild`) al **patrón oficial Google**
 * de 2 <Script>.
 *
 * HISTORIA:
 *   1) ga4-fix cambió a IIFE + createElement porque hipotetizamos race
 *      entre 2 <Script> hermanos con `strategy="afterInteractive"` como
 *      causa del bug "Sending event to undefined".
 *   2) Post-fix el bug persistió → nueva ronda de diagnóstico.
 *   3) Descubrimiento: el bug NUNCA existió. "Sending event to
 *      undefined" es un log de la EXTENSIÓN Chrome GA Debugger que
 *      inspecciona una estructura interna del gtag (destinationId),
 *      distinta del `tid` que se envía. Aldo verificó Realtime del
 *      dashboard GA4: los eventos custom llegan y se procesan (5 hits
 *      de `registro_proveedor_iniciado` en 24h). GA4 siempre funcionó.
 *
 * Consecuencia: el fix atómico del ga4-fix arreglaba un problema
 * inexistente. Se aleja del patrón oficial Google + agrega complejidad
 * innecesaria (IIFE + createElement + appendChild + append manual del
 * script async). El patrón oficial (2 <Script> separados, src ANTES,
 * inline DESPUÉS) es más simple, mejor probado, y funciona igual.
 *
 * Patrón oficial Google (docs.google.com/analytics/devguides/collection/
 * gtagjs): async src PRIMERO en el DOM (bootstrap del ID URL empieza
 * antes), inline DESPUÉS (dataLayer + gtag + config van al dataLayer
 * que el script async consume post-bootstrap). Aunque el "race" teórico
 * entre los 2 scripts existe, la práctica de millones de sitios en
 * producción demuestra que no importa: dataLayer es un array, todos
 * los pushes se preservan, el script async drena en orden cuando
 * carga. Simple y probado.
 */
export default function ConsentScripts() {
    const { hasAnalytics, hasMarketing } = useConsent();
    const router = useRouter();

    useEffect(() => {
        if (!hasAnalytics) return;
        const handle = (url: string) => pageview(url);
        router.events.on('routeChangeComplete', handle);
        return () => {
            router.events.off('routeChangeComplete', handle);
        };
    }, [hasAnalytics, router.events]);

    // Sprint META-PIXEL (2026-12-03) — PageView del Pixel en cada cambio
    // de ruta client-side. El evento inicial lo manda el script inline
    // debajo. Gate compuesto: consent marketing + META_PIXEL_ENABLED
    // (producción + ID presente — ver `lib/metaPixel.ts`).
    useEffect(() => {
        if (!hasMarketing || !META_PIXEL_ENABLED) return;
        const handle = () => metaPageView();
        router.events.on('routeChangeComplete', handle);
        return () => {
            router.events.off('routeChangeComplete', handle);
        };
    }, [hasMarketing, router.events]);

    // Sprint META-PIXEL revisión PO (2026-12-04) — al retirar el consent
    // de marketing, no basta con dejar de disparar PageView: el script
    // `fbevents.js` sigue cargado en memoria. Hacemos `fbq('consent',
    // 'revoke')` + `location.reload()` para que la próxima sesión
    // arranque sin el script. Solo corre cuando `hasMarketing` pasa de
    // `true` a `false` dentro del lifecycle del componente (no en el
    // primer mount con hasMarketing=false — ese caso ya está cubierto
    // por el gate del `<Script>` abajo que no se monta).
    const prevMarketingRef = useRef<boolean | null>(null);
    useEffect(() => {
        if (!META_PIXEL_ENABLED) return;
        const prev = prevMarketingRef.current;
        prevMarketingRef.current = hasMarketing;
        // Solo actuar cuando transición de true → false (revoke).
        if (prev === true && hasMarketing === false) {
            revokeMetaConsent();
            if (typeof window !== 'undefined') {
                window.location.reload();
            }
        }
    }, [hasMarketing]);

    return (
        <>
            {hasAnalytics && GA_TRACKING_ID && (
                <>
                    <Script
                        strategy="afterInteractive"
                        src={`https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`}
                    />
                    <Script
                        id="gtag-init"
                        strategy="afterInteractive"
                        dangerouslySetInnerHTML={{
                            __html: `
                                window.dataLayer = window.dataLayer || [];
                                function gtag(){dataLayer.push(arguments);}
                                gtag('js', new Date());
                                gtag('config', '${GA_TRACKING_ID}', {
                                    page_path: window.location.pathname,
                                });
                            `,
                        }}
                    />
                </>
            )}
            {/* Sprint META-PIXEL (2026-12-03, revisión PO 2026-12-04) —
                Pixel de Meta para CompleteRegistration (proveedor/tutor).
                Carga solo cuando hay consent marketing + está habilitado
                (prod + ID presente). Secuencia estricta del inline init:

                  1. Bootstrap de `fbq` (stub oficial Meta).
                  2. `fbq('consent', 'grant')` ANTES del init (el user
                     aceptó marketing en el banner).
                  3. `fbq('set', 'autoConfig', false, <ID>)` — desactiva
                     la recolección automática del pixel. Solo salen los
                     eventos que el código dispara explícitamente (sin
                     clicks de botones ni metadatos de la página).
                  4. `fbq('init', <ID>)`.
                  5. `fbq('track', 'PageView')` del primer page load.

                Los PageView siguientes los dispara el useEffect de arriba
                via `router.events.routeChangeComplete`. */}
            {hasMarketing && META_PIXEL_ENABLED && META_PIXEL_ID && (
                <>
                    <Script
                        id="meta-pixel-init"
                        strategy="afterInteractive"
                        dangerouslySetInnerHTML={{
                            __html: `
                                !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
                                fbq('consent', 'grant');
                                fbq('set', 'autoConfig', false, '${META_PIXEL_ID}');
                                fbq('init', '${META_PIXEL_ID}');
                                fbq('track', 'PageView');
                            `,
                        }}
                    />
                    <noscript>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            height="1"
                            width="1"
                            style={{ display: 'none' }}
                            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
                            alt=""
                        />
                    </noscript>
                </>
            )}
        </>
    );
}
