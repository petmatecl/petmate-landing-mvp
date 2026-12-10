// components/Proveedor/PrimerServicioCTA.tsx
// ----------------------------------------------------------------------------
// Sprint PRIMER-SERVICIO Fix A (2026-12-02, pedido PO) — CTA principal para
// proveedores aprobados con cero servicios activos.
//
// Mete el evento GA4 `publicar_cta_visto` al mount (una sola vez). Fire a
// `publicar_modal_abierto` lo dispara handlePublishClick en el padre al tocar
// el botón.
//
// El componente es inline (sin sticky), por eso no necesita referencia a
// `--cookie-banner-h`. El bloque fluye en el layout normal del tab Servicios.
// ----------------------------------------------------------------------------
import { useEffect } from 'react';
import { Rocket } from 'lucide-react';
import { trackEvent } from '../../lib/gtag';

interface Props {
    onPublish: () => void;
}

export default function PrimerServicioCTA({ onPublish }: Props) {
    useEffect(() => {
        trackEvent('publicar_cta_visto');
    }, []);

    return (
        <div className="bg-gradient-to-br from-accent-50 to-white rounded-2xl border border-accent-200 p-8 md:p-12 shadow-sm">
            <div className="max-w-2xl mx-auto text-center">
                <div className="w-16 h-16 bg-accent-100 text-accent-700 rounded-full flex items-center justify-center mx-auto mb-5">
                    <Rocket size={32} />
                </div>
                <h3 className="text-2xl md:text-3xl font-bold text-slate-900 mb-3 tracking-tight">
                    Publica tu primer servicio
                </h3>
                <p className="text-slate-600 text-base md:text-lg mb-6 leading-relaxed">
                    Tu perfil ya está aprobado. Publica tu servicio ahora y empieza a recibir solicitudes de tutores en tu comuna.
                </p>
                <ul className="text-slate-600 text-sm md:text-base mb-8 space-y-2 inline-block text-left">
                    <li className="flex items-start gap-2">
                        <span className="text-accent-600 font-bold shrink-0">·</span>
                        <span>Tu servicio aparece en el catálogo público apenas lo guardas.</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-accent-600 font-bold shrink-0">·</span>
                        <span>No cobraremos comisión; lo que cobras queda entre tú y el tutor.</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-accent-600 font-bold shrink-0">·</span>
                        <span>Si lo publicas hoy, puedes editarlo o pausarlo cuando quieras.</span>
                    </li>
                </ul>
                <div>
                    <button
                        onClick={onPublish}
                        className="bg-accent-600 hover:bg-accent-700 transition-colors text-white font-semibold tracking-wide py-3.5 px-8 rounded-xl text-base shadow-md"
                    >
                        Publicar mi primer servicio
                    </button>
                </div>
            </div>
        </div>
    );
}
