import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Search, MapPin, LayoutGrid, ChevronDown } from 'lucide-react';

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
}

const ROTATING_HINTS = ['Paseador', 'Peluquería', 'Hospedaje'];

export default function SearchBar({ variant = "inline" }: SearchBarProps) {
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

        if (!categoria && !finalComuna) {
            setErrorMsg('Ingresa al menos un servicio o comuna para buscar');
            return;
        }
        setErrorMsg('');
        setShowComunaList(false);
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
        <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Buscar servicios para mascotas"
            className={`
                flex flex-col sm:flex-row items-stretch sm:items-center w-full
                rounded-2xl overflow-visible shadow-xl
                ${variant === "hero"
                    ? "bg-white border-0 max-w-2xl mx-auto"
                    : "bg-white border border-slate-200"}
            `}
        >
            {/* Campo Categoría — custom dropdown */}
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

            {/* Campo Comuna */}
            <div ref={comunaRef} className="relative flex items-center flex-1 px-4 py-3 gap-3 min-w-0">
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
                    placeholder="¿En qué comuna?"
                    autoComplete="off"
                    className="flex-1 bg-transparent text-slate-900 text-sm font-medium focus:outline-none placeholder:text-slate-500 placeholder:font-normal min-w-0"
                />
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

            {/* Botón buscar */}
            <button
                type="submit"
                className="flex items-center justify-center gap-2 bg-accent-600 hover:bg-accent-700 text-white font-medium tracking-wide px-6 py-3 sm:py-2.5 sm:my-1.5 sm:mr-1.5 rounded-xl transition-colors shrink-0 text-sm"
            >
                <Search className="w-5 h-5" />
                <span>Buscar</span>
            </button>
        </form>
    );
}
