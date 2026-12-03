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

// Sprint SLIDER-ESTILO iter 2 (2026-12-02). Paleta vivida por slug con
// tokens de marca reales de Pawnecta (accent-* verde, deep-* teal) +
// shades vivos 500/600 para que destaquen. Donde blanco no cumple AA
// sobre el fondo vivo, se cambia el texto al mismo tono *-900 (no se
// oscurece el fondo). Cero grises en las 12 posiciones.
//
// Variantes consumidas por ServiceCard (pill compacto en la tarjeta) +
// CategoryChip del slider:
//   - bg / text / icon: fondo sólido + texto blanco o *-900 según AA.
//     Usado por CategoryChip variant='vitrina'.
//   - bgSuave / textSuave: fondo claro (100) + texto oscuro (900).
//     Usado por CategoryChip variant='filtro' (label variant B) +
//     ServiceCard pill.
export const SLUG_COLORS: Record<string, { bg: string; text: string; icon: string; bgSuave: string; textSuave: string }> = {
    todas:                   { bg: 'bg-deep-900',    text: 'text-white',       icon: 'text-white',       bgSuave: 'bg-deep-50',    textSuave: 'text-deep-900' },
    adiestramiento:          { bg: 'bg-orange-500',  text: 'text-orange-900',  icon: 'text-orange-900',  bgSuave: 'bg-orange-100', textSuave: 'text-orange-900' },
    cuidado:                 { bg: 'bg-accent-600',  text: 'text-white',       icon: 'text-white',       bgSuave: 'bg-accent-100', textSuave: 'text-accent-900' },
    etologia:                { bg: 'bg-violet-600',  text: 'text-white',       icon: 'text-white',       bgSuave: 'bg-violet-100', textSuave: 'text-violet-900' },
    fotografia:              { bg: 'bg-amber-500',   text: 'text-amber-900',   icon: 'text-amber-900',   bgSuave: 'bg-amber-100',  textSuave: 'text-amber-900' },
    guarderia:               { bg: 'bg-sky-600',     text: 'text-white',       icon: 'text-white',       bgSuave: 'bg-sky-100',    textSuave: 'text-sky-900' },
    paseos:                  { bg: 'bg-pink-500',    text: 'text-pink-900',    icon: 'text-pink-900',    bgSuave: 'bg-pink-100',   textSuave: 'text-pink-900' },
    peluqueria:              { bg: 'bg-teal-500',    text: 'text-teal-900',    icon: 'text-teal-900',    bgSuave: 'bg-teal-100',   textSuave: 'text-teal-900' },
    retratos:                { bg: 'bg-orange-500',  text: 'text-orange-900',  icon: 'text-orange-900',  bgSuave: 'bg-orange-100', textSuave: 'text-orange-900' },
    'servicios-funerarios':  { bg: 'bg-indigo-500',  text: 'text-white',       icon: 'text-white',       bgSuave: 'bg-indigo-100', textSuave: 'text-indigo-900' },
    traslado:                { bg: 'bg-amber-500',   text: 'text-amber-900',   icon: 'text-amber-900',   bgSuave: 'bg-amber-100',  textSuave: 'text-amber-900' },
    veterinario:             { bg: 'bg-violet-600',  text: 'text-white',       icon: 'text-white',       bgSuave: 'bg-violet-100', textSuave: 'text-violet-900' },
    // Aliases backwards-compat con servicios legacy.
    hospedaje:               { bg: 'bg-accent-600',  text: 'text-white',       icon: 'text-white',       bgSuave: 'bg-accent-100', textSuave: 'text-accent-900' },
    domicilio:               { bg: 'bg-indigo-500',  text: 'text-white',       icon: 'text-white',       bgSuave: 'bg-indigo-100', textSuave: 'text-indigo-900' },
};

// Fallback usado cuando un slug no está en el mapa (categoría nueva aún
// no cargada en SLUG_COLORS). Slate neutro — única posición gris
// aceptada, y solo como red de seguridad fuera de las 12 canónicas.
const COLORS_FALLBACK = { bg: 'bg-slate-500', text: 'text-white', icon: 'text-white', bgSuave: 'bg-slate-100', textSuave: 'text-slate-900' };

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

// Sprint SLIDER-ESTILO iter 2 — tile color sólido por slug + Check top-right
// cuando active. Ring distinto según brillo del fondo (ring-white para
// fondos oscuros con texto blanco; ring-slate-900 para fondos claros con
// texto *-900), scale-[1.04] + motion-safe para prefers-reduced-motion.
function CategoryChip({ label, Icon, slug, active, onClick, variant }: ChipProps) {
    const colors = colorsForSlug(slug);
    // Fondos con texto blanco → ring-white. Fondos claros (texto *-900)
    // → ring-slate-900. Esto asegura contraste del ring independiente
    // del color del tile.
    const isDarkTile = colors.text === 'text-white';
    const ringActive = isDarkTile ? 'ring-white' : 'ring-slate-900';

    if (variant === 'vitrina') {
        return (
            <button
                type="button"
                role="radio"
                aria-checked={active}
                onClick={onClick}
                className={[
                    'relative shrink-0 snap-start flex flex-col items-center justify-center gap-2',
                    'w-24 md:w-28 h-24 md:h-28 rounded-2xl transition-all duration-150',
                    'focus:outline-none focus-visible:ring-4 focus-visible:ring-accent-500 focus-visible:ring-offset-2',
                    colors.bg,
                    active
                        ? `ring-2 ring-offset-2 ${ringActive} motion-safe:scale-[1.04] shadow-md`
                        : 'motion-safe:hover:scale-[1.02] hover:shadow-md',
                ].join(' ')}
            >
                {active && (
                    <span
                        className={[
                            'absolute top-1.5 right-1.5 inline-flex items-center justify-center',
                            'w-5 h-5 rounded-full',
                            isDarkTile ? 'bg-white' : 'bg-slate-900',
                        ].join(' ')}
                        aria-hidden="true"
                    >
                        <Check size={14} className={isDarkTile ? 'text-slate-900' : 'text-white'} strokeWidth={2.5} />
                    </span>
                )}
                <Icon size={28} className={colors.icon} strokeWidth={1.75} />
                <span
                    className={[
                        'text-[11px] md:text-xs leading-tight text-center px-1 line-clamp-2',
                        colors.text,
                        active ? 'font-semibold' : 'font-medium',
                    ].join(' ')}
                >
                    {label}
                </span>
            </button>
        );
    }

    // variant === 'filtro' — pill compacto con label variant B (fondo
    // suave en inactivo + sólido en active). Pensada para /explorar
    // mobile donde conviven muchos chips en fila horizontal.
    return (
        <button
            type="button"
            role="radio"
            aria-checked={active}
            onClick={onClick}
            className={[
                'relative shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm whitespace-nowrap',
                'transition-all duration-150',
                'focus:outline-none focus-visible:ring-4 focus-visible:ring-accent-500',
                active
                    ? `${colors.bg} ${colors.text} ring-2 ring-offset-1 ${ringActive} font-semibold`
                    : `${colors.bgSuave} ${colors.textSuave} font-medium hover:brightness-95`,
            ].join(' ')}
        >
            <Icon
                size={16}
                className={active ? colors.icon : colors.textSuave}
                strokeWidth={active ? 2.25 : 1.75}
            />
            <span>{label}</span>
            {active && (
                <Check size={14} className={colors.icon} strokeWidth={2.5} aria-hidden="true" />
            )}
        </button>
    );
}
