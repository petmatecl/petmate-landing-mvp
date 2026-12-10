import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Search, MapPin, LayoutGrid, ChevronDown, X } from 'lucide-react';

import { COMUNAS_CHILE, filtrarComunasPorTermino } from '../../lib/comunas';
import { trackEvent } from '../../lib/gtag';
import { supabase } from '../../lib/supabaseClient';

// Sprint fix-cat-reg (2026-12-04) — fallback estático con 11 categorías
// (antes 10, faltaba 'etologia'). El dropdown del header hidrata esta
// lista con BD al mount; cualquier categoría nueva en `categorias_servicio`
// aparece automáticamente sin redeploy.
const CATEGORIAS: { slug: string; label: string }[] = [
    { slug: 'cuidado', label: 'Cuidado y Hospedaje' },
    { slug: 'guarderia', label: 'Guardería diurna' },
    { slug: 'paseos', label: 'Paseo de perros' },
    { slug: 'peluqueria', label: 'Peluquería Canina/Felina' },
    { slug: 'adiestramiento', label: 'Adiestramiento' },
    { slug: 'veterinario', label: 'Veterinaria' },
    { slug: 'etologia', label: 'Etología y Conducta' },
    { slug: 'traslado', label: 'Traslado' },
    { slug: 'fotografia', label: 'Fotografía de Mascotas' },
    { slug: 'retratos', label: 'Retratos de Mascotas' },
    { slug: 'servicios-funerarios', label: 'Servicios funerarios' },
];

interface SearchBarProps {
    variant?: "hero" | "inline";
    /**
     * Sprint HOME-HERO-COMPACTO (2026-12-03): el PO quitó el selector de
     * categoría del hero (duplicaba al slider que ya está debajo). Esta
     * prop controla la visibilidad del dropdown de categoría. Default
     * `true` (comportamiento histórico); se pone `false` desde el hero
     * nuevo del home.
     */
    showCategoria?: boolean;
    /**
     * Sprint HOME-HERO-COMPACTO (2026-12-03): callback opcional para que
     * el hero reciba la comuna sin forzar navegación a /explorar. Cuando
     * se pasa, el submit NO hace router.push; invoca onSubmitInline(comuna)
     * para que el home filtre in-place. Si no se pasa, comportamiento
     * actual (navega a /explorar).
     */
    onSubmitInline?: (comuna: string) => void;
}

const ROTATING_HINTS = ['Paseador', 'Peluquería', 'Hospedaje'];

export default function SearchBar({ variant = "inline", showCategoria = true, onSubmitInline }: SearchBarProps) {
    const router = useRouter();
    const [categoria, setCategoria] = useState('');
    const [catOpen, setCatOpen] = useState(false);
    const [comunaQuery, setComunaQuery] = useState('');
    const [showComunaList, setShowComunaList] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [hintIndex, setHintIndex] = useState(0);
    // Sprint fix-cat-reg (2026-12-04) — categorías hidratadas desde BD
    // con fallback estático para evitar flash del dropdown vacío.
    const [categoriasList, setCategoriasList] = useState<{ slug: string; label: string }[]>(CATEGORIAS);
    const catRef = useRef<HTMLDivElement>(null);
    const comunaRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        supabase
            .from('categorias_servicio')
            .select('slug, nombre')
            .eq('activa', true)
            .order('orden', { ascending: true, nullsFirst: false })
            .then(({ data, error }) => {
                if (cancelled) return;
                if (error) {
                    console.warn('[SearchBar] load categorias failed, using fallback:', error.message);
                    return;
                }
                if (data && data.length > 0) {
                    setCategoriasList(data.map(c => ({ slug: c.slug, label: c.nombre })));
                }
            });
        return () => { cancelled = true; };
    }, []);

    // Rotar hint cada 3s mientras no haya selección ni dropdown abierto
    useEffect(() => {
        if (categoria || catOpen) return;
        const id = setInterval(() => {
            setHintIndex(i => (i + 1) % ROTATING_HINTS.length);
        }, 3000);
        return () => clearInterval(id);
    }, [categoria, catOpen]);

    // Ola 1 feat direcciones: match por "palabra empieza con" (no substring
    // "contiene") + normalizacion de tildes. Antes con 65 comunas no se
    // notaba; con 346 saltaban falsos positivos como "Vitacura" / "Quilicura"
    // al tipear "cur". Helper centralizado en lib/comunas.ts — mismo
    // criterio en register, perfil proveedor, ServiceFormModal y
    // SidebarFiltros.
    const comunasFiltradas = filtrarComunasPorTermino(comunaQuery, COMUNAS_CHILE).slice(0, 8);

    const selectedCatLabel = categoriasList.find(c => c.slug === categoria)?.label;

    useEffect(() => {
        function handleOutside(e: MouseEvent) {
            if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false);
            if (comunaRef.current && !comunaRef.current.contains(e.target as Node)) setShowComunaList(false);
        }
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();

        // Auto-select first matching comuna if user typed partial text
        let finalComuna = comunaQuery.trim();
        if (finalComuna && !COMUNAS_CHILE.includes(finalComuna)) {
            const match = COMUNAS_CHILE.find(c =>
                c.toLowerCase().startsWith(finalComuna.toLowerCase())
            );
            if (match) {
                finalComuna = match;
                setComunaQuery(match);
            }
        }

        // Sprint HOME-HERO-COMPACTO (2026-12-03): sin selector categoría +
        // callback inline. El error de "ingresa al menos X" se relaja cuando
        // la UI es solo comuna — permitir submit sin comuna no agrega info
        // útil al home (ya muestra todas las categorías del slider).
        const requireMinimo = showCategoria;
        if (requireMinimo && !categoria && !finalComuna) {
            setErrorMsg('Ingresa al menos un servicio o comuna para buscar');
            return;
        }

        // Sprint slider-stl v3.1 (2026-12-03) — endurecer input comuna por
        // pedido PO: SOLO comunas de la lista. Si hay texto que no matchea
        // exacto NI tras auto-startsWith, bloquear submit + mostrar error
        // con sugerencias. Antes se pasaba texto libre como filtro.
        if (finalComuna && !COMUNAS_CHILE.includes(finalComuna)) {
            setErrorMsg('No encontramos esa comuna. Elige una de la lista.');
            setShowComunaList(true);
            return;
        }
        setErrorMsg('');
        setShowComunaList(false);

        // Modo inline (home nuevo): el hero invoca callback, no navega.
        if (onSubmitInline) {
            trackEvent('busqueda_realizada', {
                categoria: '(sin_categoria)',
                comuna: finalComuna || '(sin_comuna)',
            });
            onSubmitInline(finalComuna);
            return;
        }

        const query: Record<string, string> = {};
        if (categoria) query.categoria = categoria;
        if (finalComuna) query.comuna = finalComuna;
        // Sprint ANALYTICS-1: busqueda_realizada — trigger canónico del funnel
        // demanda. Params {categoria, comuna} según taxonomía PO. Gate PL2:
        // no-op silencioso en staging/preview/dev.
        trackEvent('busqueda_realizada', {
            categoria: categoria || '(sin_categoria)',
            comuna: finalComuna || '(sin_comuna)',
        });
        router.push({ pathname: '/explorar', query });
    };

    return (
        <div className="w-full">
        <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Buscar servicios para mascotas"
            className={`
                w-full overflow-visible shadow-xl
                ${variant === "hero"
                    ? "flex flex-row items-center rounded-full sm:rounded-2xl bg-white border-0 max-w-2xl mx-auto"
                    : "flex flex-col sm:flex-row items-stretch sm:items-center rounded-2xl bg-white border border-slate-200"}
            `}
        >
            {showCategoria && (
                <div ref={catRef} className="relative flex items-center flex-1 px-4 py-3 border-b sm:border-b-0 sm:border-r border-slate-200 gap-3 min-w-0">
                    <LayoutGrid className="w-5 h-5 text-slate-500 shrink-0" />
                    <button
                        type="button"
                        onClick={() => { setCatOpen(!catOpen); setShowComunaList(false); }}
                        aria-haspopup="listbox"
                        aria-expanded={catOpen}
                        aria-controls="hero-categoria-listbox"
                        aria-label="Seleccionar categoría de servicio"
                        className="flex-1 flex items-center justify-between bg-transparent text-sm font-medium focus:outline-none cursor-pointer min-w-0"
                    >
                        <span className={`truncate whitespace-nowrap ${selectedCatLabel ? 'text-slate-900' : 'text-slate-500 transition-opacity duration-500'}`}>
                            {selectedCatLabel || ROTATING_HINTS[hintIndex]}
                        </span>
                        <ChevronDown size={16} className={`text-slate-500 transition-transform shrink-0 ml-1 ${catOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {catOpen && (
                        <ul id="hero-categoria-listbox" role="listbox" aria-label="Categorías de servicio" className="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto py-1">
                            <li>
                                <button type="button"
                                    role="option"
                                    aria-selected={!categoria}
                                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${!categoria ? 'text-accent-800 font-semibold bg-accent-50' : 'text-slate-600 hover:bg-slate-50'}`}
                                    onMouseDown={() => { setCategoria(''); setCatOpen(false); setErrorMsg(''); }}
                                >
                                    Todos los servicios
                                </button>
                            </li>
                            {categoriasList.map(c => (
                                <li key={c.slug}>
                                    <button type="button"
                                        role="option"
                                        aria-selected={categoria === c.slug}
                                        className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${categoria === c.slug ? 'text-accent-800 font-semibold bg-accent-50' : 'text-slate-700 hover:bg-slate-50'}`}
                                        onMouseDown={() => { setCategoria(c.slug); setCatOpen(false); setErrorMsg(''); }}
                                    >
                                        {c.label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            {/* Campo Comuna. Sprint HOME-MOVIL-V2 sub-item 2 (2026-12-10) —
                en variante hero móvil, el padding se reduce para encajar
                el pill (sm:py-3 preserva desktop). */}
            <div ref={comunaRef} className={`relative flex items-center flex-1 gap-3 min-w-0 ${variant === "hero" ? "pl-5 pr-2 py-2.5 sm:py-3" : "px-4 py-3"}`}>
                <MapPin className="w-5 h-5 text-slate-500 shrink-0" />
                <label htmlFor="hero-comuna-input" className="sr-only">Comuna</label>
                <input
                    id="hero-comuna-input"
                    name="comuna"
                    role="combobox"
                    aria-expanded={showComunaList && comunasFiltradas.length > 0}
                    aria-controls="hero-comuna-listbox"
                    aria-autocomplete="list"
                    aria-haspopup="listbox"
                    type="text"
                    value={comunaQuery}
                    onChange={(e) => { setComunaQuery(e.target.value); setShowComunaList(true); setCatOpen(false); setErrorMsg(""); }}
                    onFocus={() => { setShowComunaList(true); setCatOpen(false); }}
                    onBlur={() => {
                        // Sprint slider-stl v3.1 — al perder foco sin match
                        // exacto, limpia el input. Evita que texto libre
                        // persista visualmente dando impresión de filtro
                        // aplicado. Delay para que el click sobre sugerencia
                        // del listbox pueda registrarse antes.
                        setTimeout(() => {
                            const trimmed = comunaQuery.trim();
                            if (trimmed && !COMUNAS_CHILE.includes(trimmed)) {
                                const match = COMUNAS_CHILE.find(c => c.toLowerCase().startsWith(trimmed.toLowerCase()));
                                if (match) {
                                    setComunaQuery(match);
                                    setErrorMsg('');
                                } else {
                                    setComunaQuery('');
                                    setErrorMsg('No encontramos esa comuna. Elige una de la lista.');
                                }
                            }
                        }, 200);
                    }}
                    placeholder="¿En qué comuna?"
                    autoComplete="off"
                    className="flex-1 bg-transparent text-slate-900 text-sm font-medium focus:outline-none placeholder:text-slate-500 placeholder:font-normal min-w-0"
                />
                {/* Sprint HOME-HERO v3 (2026-12-03) — X para limpiar el campo
                    apenas hay texto. Si el hero recibe onSubmitInline (hero
                    A/B del sprint HOME-HERO-COMPACTO), también resetea el
                    filtro del home via el mismo callback con comuna vacía. */}
                {comunaQuery && (
                    <button
                        type="button"
                        onClick={() => {
                            setComunaQuery('');
                            setShowComunaList(false);
                            setErrorMsg('');
                            if (onSubmitInline) onSubmitInline('');
                        }}
                        aria-label="Limpiar comuna"
                        className="shrink-0 inline-flex items-center justify-center w-6 h-6 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
                {showComunaList && comunasFiltradas.length > 0 && (
                    <ul id="hero-comuna-listbox" role="listbox" aria-label="Sugerencias de comuna" className="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto py-1">
                        {comunasFiltradas.map(c => (
                            <li key={c}>
                                <button type="button"
                                    role="option"
                                    aria-selected={false}
                                    className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-accent-50 hover:text-accent-600 transition-colors"
                                    onMouseDown={() => { setComunaQuery(c); setShowComunaList(false); }}
                                >{c}</button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Botón buscar. Sprint HOME-MOVIL-V2 sub-item 2 (2026-12-10) —
                en variante hero móvil, el botón se vuelve icon-only circular
                (pill compacta); en sm+ y variante inline mantiene ancho con
                texto "Buscar". */}
            <button
                type="submit"
                aria-label="Buscar"
                className={`flex items-center justify-center gap-2 bg-accent-600 hover:bg-accent-700 text-white font-medium tracking-wide transition-colors shrink-0 text-sm ${variant === "hero"
                    ? "w-11 h-11 sm:w-auto sm:h-auto sm:px-6 sm:py-2.5 sm:my-1.5 sm:mr-1.5 rounded-full sm:rounded-xl mr-1.5"
                    : "px-6 py-3 sm:py-2.5 sm:my-1.5 sm:mr-1.5 rounded-xl"}`}
            >
                <Search className="w-5 h-5" />
                <span className={variant === "hero" ? "hidden sm:inline" : ""}>Buscar</span>
            </button>
        </form>
        {/* Sprint slider-stl v3.1 (2026-12-03) — mensaje de error bajo el
            form cuando el user intenta submit con comuna fuera de la lista.
            Se limpia solo al typing (ver onChange arriba). Sin layout shift:
            el espacio está reservado solo cuando hay texto. */}
        {errorMsg && (
            <p role="alert" className="mt-2 text-xs md:text-sm text-rose-700">
                {errorMsg}
            </p>
        )}
        </div>
    );
}
