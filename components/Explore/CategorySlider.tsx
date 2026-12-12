import { useRef, useState, useEffect, useCallback } from 'react';
import {
    ChevronLeft, ChevronRight, LayoutGrid, Home, Sun, PawPrint,
    Scissors, Truck, Stethoscope, Dumbbell, Camera, Palette,
    Flower2, MapPin, Store, BrainCircuit, Check,
    type LucideIcon,
} from 'lucide-react';

// Sprint SLIDER-CATEGORIAS (2026-12-01). Fila horizontal de categorías para
// /explorar (mobile) y home (vitrina). `variant`:
//   - 'filtro'  → chip compacto (icon 16px izquierda + label a derecha).
//     Usado en /explorar mobile (reemplaza al sidebar oculto).
//   - 'vitrina' → tile grande (icon 28px arriba + label abajo, más aire).
//     Usado en home debajo del hero, filtro in-place de servicios.
//
// Mobile swipe horizontal con última categoría cortada; desktop con flechas.
// Primera opción "Todas" (slug=null). Nuevas categorías aparecen automático
// al activarse en `categorias_servicio` (ej. Tiendas futura).
//
// Iconos distintos por slug — sprint SLIDER-CATEGORIAS revisión PO
// 2026-12-01: hoy "Todas" + "etologia" compartían fallback Grid2x2. Fix:
// "Todas" → LayoutGrid (grid genérico), etologia → BrainCircuit (conducta).

// Mismo mapa que SidebarFiltros.tsx — mantenido por simetría visual.
const SLUG_ICONS: Record<string, LucideIcon> = {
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
    tiendas: Store,
    // Aliases backwards-compat con servicios legacy.
    hospedaje: Home,
    domicilio: MapPin,
};

// Sprint slider-b (2026-12-10) — PO opción (b): círculos con foto
// verificada (del banco de fotos propias aterrizado en #329 home-mov-cats,
// public/categorias/*.webp). Cada entrada aquí es una foto curada del
// equipo (fuente en public/categorias/CREDITS.md). Slugs sin foto propia
// siguen con el círculo de color + Lucide icon (fallback consistente).
const SLUG_PHOTOS: Record<string, string> = {
    cuidado: '/categorias/cuidado.webp',
    fotografia: '/categorias/fotografia.webp',
    guarderia: '/categorias/guarderia.webp',
    paseos: '/categorias/paseos.webp',
    peluqueria: '/categorias/peluqueria.webp',
    traslado: '/categorias/traslado.webp',
    veterinario: '/categorias/veterinario.webp',
    // Sprint #344 slider-b iter 2 (2026-12-11) — PO GO 3 fotos Pexels:
    // Adiestramiento (Helena Lopes), Retratos (Ixchel Aguilar),
    // Funerarios (levsi). Etología sin candidato que cumpla "profesional
    // observando con calma" sin ser stock-genérico → mantiene ícono.
    adiestramiento: '/categorias/adiestramiento.webp',
    retratos: '/categorias/retratos.webp',
    'servicios-funerarios': '/categorias/funerarios.webp',
    // Aliases legacy consistentes con SLUG_ICONS.
    hospedaje: '/categorias/cuidado.webp',
    domicilio: '/categorias/veterinario.webp',
};

// Sprint SLIDER-ESTILO iter 3 variante C (2026-12-03). Feedback PO sobre
// variante B (iter 2 con bg sólido color vivo): "demasiado colorida",
// "regla de vecinos no se cumplió" (3 anaranjados seguidos). Rediseño:
//
// DEFAULT: tile con fondo suave (familia-50), ícono blanco en círculo
// familia-500/600, nombre en familia-800. Unifica todos los textos en
// tono oscuro — cero mezcla blanco/oscuro entre tiles.
// ELEGIDO: borde familia-500/600 + fondo un punto más intenso
// (familia-100) + check familia-500/600.
// 'Todas' en deep (azul marca) tanto default como elegido (utilitario).
// 'Servicios funerarios' en slate (sobrio, no colorido) por la semántica.
//
// 6 FAMILIAS que armonizan con la marca (accent, sky, violet, orange,
// pink, teal) + deep para 'todas' y slate para funerarios. Repetición
// con separación (regla de vecinos): dos categorías con la misma familia
// NUNCA son vecinas en el orden del home — verificado sobre la captura
// del preview, no solo sobre el mapa.
//
// Orden canónico del home (lista `sliderCategorias` desde getStaticProps):
//   1. Todas               → deep (azul marca)
//   2. Cuidado y Hospedaje → accent (verde pawnecta)
//   3. Paseo de Perros     → pink
//   4. Peluquería Can/Fel  → teal
//   5. Veterinario Dom.    → violet
//   6. Adiestramiento      → orange
//   7. Guardería Diurna    → sky
//   8. Fotografía Masc.    → pink (distancia 5 vs #3 ✓)
//   9. Traslado            → teal (distancia 5 vs #4 ✓)
//  10. Retratos Masc.      → violet (distancia 5 vs #5 ✓)
//  11. Servicios funerarios → slate (sobrio)
//
// Shape expuesto por SLUG_COLORS (retrocompatible con callers de iter 2):
//   - `bg` + `text` + `icon`: el pill de ServiceCard en /explorar + home
//     sigue consumiendo esto (los 3 campos ahora apuntan al estilo suave
//     — versión suave del mismo color, pedido PO: "etiqueta en tarjetas
//     de servicio: versión suave del mismo color").
//   - `bgSuave` + `textSuave`: mantenido idéntico por compat. Conceptualmente
//     equivalente a `bg`/`text` nuevo — ambos sirven del mismo diseño
//     "suave" ahora que iter 3 unificó.
//   - `iconCircle`: tono vivo 500/600 usado como fondo del círculo del
//     ícono (ícono blanco encima). Nuevo.
//   - `border`: tono 500/600 usado para el borde del tile elegido. Nuevo.
//   - `textDeep`: tono 800 usado para el texto del nombre del tile. Nuevo.
export const SLUG_COLORS: Record<string, {
    bg: string; text: string; icon: string;
    bgSuave: string; textSuave: string;
    iconCircle: string; border: string; textDeep: string; ring: string;
}> = {
    todas: {
        bg: 'bg-deep-100', text: 'text-deep-900', icon: 'text-deep-900',
        bgSuave: 'bg-deep-50', textSuave: 'text-deep-900',
        iconCircle: 'bg-deep-900', border: 'border-deep-900', textDeep: 'text-deep-900', ring: 'ring-deep-900',
    },
    cuidado: {
        bg: 'bg-accent-100', text: 'text-accent-900', icon: 'text-accent-900',
        bgSuave: 'bg-accent-50', textSuave: 'text-accent-900',
        iconCircle: 'bg-accent-600', border: 'border-accent-600', textDeep: 'text-accent-800', ring: 'ring-accent-600',
    },
    paseos: {
        bg: 'bg-pink-100', text: 'text-pink-900', icon: 'text-pink-900',
        bgSuave: 'bg-pink-50', textSuave: 'text-pink-900',
        // Sprint slider-stl v3.1 — pink-500 blanco era 3.1:1 (pasa mínimo
        // pero sin margen); pink-600 sube a 3.9:1 holgado.
        iconCircle: 'bg-pink-600', border: 'border-pink-600', textDeep: 'text-pink-800', ring: 'ring-pink-600',
    },
    peluqueria: {
        bg: 'bg-teal-100', text: 'text-teal-900', icon: 'text-teal-900',
        bgSuave: 'bg-teal-50', textSuave: 'text-teal-900',
        iconCircle: 'bg-teal-600', border: 'border-teal-600', textDeep: 'text-teal-800', ring: 'ring-teal-600',
    },
    veterinario: {
        bg: 'bg-violet-100', text: 'text-violet-900', icon: 'text-violet-900',
        bgSuave: 'bg-violet-50', textSuave: 'text-violet-900',
        iconCircle: 'bg-violet-600', border: 'border-violet-600', textDeep: 'text-violet-800', ring: 'ring-violet-600',
    },
    adiestramiento: {
        bg: 'bg-orange-100', text: 'text-orange-900', icon: 'text-orange-900',
        bgSuave: 'bg-orange-50', textSuave: 'text-orange-900',
        // Sprint slider-stl v3.1 (2026-12-03) — subido de orange-500 (2.8:1
        // contra blanco, ⚠ bajo AA 3:1) a orange-600 (3.4:1 ✓) por pedido PO.
        iconCircle: 'bg-orange-600', border: 'border-orange-600', textDeep: 'text-orange-800', ring: 'ring-orange-600',
    },
    guarderia: {
        bg: 'bg-sky-100', text: 'text-sky-900', icon: 'text-sky-900',
        bgSuave: 'bg-sky-50', textSuave: 'text-sky-900',
        iconCircle: 'bg-sky-600', border: 'border-sky-600', textDeep: 'text-sky-800', ring: 'ring-sky-600',
    },
    fotografia: {
        bg: 'bg-pink-100', text: 'text-pink-900', icon: 'text-pink-900',
        bgSuave: 'bg-pink-50', textSuave: 'text-pink-900',
        // Mismo bump que paseos — pink-500 → pink-600 por regla AA 3:1.
        iconCircle: 'bg-pink-600', border: 'border-pink-600', textDeep: 'text-pink-800', ring: 'ring-pink-600',
    },
    traslado: {
        bg: 'bg-teal-100', text: 'text-teal-900', icon: 'text-teal-900',
        bgSuave: 'bg-teal-50', textSuave: 'text-teal-900',
        iconCircle: 'bg-teal-600', border: 'border-teal-600', textDeep: 'text-teal-800', ring: 'ring-teal-600',
    },
    retratos: {
        bg: 'bg-violet-100', text: 'text-violet-900', icon: 'text-violet-900',
        bgSuave: 'bg-violet-50', textSuave: 'text-violet-900',
        iconCircle: 'bg-violet-600', border: 'border-violet-600', textDeep: 'text-violet-800', ring: 'ring-violet-600',
    },
    'servicios-funerarios': {
        bg: 'bg-slate-100', text: 'text-slate-900', icon: 'text-slate-900',
        bgSuave: 'bg-slate-50', textSuave: 'text-slate-900',
        iconCircle: 'bg-slate-700', border: 'border-slate-700', textDeep: 'text-slate-800', ring: 'ring-slate-700',
    },
    // etologia fuera del home CATEGORIES hoy (ver sprint anterior) pero
    // preservada por si entra a futuro. Reciclamos familia violet (misma
    // semántica "cognitivo/conducta").
    etologia: {
        bg: 'bg-violet-100', text: 'text-violet-900', icon: 'text-violet-900',
        bgSuave: 'bg-violet-50', textSuave: 'text-violet-900',
        iconCircle: 'bg-violet-600', border: 'border-violet-600', textDeep: 'text-violet-800', ring: 'ring-violet-600',
    },
    tiendas: {
        bg: 'bg-sky-100', text: 'text-sky-900', icon: 'text-sky-900',
        bgSuave: 'bg-sky-50', textSuave: 'text-sky-900',
        iconCircle: 'bg-sky-600', border: 'border-sky-600', textDeep: 'text-sky-800', ring: 'ring-sky-600',
    },
    // Aliases backwards-compat con slugs legacy.
    hospedaje: {
        bg: 'bg-accent-100', text: 'text-accent-900', icon: 'text-accent-900',
        bgSuave: 'bg-accent-50', textSuave: 'text-accent-900',
        iconCircle: 'bg-accent-600', border: 'border-accent-600', textDeep: 'text-accent-800', ring: 'ring-accent-600',
    },
    domicilio: {
        bg: 'bg-sky-100', text: 'text-sky-900', icon: 'text-sky-900',
        bgSuave: 'bg-sky-50', textSuave: 'text-sky-900',
        iconCircle: 'bg-sky-600', border: 'border-sky-600', textDeep: 'text-sky-800', ring: 'ring-sky-600',
    },
};

// Fallback usado cuando un slug no está en el mapa (categoría nueva aún
// no cargada en SLUG_COLORS). Slate neutro — última red de seguridad.
const COLORS_FALLBACK = {
    bg: 'bg-slate-100', text: 'text-slate-900', icon: 'text-slate-900',
    bgSuave: 'bg-slate-50', textSuave: 'text-slate-900',
    iconCircle: 'bg-slate-500', border: 'border-slate-500', textDeep: 'text-slate-800', ring: 'ring-slate-500',
};

export function colorsForSlug(slug: string | null) {
    if (slug === null) return SLUG_COLORS.todas;
    return SLUG_COLORS[slug] ?? COLORS_FALLBACK;
}

export interface SliderCategory {
    id: string;
    slug: string;
    nombre: string;
}

export type SliderVariant = 'filtro' | 'vitrina';

interface Props {
    categories: SliderCategory[];
    activeSlug: string | null;
    onSelect: (slug: string | null) => void;
    variant?: SliderVariant;
    sticky?: boolean;
    stickyTopClass?: string;
    ariaLabel?: string;
}

export default function CategorySlider({
    categories,
    activeSlug,
    onSelect,
    variant = 'filtro',
    sticky = false,
    stickyTopClass = 'top-16',
    ariaLabel = 'Filtrar por categoría',
}: Props) {
    const isVitrina = variant === 'vitrina';
    const scrollRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const checkScroll = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 10);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 10);
    }, []);

    useEffect(() => {
        checkScroll();
        const el = scrollRef.current;
        if (!el) return;
        el.addEventListener('scroll', checkScroll, { passive: true });
        window.addEventListener('resize', checkScroll);
        return () => {
            el.removeEventListener('scroll', checkScroll);
            window.removeEventListener('resize', checkScroll);
        };
    }, [categories, checkScroll]);

    const scrollBy = (dir: 1 | -1) => {
        const el = scrollRef.current;
        if (!el) return;
        el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' });
    };

    const containerClass = sticky
        ? `sticky ${stickyTopClass} bg-white/95 backdrop-blur border-b border-slate-100 z-20`
        : (isVitrina ? 'bg-white' : 'bg-white border-b border-slate-100');

    // Padding-right del scroll:
    //   - vitrina desktop con flecha derecha visible: 16 (padding) + 10 (flecha
    //     w-10 half) = pr-14 para que el último tile no quede tapado bajo la
    //     flecha (fix PO revisión v3 "Retratos con texto tapado").
    //   - mobile: 12 para "última tile cortada" indicando más contenido.
    const scrollContainerClass = isVitrina
        ? `flex gap-3 overflow-x-auto py-2 scroll-smooth pr-12 ${canScrollRight ? 'md:pr-14' : 'md:pr-2'} [&::-webkit-scrollbar]:hidden snap-x snap-mandatory`
        : 'flex gap-2 overflow-x-auto py-3 scroll-smooth pr-10 md:pr-0 [&::-webkit-scrollbar]:hidden';

    return (
        <div className={containerClass}>
            <div className="relative">
                {canScrollLeft && (
                    <button
                        type="button"
                        onClick={() => scrollBy(-1)}
                        aria-label="Categorías anteriores"
                        className={`hidden md:flex absolute left-2 ${isVitrina ? 'top-1/2 -translate-y-1/2' : 'top-1/2 -translate-y-1/2'} z-10 items-center justify-center w-10 h-10 rounded-full bg-white shadow-md border border-slate-200 text-slate-600 hover:text-accent-700 hover:border-accent-300 transition-colors`}
                    >
                        <ChevronLeft size={20} />
                    </button>
                )}
                {canScrollRight && (
                    <button
                        type="button"
                        onClick={() => scrollBy(1)}
                        aria-label="Más categorías"
                        className={`hidden md:flex absolute right-2 ${isVitrina ? 'top-1/2 -translate-y-1/2' : 'top-1/2 -translate-y-1/2'} z-10 items-center justify-center w-10 h-10 rounded-full bg-white shadow-md border border-slate-200 text-slate-600 hover:text-accent-700 hover:border-accent-300 transition-colors`}
                    >
                        <ChevronRight size={20} />
                    </button>
                )}

                <div
                    ref={scrollRef}
                    role="radiogroup"
                    aria-label={ariaLabel}
                    className={scrollContainerClass}
                    style={{ scrollbarWidth: 'none' }}
                >
                    <CategoryChip
                        label="Todas"
                        Icon={LayoutGrid}
                        slug={null}
                        active={activeSlug === null}
                        onClick={() => onSelect(null)}
                        variant={variant}
                    />
                    {categories.map((cat) => {
                        const Icon = SLUG_ICONS[cat.slug] ?? LayoutGrid;
                        return (
                            <CategoryChip
                                key={cat.id}
                                label={cat.nombre}
                                Icon={Icon}
                                slug={cat.slug}
                                active={cat.slug === activeSlug}
                                onClick={() => onSelect(cat.slug)}
                                variant={variant}
                            />
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

interface ChipProps {
    label: string;
    Icon: LucideIcon;
    slug: string | null;
    active: boolean;
    onClick: () => void;
    variant: SliderVariant;
}

// Sprint SLIDER-ESTILO iter 4 opción 1 (2026-12-03). Círculos de color
// SIN casilla alrededor. Nombre oscuro debajo. Elegido: anillo del color
// familia alrededor del círculo (ring-N offset).
// Feedback PO: "estilo opción 1 — círculos de color sin casilla, anillo en
// la elegida". Mantiene los tonos de contraste de v3.1 (familia-600 ícono
// blanco ≥3.4:1, nombre familia-800 ≥7:1 sobre fondo blanco de la página).
function CategoryChip({ label, Icon, slug, active, onClick, variant }: ChipProps) {
    const colors = colorsForSlug(slug);
    // Sprint slider-b (2026-12-10) — PO opción (b): si hay foto propia
    // curada para el slug, renderizar círculo con foto (object-cover) en
    // lugar del ícono Lucide. Preserva el anillo del color familia como
    // marker de "elegida". Fallback al círculo de color + ícono cuando
    // no hay foto propia (adiestramiento, etologia, retratos, etc.).
    const photoSrc = slug ? SLUG_PHOTOS[slug] : null;

    if (variant === 'vitrina') {
        return (
            <button
                type="button"
                role="radio"
                aria-checked={active}
                onClick={onClick}
                className={[
                    'relative shrink-0 snap-start flex flex-col items-center justify-start gap-2',
                    'w-24 md:w-28 pt-1 transition-all duration-150',
                    'focus:outline-none',
                    active ? 'motion-safe:scale-[1.03]' : 'motion-safe:hover:scale-[1.02]',
                ].join(' ')}
            >
                {photoSrc ? (
                    <span
                        className={[
                            'inline-flex items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-full overflow-hidden shadow-sm bg-slate-100',
                            active ? `ring-4 ring-offset-2 ${colors.ring}` : 'ring-1 ring-black/5',
                        ].join(' ')}
                        aria-hidden="true"
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={photoSrc}
                            alt=""
                            className="w-full h-full object-cover"
                            loading="lazy"
                            width={128}
                            height={128}
                        />
                    </span>
                ) : (
                    // Opción 1 (2026-12-03): círculo de color vivo SIN casilla —
                    // fallback para slugs sin foto propia aún.
                    <span
                        className={[
                            'inline-flex items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-full shadow-sm',
                            colors.iconCircle,
                            active ? `ring-4 ring-offset-2 ${colors.ring}` : 'ring-0',
                        ].join(' ')}
                        aria-hidden="true"
                    >
                        <Icon size={28} className="text-white" strokeWidth={2} />
                    </span>
                )}
                <span
                    className={[
                        'text-[11px] md:text-xs leading-tight text-center px-1 line-clamp-2',
                        colors.textDeep,
                        active ? 'font-semibold' : 'font-medium',
                    ].join(' ')}
                >
                    {label}
                </span>
            </button>
        );
    }

    // variant === 'filtro' — pill compacto (categoría chip en /explorar
    // mobile) con mismo criterio: fondo suave + ícono + texto oscuro.
    // Active distingue con borde + fondo un punto más intenso + check.
    return (
        <button
            type="button"
            role="radio"
            aria-checked={active}
            onClick={onClick}
            className={[
                'relative shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm whitespace-nowrap',
                'transition-all duration-150 border-2',
                'focus:outline-none focus-visible:ring-4 focus-visible:ring-accent-500',
                active
                    ? `${colors.bg} ${colors.textDeep} ${colors.border} font-semibold`
                    : `${colors.bgSuave} ${colors.textDeep} border-transparent font-medium hover:brightness-95`,
            ].join(' ')}
        >
            <Icon
                size={16}
                className={colors.textDeep}
                strokeWidth={active ? 2.25 : 1.75}
            />
            <span>{label}</span>
            {active && (
                <Check size={14} className={colors.textDeep} strokeWidth={2.5} aria-hidden="true" />
            )}
        </button>
    );
}
