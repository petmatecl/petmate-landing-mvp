import { useCallback } from 'react';
import { Store, MapPin, Globe, Truck, Clock, ShieldCheck, ExternalLink } from 'lucide-react';
import type { TiendaData, TiendaHorario } from '../../lib/types/tienda';
import { trackEvent } from '../../lib/gtag';

// Sprint TIENDAS opción A PR B (2026-12-01). Ficha completa de tienda que
// será mostrada en /proveedor/[id] cuando tipo_entidad='tienda' (post PR E).
// Pura: cero fetch BD; recibe TiendaData completa.
//
// Modalidad online D:
//   - física: muestra dirección + horario + mapa (opcional placeholder
//     hasta PR E que agrega Leaflet inline).
//   - virtual: muestra zona despacho + CTA externo (tienda_sitio_web) +
//     dispara GA4 event `tienda_cta_external_click`.
//   - ambas: combina ambas secciones.

interface Props {
    tienda: TiendaData;
}

const DIAS_ORDER = ['lun_vie', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'] as const;
const DIAS_LABEL: Record<string, string> = {
    lun_vie: 'Lunes a viernes',
    lun: 'Lunes',
    mar: 'Martes',
    mie: 'Miércoles',
    jue: 'Jueves',
    vie: 'Viernes',
    sab: 'Sábado',
    dom: 'Domingo',
};

function renderHorario(horario: TiendaHorario | null | undefined): React.ReactElement | null {
    if (!horario || Object.keys(horario).length === 0) return null;
    // Orden conocido primero, luego el resto.
    const knownKeys = DIAS_ORDER.filter(k => horario[k]);
    const extraKeys = Object.keys(horario).filter(k => !DIAS_ORDER.includes(k as any));
    const keys = [...knownKeys, ...extraKeys];
    return (
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
            {keys.map(k => (
                <div key={k} className="contents">
                    <dt className="text-slate-600">{DIAS_LABEL[k] ?? k}</dt>
                    <dd className="text-slate-900 font-medium tabular-nums">{horario[k]}</dd>
                </div>
            ))}
        </dl>
    );
}

export default function TiendaFichaView({ tienda }: Props) {
    const {
        id,
        nombre_publico,
        logo,
        bio,
        comuna,
        tienda_tipo,
        tienda_direccion,
        tienda_horario,
        tienda_sitio_web,
        tienda_zona_despacho,
        tienda_lat,
        tienda_lng,
        categorias_tienda,
        verificacion_estado,
    } = tienda;

    const esVerificada = verificacion_estado === 'aprobado';
    const esFisica = tienda_tipo === 'fisica' || tienda_tipo === 'ambas';
    const esVirtual = tienda_tipo === 'virtual' || tienda_tipo === 'ambas';
    const nombre = nombre_publico || 'Tienda sin nombre';

    const handleCtaExternalClick = useCallback(() => {
        if (!tienda_sitio_web) return;
        try {
            const url = new URL(tienda_sitio_web);
            trackEvent('tienda_cta_external_click', {
                tienda_id: id,
                tienda_tipo: tienda_tipo ?? 'unknown',
                destino: url.hostname,
            });
        } catch {
            // URL inválida — registrar sin hostname.
            trackEvent('tienda_cta_external_click', {
                tienda_id: id,
                tienda_tipo: tienda_tipo ?? 'unknown',
                destino: 'invalid_url',
            });
        }
    }, [id, tienda_sitio_web, tienda_tipo]);

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <header className="flex items-start gap-4 pb-6 border-b border-slate-200">
                <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                    {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logo} alt={nombre} className="w-full h-full object-contain" />
                    ) : (
                        <Store size={40} className="text-slate-400" />
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <h1 className="text-2xl font-bold text-slate-900 truncate">{nombre}</h1>
                    <div className="flex flex-wrap gap-2 mt-2">
                        {esFisica && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                                <MapPin size={12} /> Local físico
                            </span>
                        )}
                        {esVirtual && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                                <Globe size={12} /> Online
                            </span>
                        )}
                        {esVerificada && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                <ShieldCheck size={12} /> Verificada
                            </span>
                        )}
                    </div>
                </div>
            </header>

            {/* Bio */}
            {bio && (
                <section className="py-6 border-b border-slate-200">
                    <h2 className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-2">Sobre esta tienda</h2>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line">{bio}</p>
                </section>
            )}

            {/* Grid principal */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 py-6">
                {/* Columna izquierda — física */}
                {esFisica && (
                    <section className="space-y-4">
                        <h2 className="text-xs font-medium text-slate-500 uppercase tracking-widest">Local físico</h2>
                        {(tienda_direccion || comuna) && (
                            <div className="flex items-start gap-2 text-sm">
                                <MapPin size={16} className="text-slate-500 mt-0.5" />
                                <div>
                                    {tienda_direccion && <p className="text-slate-900 font-medium">{tienda_direccion}</p>}
                                    {comuna && <p className="text-slate-600">{comuna}</p>}
                                </div>
                            </div>
                        )}
                        {tienda_horario && (
                            <div className="flex items-start gap-2">
                                <Clock size={16} className="text-slate-500 mt-0.5" />
                                <div className="flex-1">
                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-1">Horario</p>
                                    {renderHorario(tienda_horario)}
                                </div>
                            </div>
                        )}
                        {/* Mapa — placeholder; PR E agrega Leaflet inline con tienda_lat/lng. */}
                        {tienda_lat && tienda_lng && (
                            <div className="h-48 bg-slate-100 rounded-xl flex items-center justify-center text-sm text-slate-500">
                                <MapPin size={20} className="mr-2" /> Mapa ({tienda_lat.toFixed(4)}, {tienda_lng.toFixed(4)})
                            </div>
                        )}
                    </section>
                )}

                {/* Columna derecha — virtual */}
                {esVirtual && (
                    <section className="space-y-4">
                        <h2 className="text-xs font-medium text-slate-500 uppercase tracking-widest">Tienda online</h2>

                        {tienda_zona_despacho && tienda_zona_despacho.length > 0 && (
                            <div className="flex items-start gap-2 text-sm">
                                <Truck size={16} className="text-slate-500 mt-0.5" />
                                <div>
                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-1">Zona de despacho</p>
                                    <p className="text-slate-900">
                                        {tienda_zona_despacho.join(', ')}
                                    </p>
                                </div>
                            </div>
                        )}

                        {tienda_sitio_web && (
                            <a
                                href={tienda_sitio_web}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={handleCtaExternalClick}
                                className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-accent-600 text-white font-semibold text-sm hover:bg-accent-700 transition-colors"
                            >
                                Visitar sitio web <ExternalLink size={16} />
                            </a>
                        )}
                    </section>
                )}
            </div>

            {/* Categorías */}
            {categorias_tienda && categorias_tienda.length > 0 && (
                <section className="py-6 border-t border-slate-200">
                    <h2 className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-3">Qué vende</h2>
                    <div className="flex flex-wrap gap-2">
                        {categorias_tienda.map(cat => (
                            <span
                                key={cat.slug}
                                className="inline-block rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700"
                            >
                                {cat.nombre}
                            </span>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
