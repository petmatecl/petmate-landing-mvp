import Link from 'next/link';
import { Store, MapPin, Globe, Truck, ShieldCheck } from 'lucide-react';
import type { TiendaData } from '../../lib/types/tienda';

// Sprint TIENDAS opción A PR B (2026-12-01). Card de tienda para /explorar
// — separa del ServiceCard porque:
//   - No tiene "precio desde" (tienda no vende por unidad de servicio).
//   - Muestra dirección (fisica) o zona de despacho (virtual) o ambas.
//   - CTA primario es "Ver tienda" (ficha) + CTA secundario "Visitar sitio"
//     cuando hay `tienda_sitio_web` (externa).
//
// Props: TiendaData (mockable). Cero fetch BD — el caller (en /explorar
// futuro) resuelve con fetch separado al cron de tiendas.
//
// Decisión UX: la tarjeta visualmente distinta al ServiceCard — icon Store
// en header + chips de tipo (física/virtual/ambas) + zona despacho como
// chip-row scrolleable.

interface Props {
    tienda: TiendaData;
    onClick?: () => void;
    // Link habilitado al /proveedor/<id> cuando tipo_entidad='tienda' (post PR E).
    showLink?: boolean;
}

export default function TiendaCard({ tienda, onClick, showLink = true }: Props) {
    const {
        id,
        nombre_publico,
        logo,
        comuna,
        tienda_tipo,
        tienda_direccion,
        tienda_zona_despacho,
        tienda_sitio_web,
        categorias_tienda,
        verificacion_estado,
    } = tienda;

    const esVerificada = verificacion_estado === 'aprobado';
    const esFisica = tienda_tipo === 'fisica' || tienda_tipo === 'ambas';
    const esVirtual = tienda_tipo === 'virtual' || tienda_tipo === 'ambas';

    const nombre = nombre_publico || 'Tienda sin nombre';
    const CardTag = showLink ? Link : 'div';
    const linkProps = showLink ? { href: `/proveedor/${id}` } : {};

    return (
        <CardTag
            {...(linkProps as any)}
            onClick={onClick}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white hover:border-accent-300 hover:shadow-md transition-all"
        >
            {/* Header con logo + tipo badge */}
            <div className="relative h-32 bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center overflow-hidden">
                {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={logo}
                        alt={nombre}
                        className="w-20 h-20 object-contain"
                    />
                ) : (
                    <Store size={48} className="text-slate-400" />
                )}
                <div className="absolute top-2 right-2 flex gap-1">
                    {esVerificada && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                            <ShieldCheck size={10} /> Verificada
                        </span>
                    )}
                </div>
            </div>

            {/* Body */}
            <div className="flex-1 flex flex-col p-4 gap-2">
                <h3 className="text-base font-semibold text-slate-900 line-clamp-1">
                    {nombre}
                </h3>

                {/* Tipo badges */}
                <div className="flex flex-wrap gap-1">
                    {esFisica && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                            <MapPin size={10} /> Local físico
                        </span>
                    )}
                    {esVirtual && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 border border-violet-200 px-2 py-0.5 text-[11px] font-medium text-violet-700">
                            <Globe size={10} /> Online
                        </span>
                    )}
                </div>

                {/* Ubicación */}
                {esFisica && (tienda_direccion || comuna) && (
                    <p className="text-xs text-slate-500 line-clamp-2 flex items-start gap-1">
                        <MapPin size={12} className="mt-0.5 shrink-0" />
                        {tienda_direccion || comuna}
                    </p>
                )}

                {/* Zona de despacho — solo si virtual o ambas */}
                {esVirtual && tienda_zona_despacho && tienda_zona_despacho.length > 0 && (
                    <div className="flex items-start gap-1 text-xs text-slate-500">
                        <Truck size={12} className="mt-0.5 shrink-0" />
                        <span className="line-clamp-2">
                            Despacho en: {tienda_zona_despacho.slice(0, 3).join(', ')}
                            {tienda_zona_despacho.length > 3 && ` +${tienda_zona_despacho.length - 3}`}
                        </span>
                    </div>
                )}

                {/* Categorías */}
                {categorias_tienda && categorias_tienda.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-auto pt-2 border-t border-slate-100">
                        {categorias_tienda.slice(0, 3).map(cat => (
                            <span
                                key={cat.slug}
                                className="inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                            >
                                {cat.nombre}
                            </span>
                        ))}
                    </div>
                )}

                {/* CTA secundario: sitio web si está disponible */}
                {esVirtual && tienda_sitio_web && (
                    <p className="text-[11px] text-accent-700 font-medium mt-1 line-clamp-1">
                        Visita el sitio web →
                    </p>
                )}
            </div>
        </CardTag>
    );
}
