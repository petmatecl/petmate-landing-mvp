import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Cookie, X } from 'lucide-react';
import { useConsent, ConsentPrefs } from '../lib/useConsent';
import Button from './UI/Button';

type View = 'banner' | 'preferences' | null;

export default function CookieBanner() {
    const { isSet, hydrated, hasAnalytics, hasMarketing, accept, rejectAll, acceptAll } = useConsent();
    const [view, setView] = useState<View>(null);
    const [draftPrefs, setDraftPrefs] = useState<ConsentPrefs>({ analytics: false, marketing: false });
    const previousFocusRef = useRef<HTMLElement | null>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    const firstFocusRef = useRef<HTMLButtonElement>(null);
    // Sprint cookie-banner-fix (2026-11-27) — ref al contenedor visible del
    // banner para medir su altura real con ResizeObserver y publicarla en
    // --cookie-banner-h. Los sticky bars + modales fullscreen + flotantes
    // leen esta variable para no quedar tapados detrás del banner.
    const bannerRef = useRef<HTMLDivElement>(null);

    // Show banner on first visit (no consent saved)
    useEffect(() => {
        if (!hydrated) return;
        if (!isSet) setView('banner');
    }, [hydrated, isSet]);

    // Listen for footer "Configurar cookies" trigger.
    //
    // Sprint cookie-prefs-reopen-fix (2026-12-05) — bug prod: al reabrir el
    // modal los interruptores aparecían apagados aunque la preferencia
    // guardada fuera true (ver docs/bitacora/incidentes-20261205.md). Cause:
    // el handler reseteaba draftPrefs a {analytics:false, marketing:false}
    // ignorando el estado guardado. Riesgo asociado: un user que reabría
    // el modal y presionaba "Guardar preferencias" sin tocar nada retiraba
    // su consentimiento sin querer, lo que además dispara el revoke +
    // location.reload de ConsentScripts.
    //
    // Fix: inicializar draftPrefs desde las preferencias guardadas (hasAnalytics,
    // hasMarketing del hook useConsent). Mismo patrón aplicado al botón
    // "Personalizar" del banner inicial más abajo.
    useEffect(() => {
        const handler = () => {
            setDraftPrefs({ analytics: hasAnalytics, marketing: hasMarketing });
            setView('preferences');
        };
        window.addEventListener('open-cookie-settings', handler);
        return () => window.removeEventListener('open-cookie-settings', handler);
    }, [hasAnalytics, hasMarketing]);

    // Sprint cookie-banner-fix (2026-11-27) — publica la altura real del
    // banner en --cookie-banner-h mientras el banner principal está visible.
    // Usa ResizeObserver para capturar cambios de layout (resize viewport,
    // breakpoint sm:→lg:). Al desmontar o cambiar de view → 0px (resetea
    // los consumers). Bug histórico: desde 2026-06-02 (nacimiento de la
    // sticky save bar del perfil proveedor) el banner z-50 tapaba botones
    // críticos (Guardar perfil, Publicar servicio, Confirmar reserva) de
    // users reales que no aceptaron cookies. Evidencia dimensional en
    // docs/bitacora/incidentes-20261127.md.
    useEffect(() => {
        const root = typeof document !== 'undefined' ? document.documentElement : null;
        if (!root) return;
        if (view !== 'banner' || !bannerRef.current) {
            root.style.setProperty('--cookie-banner-h', '0px');
            return;
        }
        const el = bannerRef.current;
        const update = () => {
            root.style.setProperty('--cookie-banner-h', `${el.offsetHeight}px`);
        };
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => {
            ro.disconnect();
            root.style.setProperty('--cookie-banner-h', '0px');
        };
    }, [view]);

    // Focus management + keyboard for preferences view
    useEffect(() => {
        if (view !== 'preferences') return;
        previousFocusRef.current = document.activeElement as HTMLElement;
        setTimeout(() => firstFocusRef.current?.focus(), 0);

        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                setView('banner');
            } else if (e.key === 'Tab' && dialogRef.current) {
                const focusables = Array.from(
                    dialogRef.current.querySelectorAll<HTMLElement>(
                        'button:not([disabled]), [role="switch"]:not([disabled])'
                    )
                );
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('keydown', handleKey);
            previousFocusRef.current?.focus();
        };
    }, [view]);

    if (!hydrated || view === null) return null;

    const handleSavePrefs = () => {
        accept(draftPrefs);
        setView(null);
    };

    if (view === 'banner') {
        return (
            <div
                ref={bannerRef}
                role="region"
                aria-label="Aviso de cookies"
                className="fixed bottom-0 inset-x-0 z-50 bg-white border-t border-slate-200 shadow-lg px-3 py-3 sm:px-5 sm:py-4"
            >
                <div className="max-w-6xl mx-auto flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                        <Cookie className="text-accent-600 shrink-0 mt-0.5" size={18} aria-hidden="true" />
                        <p className="text-xs sm:text-sm text-slate-600 leading-snug sm:leading-relaxed">
                            Usamos cookies para mejorar tu experiencia. Puedes aceptar, rechazar o personalizar.{' '}
                            <Link href="/privacidad" className="text-accent-700 underline hover:text-accent-800">
                                Más información
                            </Link>
                            .
                        </p>
                    </div>
                    <div className="flex flex-row gap-2 shrink-0 w-full lg:w-auto">
                        <button
                            onClick={() => { rejectAll(); setView(null); }}
                            className="flex-1 lg:flex-none px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                        >
                            Rechazar
                        </button>
                        <button
                            onClick={() => {
                                // Sprint cookie-prefs-reopen-fix (2026-12-05) —
                                // inicializar desde prefs guardadas (ver nota
                                // en el handler open-cookie-settings arriba).
                                // Si no hay prefs guardadas todavía (primera
                                // visita, hasAnalytics/hasMarketing = false),
                                // el draft arranca en {false, false} igual que
                                // antes — comportamiento equivalente en ese
                                // caso.
                                setDraftPrefs({ analytics: hasAnalytics, marketing: hasMarketing });
                                setView('preferences');
                            }}
                            className="flex-1 lg:flex-none px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                        >
                            Personalizar
                        </button>
                        <Button
                            onClick={() => { acceptAll(); setView(null); }}
                            variant="primary"
                            size="sm"
                            radius="lg"
                            weight="semibold"
                            className="flex-1 lg:flex-none whitespace-nowrap"
                        >
                            Aceptar
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    // view === 'preferences'
    return (
        <>
            <div className="fixed inset-0 z-50 bg-black/40" aria-hidden="true" />
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="cookie-prefs-title"
                aria-describedby="cookie-prefs-desc"
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                            <Cookie className="text-accent-600" size={20} aria-hidden="true" />
                            <h2 id="cookie-prefs-title" className="text-lg font-semibold text-slate-900 tracking-tight">
                                Preferencias de cookies
                            </h2>
                        </div>
                        <button
                            ref={firstFocusRef}
                            onClick={() => setView('banner')}
                            aria-label="Volver al aviso"
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-slate-500 hover:text-slate-600 transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="px-6 py-5 space-y-5">
                        <p id="cookie-prefs-desc" className="text-sm text-slate-600 leading-relaxed">
                            Elige qué tipos de cookies quieres permitir. Tu elección se guarda en este dispositivo y
                            puedes cambiarla cuando quieras desde el footer.
                        </p>

                        {/* Necesarias */}
                        <ConsentRow
                            title="Necesarias"
                            description="Cookies esenciales para autenticación, seguridad y funcionamiento básico del sitio. No se pueden desactivar."
                            checked={true}
                            disabled={true}
                            onToggle={() => { }}
                        />

                        {/* Analíticas */}
                        <ConsentRow
                            title="Analíticas"
                            description="Google Analytics. Nos ayuda a entender cómo usas el sitio para mejorarlo. Datos agregados y anónimos."
                            checked={draftPrefs.analytics}
                            onToggle={() => setDraftPrefs(p => ({ ...p, analytics: !p.analytics }))}
                        />

                        {/* Marketing */}
                        {/* Sprint PIXEL-ADV-MATCH (2026-12-05) — description
                            incluye mención a datos cifrados compartidos con
                            Meta + link a /privacidad. Texto corto, sin PII
                            en claro, solo descriptivo del flujo real. */}
                        <ConsentRow
                            title="Marketing"
                            description={
                                <>
                                    Incluye el Pixel de Meta (Facebook e Instagram) para medir el desempeño de nuestras campañas. Al registrarte, enviamos tu correo cifrado (hash SHA-256 generado en tu navegador) a Meta para mejorar la atribución de conversiones. Si lo rechazas, no se carga.{' '}
                                    <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="text-accent-700 underline hover:text-accent-800">
                                        Más info
                                    </a>.
                                </>
                            }
                            checked={draftPrefs.marketing}
                            onToggle={() => setDraftPrefs(p => ({ ...p, marketing: !p.marketing }))}
                        />
                    </div>

                    {/* Footer buttons */}
                    <div className="px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2 justify-end">
                        <button
                            onClick={() => setView('banner')}
                            className="px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <Button
                            onClick={handleSavePrefs}
                            variant="primary"
                            size="md"
                            radius="xl"
                            weight="semibold"
                        >
                            Guardar preferencias
                        </Button>
                    </div>
                </div>
            </div>
        </>
    );
}

function ConsentRow({
    title,
    description,
    checked,
    disabled = false,
    onToggle,
}: {
    title: string;
    description: React.ReactNode;
    checked: boolean;
    disabled?: boolean;
    onToggle: () => void;
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
                <h3 className="text-sm font-semibold text-slate-900 mb-1">{title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={title}
                disabled={disabled}
                onClick={onToggle}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors mt-0.5 ${checked ? 'bg-accent-600' : 'bg-slate-300'
                    } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
                <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                />
            </button>
        </div>
    );
}
