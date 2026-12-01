import { useRef, useState, useEffect, useCallback } from 'react';
import {
    ChevronLeft, ChevronRight, Grid2x2, Home, Sun, PawPrint,
    Scissors, Truck, Stethoscope, Dumbbell, Camera, Palette,
    Flower2, MapPin, Store,
    type LucideIcon,
} from 'lucide-react';

// Sprint SLIDER-CATEGORIAS (2026-12-01). Fila horizontal de categorías
// (icon + nombre) para /explorar y home. Mobile swipe horizontal con última
// categoría cortada; desktop con flechas. Primera opción "Todas" (slug=null).
// Nuevas categorías aparecen automáticamente al activarse en
// `categorias_servicio` (ej. Tiendas futura).

// Mismo mapa que SidebarFiltros.tsx — mantenido por simetría visual.
const SLUG_ICONS: Record<string, LucideIcon> = {
    cuidado: Home,
    guarderia: Sun,
    paseos: PawPrint,
    peluqueria: Scissors,
    traslado: Truck,
    veterinario: Stethoscope,
    adiestramiento: Dumbbell,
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

interface Props {
    categories: SliderCategory[];
    activeSlug: string | null;
    onSelect: (slug: string | null) => void;
    sticky?: boolean;
    stickyTopClass?: string;
}

export default function CategorySlider({
    categories,
    activeSlug,
    onSelect,
    sticky = false,
    stickyTopClass = 'top-16',
}: Props) {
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
        : 'bg-white border-b border-slate-100';

    return (
        <div className={containerClass}>
            <div className="relative">
                {canScrollLeft && (
                    <button
                        type="button"
                        onClick={() => scrollBy(-1)}
                        aria-label="Categorías anteriores"
                        className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 items-center justify-center w-9 h-9 rounded-full bg-white shadow-md border border-slate-200 text-slate-600 hover:text-accent-700 hover:border-accent-300 transition-colors"
                    >
                        <ChevronLeft size={18} />
                    </button>
                )}
                {canScrollRight && (
                    <button
                        type="button"
                        onClick={() => scrollBy(1)}
                        aria-label="Más categorías"
                        className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 items-center justify-center w-9 h-9 rounded-full bg-white shadow-md border border-slate-200 text-slate-600 hover:text-accent-700 hover:border-accent-300 transition-colors"
                    >
                        <ChevronRight size={18} />
                    </button>
                )}

                <div
                    ref={scrollRef}
                    role="radiogroup"
                    aria-label="Filtrar por categoría"
                    className="flex gap-2 overflow-x-auto py-3 scroll-smooth pr-10 md:pr-0 [&::-webkit-scrollbar]:hidden"
                    style={{ scrollbarWidth: 'none' }}
                >
                    <CategoryChip
                        label="Todas"
                        Icon={Grid2x2}
                        active={activeSlug === null}
                        onClick={() => onSelect(null)}
                    />
                    {categories.map((cat) => {
                        const Icon = SLUG_ICONS[cat.slug] ?? Grid2x2;
                        return (
                            <CategoryChip
                                key={cat.id}
                                label={cat.nombre}
                                Icon={Icon}
                                active={cat.slug === activeSlug}
                                onClick={() => onSelect(cat.slug)}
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
}

function CategoryChip({ label, Icon, active, onClick }: ChipProps) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={active}
            onClick={onClick}
            className={[
                'shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-sm whitespace-nowrap transition-colors',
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
