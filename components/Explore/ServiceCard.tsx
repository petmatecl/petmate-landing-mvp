import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { isPreOptimizedHost } from '../../lib/imageOptimizer';
import {
    ShieldCheck, Star, Sparkles, CalendarCheck,
    Home, Sun, PawPrint, Scissors, Truck, Stethoscope, Dumbbell,
    BrainCircuit, Camera, Palette, Flower2, LayoutGrid, type LucideIcon,
} from 'lucide-react';
import VisitCounter from '../Shared/VisitCounter';
import FavoritoButton from '../Shared/FavoritoButton';
import { getCampoMeta } from '../../lib/camposPorCategoria';
import { colorsForSlug } from './CategorySlider';

// Sprint prim-serv-b bloqueante PO 2026-12-04 — reemplazo del fallback
// Pexels (retrato de persona) por SVG con color categoría + ícono grande
// cuando no hay fotos ni foto_perfil del proveedor. Eliminación del fallback
// de archivo que exponía rostros de personas reales en fichas vacías.
const SLUG_ICONS_FALLBACK: Record<string, LucideIcon> = {
    cuidado: Home,
    guarderia: Sun,
    paseos: PawPrint,
    peluqueria: Scissors,
    traslado: Truck,
    veterinario: Stethoscope,
    adiestramiento: Dumbbell,
    etologia: BrainCircuit,
    fotografia: Camera,
    retratos: Palette,
    'servicios-funerarios': Flower2,
};
const SLUG_FALLBACK_COLORS: Record<string, string> = {
    cuidado: 'bg-accent-100 text-accent-700',
    paseos: 'bg-pink-100 text-pink-700',
    peluqueria: 'bg-purple-100 text-purple-700',
    adiestramiento: 'bg-amber-100 text-amber-700',
    veterinario: 'bg-blue-100 text-blue-700',
    guarderia: 'bg-orange-100 text-orange-700',
    etologia: 'bg-indigo-100 text-indigo-700',
    fotografia: 'bg-rose-100 text-rose-700',
    retratos: 'bg-fuchsia-100 text-fuchsia-700',
    traslado: 'bg-teal-100 text-teal-700',
    'servicios-funerarios': 'bg-slate-200 text-slate-700',
};
const SLUG_FALLBACK_FALLBACK = 'bg-slate-100 text-slate-500';

export interface ServiceResult {
    servicio_id: string;
    titulo: string;
    descripcion: string;
    precio_desde: number;
    precio_hasta: number;
    unidad_precio: string;
    fotos: string[];
    categoria_nombre: string;
    categoria_slug: string;
    categoria_icono: string;
    proveedor_id: string;
    proveedor_nombre: string;
    proveedor_foto: string;
    proveedor_comuna: string;
    destacado: boolean;
    rating_promedio: number;
    total_evaluaciones: number;
    acepta_perros?: boolean;
    acepta_gatos?: boolean;
    acepta_otras?: boolean;
    proveedor_updated_at?: string;
    proveedor_lat?: number | null;
    proveedor_lng?: number | null;
    proveedor_verificado?: boolean;
    proveedor_primera_ayuda?: boolean;
    proveedor_perfil_completo?: boolean;
    proveedor_es_ejemplo?: boolean;
    /**
     * PR1 sprint PRODUCTO-1 (2026-07-31): flag "reserva online" — servicio
     * con F1 (duracion_min) o F2 (capacidad_estadia + min_noches) activa
     * Y `agendamiento_habilitado=true`. Calculado server-side por el RPC
     * `buscar_servicios` (columna nueva del RETURNS TABLE); para la ruta
     * join de `pages/index.tsx`, calculado en el mapper con los mismos
     * semáforos. Opcional para no romper callers previos que aún no lo
     * pasan (se renderiza el badge solo cuando viene `true`).
     */
    tiene_agenda_activa?: boolean;
    visitas_total?: number;
    visitas_mes?: number;
    favoritos_total?: number;
    /**
     * Detalles jsonb del servicio. Sprint 4 Fase 2: lo usamos para renderizar
     * un preview de chips de `inclusiones` debajo de la card. Opcional porque
     * los services que vienen de `buscar_servicios` (mapper RPC) no lo
     * incluyen — solo los fetches directos (ej. ficha del proveedor) lo
     * pasan. Si esta ausente, la seccion de chips no se renderiza.
     */
    detalles?: Record<string, any>;
}

interface Props {
    service: ServiceResult;
    /**
     * Sprint lh-lcp-explorar (2026-11-27) — AUDIT-LH Fix 2. Las primeras
     * cards above-the-fold de /explorar deberían pasar priority=true para
     * que next/Image emita `<link rel="preload" as="image">` → el LCP
     * resource se descubre temprano y el browser lo trae en paralelo al
     * HTML. Audit mostró LCP 6.3-7.3s en /explorar (rojo); objetivo <2.5s.
     * El caller decide qué índice marca priority según layout.
     */
    priority?: boolean;
}

/**
 * Sprint CARDS-MOVIL (2026-12-10) — card de servicio para viewports
 * <640px (< sm). Reset visual: sin caja (border/bg/padding), foto
 * cuadrada con esquinas redondeadas, solo corazón arriba-derecha
 * sobre la foto (sin chip de categoría ni rating sobre imagen), 4
 * ítems de texto debajo de la foto (título 2 líneas, categoría·comuna
 * en gris, precio "Desde", estrella+nota o "Nuevo"). Avatar + nombre
 * + vistas del proveedor VAN FUERA del área clickeable, debajo de la
 * tarjeta, por decisión PO. Los trust badges + chips de inclusiones
 * del desktop NO se renderizan acá — el detalle vive al entrar.
 */
function MobileServiceCard({ service }: Props) {
    const coverImage = service.fotos?.[0] || service.proveedor_foto || null;
    const FallbackIcon = SLUG_ICONS_FALLBACK[service.categoria_slug] ?? LayoutGrid;
    const fallbackColors = SLUG_FALLBACK_COLORS[service.categoria_slug] ?? SLUG_FALLBACK_FALLBACK;
    const hasReviews = (service.total_evaluaciones ?? 0) > 0;

    return (
        <div className="flex flex-col">
            <Link
                href={`/servicio/${service.servicio_id}`}
                className="group block"
            >
                {/* Foto cuadrada con esquinas redondeadas. Si no hay foto,
                    fondo de color por categoría + ícono grande. */}
                <div className={`relative aspect-square w-full overflow-hidden rounded-xl ${coverImage ? 'bg-slate-100' : fallbackColors}`}>
                    {coverImage ? (
                        <Image
                            src={coverImage}
                            alt={service.titulo}
                            fill
                            sizes="(max-width: 640px) 50vw, 33vw"
                            unoptimized={isPreOptimizedHost(coverImage)}
                            className="object-cover"
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                            <FallbackIcon size={48} strokeWidth={1.5} />
                        </div>
                    )}

                    {/* Única superposición sobre la foto: corazón favorito
                        arriba-derecha. NO va la etiqueta de categoría ni el
                        chip de rating acá (decisión PO CARDS-MOVIL). */}
                    <div className="absolute top-2 right-2 z-10 bg-white/90 rounded-full shadow-sm">
                        <FavoritoButton
                            entidad_tipo="servicio"
                            entidad_id={service.servicio_id}
                            contador_inicial={service.favoritos_total ?? 0}
                            es_ejemplo={!!service.proveedor_es_ejemplo}
                            variant="icon"
                        />
                    </div>
                </div>

                {/* 4 ítems de texto debajo de la foto. "mayúscula inicial solo
                    visual" = `first-letter:uppercase` CSS pseudo (no muta la
                    string). line-clamp-2 permite hasta 2 líneas. */}
                <div className="pt-2 space-y-0.5">
                    <h2
                        title={service.titulo}
                        className="text-sm font-medium text-slate-900 leading-snug line-clamp-2 first-letter:uppercase group-hover:text-accent-600 transition-colors"
                    >
                        {service.titulo}
                    </h2>
                    <p className="text-xs text-slate-500 truncate">
                        {service.categoria_nombre} · {service.proveedor_comuna}
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                        Desde ${service.precio_desde?.toLocaleString('es-CL')}
                        <span className="text-xs font-normal text-slate-500"> / {service.unidad_precio}</span>
                    </p>
                    {hasReviews ? (
                        <p className="text-xs text-slate-700 flex items-center gap-1">
                            <Star size={12} className="fill-amber-400 text-amber-400 shrink-0" aria-hidden="true" />
                            {Number(service.rating_promedio).toFixed(1)}
                            <span className="text-slate-500 font-normal">({service.total_evaluaciones})</span>
                        </p>
                    ) : (
                        <p className="text-xs text-slate-500">Nuevo</p>
                    )}
                </div>
            </Link>

            {/* FUERA de la tarjeta (por diseño PO): avatar + nombre
                truncado + contador de vistas. Esto NO es parte del Link
                clickeable del servicio — permite al usuario ver autor
                sin invadir visualmente el área de la card. El avatar
                usa <svg> fallback para la ausencia de foto, mismo patrón
                que el DesktopServiceCard. */}
            <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-500">
                <div className="w-5 h-5 rounded-full overflow-hidden bg-slate-200 shrink-0">
                    {service.proveedor_foto ? (
                        <Image
                            src={service.proveedor_foto}
                            alt={service.proveedor_nombre}
                            width={20}
                            height={20}
                            unoptimized={isPreOptimizedHost(service.proveedor_foto)}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <svg className="w-full h-full text-slate-500 p-0.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                    )}
                </div>
                <span className="truncate flex-1" title={service.proveedor_nombre}>
                    {service.proveedor_nombre}
                </span>
                {(service.visitas_mes ?? 0) > 0 && (
                    <VisitCounter
                        total={service.visitas_total ?? 0}
                        mes={service.visitas_mes ?? 0}
                        variant="compact"
                    />
                )}
            </div>
        </div>
    );
}

/**
 * Versión canónica desktop/tablet (≥640px). Diseño en caja con border,
 * sombra, badges flotantes sobre la imagen (categoría, rating) y
 * contenido en padding con trust badges + chips de inclusiones. Sin
 * cambios estructurales desde el sprint SLIDER-ESTILO iter 2
 * (2026-12-02); CARDS-MOVIL solo agregó el wrapper responsive.
 */
function DesktopServiceCard({ service, priority = false }: Props) {
    const coverImage = service.fotos?.[0] || service.proveedor_foto || null;
    const FallbackIcon = SLUG_ICONS_FALLBACK[service.categoria_slug] ?? LayoutGrid;
    const fallbackColors = SLUG_FALLBACK_COLORS[service.categoria_slug] ?? SLUG_FALLBACK_FALLBACK;

    return (
        <Link
            href={`/servicio/${service.servicio_id}`}
            className="group block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-300 relative flex flex-col h-full"
        >
            {/* Etiqueta Destacado — debajo de la categoría */}
            {service.destacado && (
                <div className="absolute top-12 left-3 z-10 bg-amber-400 text-amber-900 text-[10px] font-medium px-2.5 py-1 rounded-full uppercase tracking-widest flex items-center gap-1 shadow-sm">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                    Destacado
                </div>
            )}

            {/* Botón Guardar Favorito (overlay) */}
            <div className="absolute top-3 right-3 z-20 bg-white/90 rounded-full shadow-sm">
                <FavoritoButton
                    entidad_tipo="servicio"
                    entidad_id={service.servicio_id}
                    contador_inicial={service.favoritos_total ?? 0}
                    es_ejemplo={!!service.proveedor_es_ejemplo}
                    variant="icon"
                />
            </div>

            {/* Imagen Principal — Sprint perf-ficha (2026-11-12): next/image
                para WebP + srcset. Sprint prim-serv-b bloqueante PO 2026-12-04:
                cuando no hay foto propia ni foto_perfil, fallback a div con
                color categoría + ícono grande (NO imagen de archivo). */}
            <div className={`relative aspect-[4/3] w-full overflow-hidden ${coverImage ? 'bg-slate-100' : fallbackColors}`}>
                {coverImage ? (
                    <Image
                        src={coverImage}
                        alt={service.titulo}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        unoptimized={isPreOptimizedHost(coverImage)}
                        priority={priority}
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                        <FallbackIcon size={80} strokeWidth={1.5} />
                    </div>
                )}

                {/* Badge de Categoría Base — sprint SLIDER-ESTILO iter 2
                    (2026-12-02): aplica el mismo mapa de colores del
                    CategorySlider con variant B (fondo suave + texto -900).
                    El pill queda ligado visualmente al tile del slider. */}
                {(() => {
                    const pillColors = colorsForSlug(service.categoria_slug);
                    return (
                        <div className={`absolute top-3 left-3 z-10 ${pillColors.bgSuave} ${pillColors.textSuave} backdrop-blur-sm text-xs font-semibold px-3 py-1.5 rounded-full shadow-sm`}>
                            {service.categoria_nombre}
                        </div>
                    );
                })()}

                {/* Rating overlay (bottom-left) — con reseñas: estrella filled
                    amber-400 + rating decimal + contador. Sin reseñas: estrella
                    outline slate-400 + texto "Sin reseñas". Chip bg-white/90 aisla
                    contraste sobre imagen impredecible. Eje izquierdo (info)
                    espeja a la categoria arriba; el derecho queda para acciones
                    (corazon favorito). */}
                {service.total_evaluaciones > 0 ? (
                    <div className="absolute bottom-3 left-3 z-10 bg-white/90 backdrop-blur-sm shadow-sm px-2.5 py-1 rounded-full flex items-center gap-1 text-slate-900 text-xs font-semibold">
                        <Star size={12} className="fill-amber-400 text-amber-400" />
                        {Number(service.rating_promedio).toFixed(1)}
                        <span className="text-slate-500 font-normal">({service.total_evaluaciones})</span>
                    </div>
                ) : (
                    <div className="absolute bottom-3 left-3 z-10 bg-white/90 backdrop-blur-sm shadow-sm px-2.5 py-1 rounded-full flex items-center gap-1 text-slate-500 text-xs font-medium">
                        <Star size={12} className="text-slate-500" />
                        Sin reseñas
                    </div>
                )}
            </div>

            {/* Contenido Card */}
            <div className="p-5 flex flex-col flex-grow">

                {/* Titulo — el rating se movio al overlay bottom-left de la imagen.
                    line-clamp-2: corta con "..." en la 3ra linea. min-h-[2.5em]:
                    reserva altura de 2 lineas (2 x 1.25 line-height del leading-tight)
                    para alinear proveedor/precio verticalmente entre cards vecinas
                    del grid, aunque un titulo sea de 1 linea y otro de 2. */}
                <h2 title={service.titulo} className="font-semibold text-lg leading-tight text-slate-900 group-hover:text-accent-600 transition-colors line-clamp-2 min-h-[2.5em] mb-2">
                    {service.titulo}
                </h2>

                {/* Proveedor info (Footer de texto) */}
                <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-200 shrink-0">
                        {service.proveedor_foto ? (
                            <Image
                                src={service.proveedor_foto}
                                alt={service.proveedor_nombre}
                                width={24}
                                height={24}
                                unoptimized={isPreOptimizedHost(service.proveedor_foto)}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <svg className="w-full h-full text-slate-500 p-1" fill="currentColor" viewBox="0 0 24 24"><path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                        )}
                    </div>
                    <p title={`${service.proveedor_nombre} • ${service.proveedor_comuna}`} className="text-sm text-slate-500 truncate">
                        {service.proveedor_nombre} <span className="text-slate-300 mx-1">•</span> {service.proveedor_comuna}
                    </p>
                    {service.proveedor_updated_at && (
                        Date.now() - new Date(service.proveedor_updated_at).getTime() < 7 * 24 * 60 * 60 * 1000
                    ) && (
                            <span className="flex items-center gap-1 shrink-0 ml-auto">
                                <span className="w-2 h-2 rounded-full bg-accent-600 inline-block" />
                                <span className="text-xs text-accent-700">Activo</span>
                            </span>
                        )}
                </div>

                {/* Visitas del mes (compact, solo si > 0) */}
                {(service.visitas_mes ?? 0) > 0 && (
                    <div className="flex justify-end mb-2">
                        <VisitCounter total={service.visitas_total ?? 0} mes={service.visitas_mes ?? 0} variant="compact" />
                    </div>
                )}

                {/* Trust badges: EJEMPLO + Verificado + Reserva online (PR1
                    sprint PRODUCTO-1). "Reserva online" indica que el servicio
                    tiene agenda F1/F2 activa — el tutor puede reservar sin
                    esperar respuesta del proveedor. Se posiciona junto a los
                    otros trust badges por semántica (marca calidad operativa)
                    pero sin robar jerarquía al precio. Fallback <div mb-3 />
                    preserva el spacing cuando ningún badge aplica. */}
                {(service.proveedor_es_ejemplo || service.proveedor_verificado || service.tiene_agenda_activa) ? (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                        {service.proveedor_es_ejemplo && (
                            <span
                                title="Este es un proveedor de ejemplo, no real. Regístrate para publicar tu servicio."
                                className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[11px] font-medium uppercase tracking-widest"
                            >
                                <Sparkles size={10} aria-hidden="true" /> EJEMPLO
                            </span>
                        )}
                        {service.proveedor_verificado && (
                            <span className="flex items-center gap-1 px-2 py-0.5 bg-accent-50 text-accent-800 rounded-full text-[11px] font-medium">
                                <ShieldCheck size={10} /> Verificado
                            </span>
                        )}
                        {service.tiene_agenda_activa && (
                            <span
                                title="Este servicio tiene agenda en línea — puedes reservar directamente sin esperar respuesta."
                                className="flex items-center gap-1 px-2 py-0.5 bg-accent-50 text-accent-800 rounded-full text-[11px] font-medium"
                            >
                                <CalendarCheck size={10} aria-hidden="true" /> Reserva online
                            </span>
                        )}
                    </div>
                ) : <div className="mb-3" />}

                {/* Preview de inclusiones (Sprint 4 Fase 2 Commit C). Max 3
                    chips + "+N más" para mantener la card compacta. Solo se
                    renderiza si el caller pasa `detalles.inclusiones` — los
                    fetches del RPC `buscar_servicios` no incluyen `detalles`
                    asi que en /explorar no aparece (acceptable; el detalle
                    completo se ve al entrar al servicio). */}
                {Array.isArray(service.detalles?.inclusiones) && service.detalles.inclusiones.length > 0 && (() => {
                    const slugs: string[] = service.detalles.inclusiones;
                    const campo = getCampoMeta(service.categoria_slug, 'inclusiones');
                    const labels = slugs.map(slug => campo?.opciones?.find(o => String(o.value) === String(slug))?.label ?? slug);
                    const visibles = labels.slice(0, 3);
                    const extra = labels.length - visibles.length;
                    return (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                            {visibles.map((label, i) => (
                                <span key={i} className="bg-accent-50 text-accent-800 text-[11px] font-medium px-2 py-0.5 rounded-full border border-accent-100">
                                    {label}
                                </span>
                            ))}
                            {extra > 0 && (
                                <span className="text-[11px] text-slate-500 font-medium px-2 py-0.5">
                                    +{extra} más
                                </span>
                            )}
                        </div>
                    );
                })()}

                <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex flex-col">
                        <span className="text-xs text-slate-500 font-medium uppercase tracking-wide">Precio desde</span>
                        <p className="font-semibold text-slate-900 text-lg">
                            ${service.precio_desde?.toLocaleString('es-CL')} <span className="text-sm font-normal text-slate-500">/ {service.unidad_precio}</span>
                        </p>
                    </div>
                </div>
            </div>

        </Link>
    );
}

/**
 * Sprint CARDS-MOVIL (2026-12-10) — switch responsive entre la variante
 * móvil y la desktop por media query Tailwind. Doble DOM render acotado:
 * `sm:hidden` oculta el móvil al cruzar 640px; `hidden sm:block` al
 * revés. Trade-off aceptado por decisión PO: simplicidad + diseño fully
 * distinto (no CSS-only) + sin viewport JS prop drill. Cada variante
 * mantiene su propio `<Link>` dentro — ambos apuntan al mismo
 * `/servicio/{id}`, sin duplicar navegación.
 */
export default function ServiceCard(props: Props) {
    return (
        <>
            <div className="sm:hidden">
                <MobileServiceCard {...props} />
            </div>
            <div className="hidden sm:block h-full">
                <DesktopServiceCard {...props} />
            </div>
        </>
    );
}
