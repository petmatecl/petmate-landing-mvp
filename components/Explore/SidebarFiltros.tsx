import React, { useState, useRef, useEffect } from 'react';
import {
    Check, Crosshair, Loader2, Search,
    Home, Sun, PawPrint, Scissors, Truck, Stethoscope, Dumbbell, MapPin, Grid2x2,
    Camera, Palette, Flower2, BrainCircuit, Store,
    Dog, Cat, Bird,
    LucideIcon
} from 'lucide-react';
import { COMUNAS_CHILE, ZONAS_RM, getZonaFromComuna, filtrarComunasPorTermino, type ZonaRM } from '../../lib/comunas';
import { CAMPOS_POR_CATEGORIA } from '../../lib/camposPorCategoria';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Category {
    id: string;
    slug: string;
    nombre: string;
    icono: string;
}

interface FiltersState {
    q: string;
    /**
     * Slug canonico de la categoria seleccionada o null para "todas las
     * categorias". Antes era `categorias: string[]` (multi-select); el
     * rediseno del sprint Categorias colapso a single-select para
     * simplificar fetch (una RPC vs N paralelas + dedup) y mantener los
     * sub-filtros (modalidad, inclusiones) siempre coherentes.
     */
    categoria: string | null;
    comuna: string;
    mascota: 'perro' | 'gato' | 'otro' | 'any';
    tamano: 'pequeno' | 'mediano' | 'grande' | null;
    precioMin: string;
    precioMax: string;
    /**
     * Slugs canonicos de inclusiones marcadas. Solo aplica cuando hay una
     * categoria seleccionada (las opciones son category-specific). Vacio
     * = sin filtro.
     */
    inclusiones: string[];
    /**
     * Slugs de modalidades marcadas (OR semantics: matchea servicios cuya
     * `detalles->>'modalidad'` este en la lista). Solo aplica para la
     * categoria `cuidado` — las otras categorias no usan el campo
     * modalidad. Vacio = sin filtro.
     */
    modalidad: string[];
}

interface Props {
    filters: FiltersState;
    categories: Category[];
    onFilterChange: (f: Partial<FiltersState>) => void;
    onClear: () => void;
    /** When true, wraps content in white card (desktop sidebar). False = bare (mobile drawer). */
    card?: boolean;
}

// ─── Icon mapping ─────────────────────────────────────────────────────────────

// Sprint fix-cat-reg (2026-12-04) — agregado etologia + tiendas.
// Fallback `Grid2x2` cubre categorías nuevas que lleguen sin icono asignado.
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
    // Aliases backwards-compat: servicios legacy con slug viejo siguen
    // resolviendo a un icono mientras se ejecuta el SQL de re-clasificacion.
    hospedaje: Home,
    domicilio: MapPin,
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function SidebarFiltros({ filters, categories, onFilterChange, onClear, card = true }: Props) {
    const [geoLoading, setGeoLoading] = useState(false);
    const [comunaOpen, setComunaOpen] = useState(false);
    const [comunaInput, setComunaInput] = useState(filters.comuna);
    const comunaRef = useRef<HTMLDivElement>(null);

    // Sprint Categorias: zona client-side. Null = "Todas las comunas"
    // (combobox completo). Cuando se selecciona zona, el listado de
    // comunas se restringe a esa zona. Si el usuario llega con una
    // comuna en URL, derivamos la zona automaticamente al hidratar.
    const [zona, setZona] = useState<ZonaRM | null>(() => getZonaFromComuna(filters.comuna));

    // Sync comunaInput + zona si el filtro cambia externamente (e.g.
    // "Limpiar todo", o desde otro componente). Zona se re-deriva: si
    // la comuna nueva pertenece a una zona, se ajusta; si no, queda
    // como esta (no resetear preserva la eleccion del usuario en el
    // selector mientras solo cambia el input de comuna).
    useEffect(() => {
        setComunaInput(filters.comuna);
        const derived = getZonaFromComuna(filters.comuna);
        if (derived !== null) setZona(derived);
        else if (!filters.comuna) setZona(null);
    }, [filters.comuna]);

    // Close dropdown on outside click
    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (comunaRef.current && !comunaRef.current.contains(e.target as Node)) {
                setComunaOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    // Listado base de comunas segun la zona seleccionada. Sin zona ->
    // COMUNAS_CHILE completo (incluye otras regiones). Con zona -> solo
    // sus comunas. Sobre eso se aplica el filtro por palabra-empieza-con
    // del input.
    //
    // TODO Ola 2 feat direcciones: el filtro de ZONA aplica solo a RM.
    // Para otras regiones no tiene sentido. Cuando migremos /explorar al
    // modelo region+comuna, REGION pasa a ser el filtro previo, y ZONA
    // solo se despliega cuando region=Metropolitana. Hoy esto queda como
    // estaba — Ola 1 no toca /explorar mas alla del filtro de texto.
    const comunasBase = zona
        ? (ZONAS_RM.find(z => z.slug === zona)?.comunas ?? [])
        : COMUNAS_CHILE;
    // Ola 1 feat direcciones: match por "palabra empieza con" (helper
    // compartido en lib/comunas.ts). Sin tildes, mismo criterio que los
    // otros 4 callsites de filtro de comuna.
    const comunasFiltradas = filtrarComunasPorTermino(comunaInput, comunasBase).slice(0, 40);

    // Cambio de zona: si la comuna actual no pertenece a la nueva zona,
    // se limpia para evitar estado inconsistente. "Todas" (next=null)
    // siempre preserva la comuna actual.
    const changeZona = (next: ZonaRM | null) => {
        setZona(next);
        if (next === null) return;
        const zonaDef = ZONAS_RM.find(z => z.slug === next);
        const comunaActual = filters.comuna;
        if (
            comunaActual &&
            zonaDef &&
            !zonaDef.comunas.some(c => c.toLowerCase() === comunaActual.toLowerCase())
        ) {
            onFilterChange({ comuna: '' });
        }
    };

    const hasActiveFilters =
        filters.categoria !== null ||
        filters.mascota !== 'any' ||
        !!filters.precioMin ||
        !!filters.precioMax ||
        !!filters.q ||
        !!filters.comuna ||
        filters.inclusiones.length > 0 ||
        filters.modalidad.length > 0;

    // Inclusiones y modalidad son category-specific. Como categoria es
    // single-select, el guard es trivial.
    const categoriaSlug = filters.categoria;
    const opcionesInclusiones = categoriaSlug
        ? CAMPOS_POR_CATEGORIA[categoriaSlug]?.find(c => c.key === 'inclusiones')?.opciones ?? []
        : [];
    const opcionesModalidad = categoriaSlug
        ? CAMPOS_POR_CATEGORIA[categoriaSlug]?.find(c => c.key === 'modalidad')?.opciones ?? []
        : [];

    const toggleInclusion = (slug: string) => {
        if (filters.inclusiones.includes(slug)) {
            onFilterChange({ inclusiones: filters.inclusiones.filter(s => s !== slug) });
        } else {
            onFilterChange({ inclusiones: [...filters.inclusiones, slug] });
        }
    };

    const handleGeolocate = () => {
        if (!navigator.geolocation) return;
        setGeoLoading(true);
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const { latitude, longitude } = pos.coords;
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=es`
                    );
                    const data = await res.json();
                    const commune =
                        data.address?.city ||
                        data.address?.town ||
                        data.address?.village ||
                        data.address?.municipality;
                    if (commune) onFilterChange({ comuna: commune });
                } catch {
                    // silent fail
                } finally {
                    setGeoLoading(false);
                }
            },
            () => setGeoLoading(false),
            { timeout: 8000 }
        );
    };

    const selectCategoria = (slug: string | null) => {
        onFilterChange({ categoria: slug });
    };

    const toggleModalidad = (value: string) => {
        if (filters.modalidad.includes(value)) {
            onFilterChange({ modalidad: filters.modalidad.filter(s => s !== value) });
        } else {
            onFilterChange({ modalidad: [...filters.modalidad, value] });
        }
    };

    const inner = (
        <div>
            {/* ── 1. Header ── */}
            <div className="flex items-center justify-between mb-5">
                <span className="text-base font-semibold text-slate-900" aria-hidden="true">Filtros</span>
                {hasActiveFilters && (
                    <button
                        onClick={onClear}
                        className="text-xs text-rose-500 font-semibold hover:underline transition-colors"
                    >
                        Limpiar todo
                    </button>
                )}
            </div>

            {/* ── 2. Búsqueda ── */}
            <div className="mb-5">
                <label htmlFor="sidebar-search" className="block text-xs font-medium text-slate-500 uppercase tracking-widest mb-2">
                    Buscar
                </label>
                <div className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                    <input
                        id="sidebar-search"
                        name="q"
                        type="text"
                        autoComplete="off"
                        value={filters.q}
                        onChange={(e) => onFilterChange({ q: e.target.value })}
                        placeholder="Servicio o nombre del proveedor..."
                        className="w-full h-10 pl-9 pr-4 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm
                                   focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white
                                   placeholder:text-slate-500 transition-colors"
                    />
                </div>
            </div>

            {/* ── 3. Categoría (single-select) ── */}
            <div className="mb-5 border-t border-slate-100 pt-5" role="radiogroup" aria-label="Categoría">
                <label className="block text-xs font-medium text-slate-500 uppercase tracking-widest mb-3">
                    Categoría
                </label>

                {/* "Todas" — categoria=null */}
                <button
                    type="button"
                    role="radio"
                    aria-checked={filters.categoria === null}
                    onClick={() => selectCategoria(null)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-normal transition-colors mb-1 ${filters.categoria === null
                        ? 'bg-accent-50 text-accent-800 border border-accent-200'
                        : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                        }`}
                >
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${filters.categoria === null ? 'border-accent-600' : 'border-slate-300'
                        }`}>
                        {filters.categoria === null && <div className="w-2 h-2 rounded-full bg-accent-700" />}
                    </div>
                    <Grid2x2 size={14} className={filters.categoria === null ? 'text-accent-600' : 'text-slate-500'} />
                    <span>Todas las categorías</span>
                </button>

                {/* Per-category rows — radio single-select. El contador de
                    resultados por categoria desaparecio: con single-select,
                    el conteo de la categoria seleccionada coincide con
                    `totalCount` (mostrado en el header de resultados), y
                    el de las otras seria 0 trivialmente.

                    Modalidad: cuando la categoria seleccionada define el
                    campo modalidad (hoy solo `cuidado`), renderizamos sus
                    opciones como sub-items anidados con indent justo
                    debajo del row de la categoria. OR semantics; chips
                    multi-select. */}
                <div className="space-y-0.5">
                    {categories.map(cat => {
                        const checked = filters.categoria === cat.slug;
                        const CatIcon = SLUG_ICONS[cat.slug] ?? Grid2x2;
                        return (
                            <React.Fragment key={cat.id}>
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={checked}
                                    onClick={() => selectCategoria(cat.slug)}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-normal transition-colors ${checked
                                        ? 'bg-accent-50 text-accent-800 border border-accent-200'
                                        : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                                        }`}
                                >
                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${checked ? 'border-accent-600' : 'border-slate-300'
                                        }`}>
                                        {checked && <div className="w-2 h-2 rounded-full bg-accent-700" />}
                                    </div>
                                    <CatIcon size={14} className={checked ? 'text-accent-600' : 'text-slate-500'} />
                                    <span className="text-left flex-1 truncate">{cat.nombre}</span>
                                </button>

                                {checked && opcionesModalidad.length > 0 && (
                                    <div className="pl-7 pr-1 py-1.5 border-l-2 border-accent-100 ml-3 mt-0.5 mb-1 space-y-1">
                                        {opcionesModalidad.map(opt => {
                                            const modChecked = filters.modalidad.includes(opt.value);
                                            return (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    role="checkbox"
                                                    aria-checked={modChecked}
                                                    onClick={() => toggleModalidad(opt.value)}
                                                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${modChecked
                                                        ? 'bg-accent-50 text-accent-800'
                                                        : 'text-slate-600 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors ${modChecked ? 'bg-accent-600 border-accent-600' : 'border-slate-300'
                                                        }`}>
                                                        {modChecked && <Check size={8} strokeWidth={3} className="text-white" />}
                                                    </div>
                                                    <span className="text-left flex-1">{opt.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>

            {/* ── 3.5. Inclusiones ──
                Solo cuando hay una categoria seleccionada. Las opciones
                son category-specific (CAMPOS_POR_CATEGORIA[slug]). Sin
                categoria, copy guia para descubrir la feature. */}
            <div className="mb-5 border-t border-slate-100 pt-5">
                <label className="block text-xs font-medium text-slate-500 uppercase tracking-widest mb-3">
                    Incluye
                </label>
                {categoriaSlug && opcionesInclusiones.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                        {opcionesInclusiones.map(opt => {
                            const active = filters.inclusiones.includes(opt.value);
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => toggleInclusion(opt.value)}
                                    className={
                                        active
                                            ? 'bg-accent-100 text-accent-800 text-xs font-normal px-2.5 py-1.5 rounded-full hover:bg-accent-200 transition-colors'
                                            : 'bg-slate-50 text-slate-600 text-xs font-normal px-2.5 py-1.5 rounded-full border border-slate-200 hover:bg-slate-100 transition-colors'
                                    }
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-xs text-slate-500 leading-relaxed">
                        Elige una categoría para filtrar por qué incluye el servicio.
                    </p>
                )}
            </div>

            {/* ── 4. Zona + Comuna ──
                Dos niveles: la zona restringe el listado de comunas; el
                filtro real sigue siendo comuna (single value). Zona es
                puramente UI, no persiste en URL — se deriva de la
                comuna actual al hidratar via getZonaFromComuna. */}
            <div className="mb-5 border-t border-slate-100 pt-5">
                <label htmlFor="sidebar-zona" className="block text-xs font-medium text-slate-500 uppercase tracking-widest mb-2">
                    Zona
                </label>
                <select
                    id="sidebar-zona"
                    value={zona ?? ''}
                    onChange={e => changeZona((e.target.value || null) as ZonaRM | null)}
                    className="w-full h-10 px-3 mb-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors"
                >
                    <option value="">Todas las comunas</option>
                    {ZONAS_RM.map(z => (
                        <option key={z.slug} value={z.slug}>{z.label}</option>
                    ))}
                </select>

                <label htmlFor="sidebar-comuna" className="block text-xs font-medium text-slate-500 uppercase tracking-widest mb-2">
                    Comuna
                </label>
                <div className="relative" ref={comunaRef}>
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 z-10 pointer-events-none">
                        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    </span>
                    <input
                        id="sidebar-comuna"
                        name="comuna"
                        role="combobox"
                        aria-expanded={comunaOpen}
                        aria-controls="sidebar-comuna-listbox"
                        aria-autocomplete="list"
                        aria-haspopup="listbox"
                        type="text"
                        value={comunaInput}
                        onChange={e => {
                            setComunaInput(e.target.value); // solo actualiza texto visible
                            setComunaOpen(true);            // abre el dropdown
                            // NO llama a onFilterChange aquí
                        }}
                        onFocus={() => setComunaOpen(true)}
                        onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === 'Tab') {
                                e.preventDefault();
                                const trimmed = comunaInput.trim();
                                if (!trimmed) {
                                    onFilterChange({ comuna: '' });
                                } else {
                                    // Auto-match first comuna
                                    const match = comunasFiltradas[0];
                                    if (match) {
                                        setComunaInput(match);
                                        onFilterChange({ comuna: match });
                                    }
                                }
                                setComunaOpen(false);
                            }
                            if (e.key === 'Escape') {
                                setComunaInput(filters.comuna);
                                setComunaOpen(false);
                            }
                        }}
                        onBlur={() => {
                            setTimeout(() => {
                                // Auto-match on blur too. Si hay zona,
                                // matcheamos solo dentro de esa zona; sin
                                // zona, contra el set completo.
                                const trimmed = comunaInput.trim();
                                if (trimmed && trimmed !== filters.comuna) {
                                    const match = comunasBase.find(c => c.toLowerCase().startsWith(trimmed.toLowerCase()));
                                    if (match) {
                                        setComunaInput(match);
                                        onFilterChange({ comuna: match });
                                    } else {
                                        setComunaInput(filters.comuna);
                                    }
                                } else if (!trimmed && filters.comuna) {
                                    onFilterChange({ comuna: '' });
                                }
                                setComunaOpen(false);
                            }, 200);
                        }}
                        placeholder={zona ? `Comuna en zona ${ZONAS_RM.find(z => z.slug === zona)?.label.toLowerCase()}` : '¿En qué comuna?'}
                        autoComplete="off"
                        className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 placeholder:text-slate-500 transition-colors"
                    />
                    {comunaOpen && comunasFiltradas.length > 0 && (
                        <ul id="sidebar-comuna-listbox" role="listbox" aria-label="Sugerencias de comuna" className="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto">
                            {comunasFiltradas.map(c => (
                                <li key={c}>
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={false}
                                        className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-accent-50 hover:text-accent-600 transition-colors"
                                        onMouseDown={() => { onFilterChange({ comuna: c }); setComunaOpen(false); }}
                                    >
                                        {c}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {/* ── 5. Tipo de mascota ── */}
            <div className="mb-5 border-t border-slate-100 pt-5">
                <label className="block text-xs font-medium text-slate-500 uppercase tracking-widest mb-3">
                    Tipo de mascota
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                    {([
                        { id: 'any', label: 'Cualquiera', Icon: PawPrint },
                        { id: 'perro', label: 'Perros', Icon: Dog },
                        { id: 'gato', label: 'Gatos', Icon: Cat },
                        { id: 'otro', label: 'Otro', Icon: Bird },
                    ] as const).map(opt => (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => onFilterChange({ mascota: opt.id as any, tamano: null })}
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-normal border transition-all ${filters.mascota === opt.id
                                ? 'bg-accent-50 text-accent-800 border-accent-600 shadow-sm'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-accent-300 hover:bg-white'
                                }`}
                        >
                            <opt.Icon size={14} className={filters.mascota === opt.id ? 'text-accent-600' : 'text-slate-500'} />
                            <span>{opt.label}</span>
                        </button>
                    ))}
                </div>

                {/* Tamaño (solo perros) */}
                {filters.mascota === 'perro' && (
                    <div className="mt-3">
                        <p className="text-xs text-slate-500 font-medium mb-2">Tamaño</p>
                        <div className="flex gap-1.5">
                            {(['pequeno', 'mediano', 'grande'] as const).map(size => (
                                <button
                                    key={size}
                                    type="button"
                                    onClick={() => onFilterChange({ tamano: size })}
                                    className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-normal border transition-all capitalize ${filters.tamano === size
                                        ? 'bg-accent-100 text-accent-800 border-accent-600'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-accent-300'
                                        }`}
                                >
                                    {size === 'pequeno' ? 'Pequeño' : size.charAt(0).toUpperCase() + size.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* ── 6. Precio ── */}
            <div className="border-t border-slate-100 pt-5">
                <span className="block text-xs font-medium text-slate-500 uppercase tracking-widest mb-3">
                    Precio (CLP)
                </span>
                <div className="flex items-center gap-2">
                    <input
                        id="sidebar-precio-min"
                        name="precio-min"
                        aria-label="Precio mínimo"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={filters.precioMin ? Number(filters.precioMin).toLocaleString('es-CL') : ''}
                        onChange={e => {
                            const raw = e.target.value.replace(/\D/g, '');
                            onFilterChange({ precioMin: raw });
                        }}
                        placeholder="Mín"
                        className="w-full h-10 px-3 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50
                                   placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent-600
                                   focus:border-accent-600 focus:bg-white transition-colors"
                    />
                    <span className="text-slate-500 text-sm font-medium select-none shrink-0">a</span>
                    <input
                        id="sidebar-precio-max"
                        name="precio-max"
                        aria-label="Precio máximo"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={filters.precioMax ? Number(filters.precioMax).toLocaleString('es-CL') : ''}
                        onChange={e => {
                            const raw = e.target.value.replace(/\D/g, '');
                            onFilterChange({ precioMax: raw });
                        }}
                        placeholder="Máx"
                        className="w-full h-10 px-3 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50
                                   placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent-600
                                   focus:border-accent-600 focus:bg-white transition-colors"
                    />
                </div>
            </div>
        </div>
    );

    if (!card) return inner;

    return (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            {inner}
        </div>
    );
}
