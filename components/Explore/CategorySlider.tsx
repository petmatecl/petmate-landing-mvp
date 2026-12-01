import { useRef, useState, useEffect, useCallback } from 'react';
import {
    ChevronLeft, ChevronRight, LayoutGrid, Home, Sun, PawPrint,
    Scissors, Truck, Stethoscope, Dumbbell, Camera, Palette,
    Flower2, MapPin, Store, BrainCircuit,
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
    active: boolean;
    onClick: () => void;
    variant: SliderVariant;
}

function CategoryChip({ label, Icon, active, onClick, variant }: ChipProps) {
    if (variant === 'vitrina') {
        return (
            <button
                type="button"
                role="radio"
                aria-checked={active}
                onClick={onClick}
                className={[
                    'shrink-0 snap-start flex flex-col items-center justify-center gap-2',
                    'w-24 md:w-28 h-24 md:h-28 rounded-2xl border-2 transition-all',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2',
                    active
                        ? 'bg-accent-50 border-accent-500 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-accent-300 hover:shadow-sm',
                ].join(' ')}
            >
                <Icon size={28} className={active ? 'text-accent-700' : 'text-slate-600'} strokeWidth={1.75} />
                <span
                    className={[
                        'text-[11px] md:text-xs leading-tight text-center px-1 line-clamp-2',
                        active ? 'text-accent-800 font-semibold' : 'text-slate-700 font-medium',
                    ].join(' ')}
                >
                    {label}
                </span>
            </button>
        );
    }

    // variant === 'filtro'
    return (
        <button
            type="button"
            role="radio"
            aria-checked={active}
            onClick={onClick}
            className={[
                'shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-sm whitespace-nowrap transition-colors',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500',
                active
                    ? 'bg-accent-50 border-accent-300 text-accent-800 font-medium'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-accent-300 hover:text-accent-700',
            ].join(' ')}
        >
            <Icon size={16} className={active ? 'text-accent-700' : 'text-slate-500'} />
            <span>{label}</span>
        </button>
    );
}
