import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useRouter } from "next/router";
import { Search, ChevronLeft, ChevronRight, Filter, X, MapPin, Dog, Cat, PawPrint, DollarSign, CalendarDays, List, Map } from "lucide-react";

const CaregiverMap = dynamic(() => import('../components/Explore/CaregiverMap'), {
    ssr: false,
    loading: () => (
        <div className="h-[580px] w-full rounded-2xl bg-slate-100 animate-pulse flex items-center justify-center">
            <p className="text-slate-500 text-sm">Cargando mapa...</p>
        </div>
    ),
});
import { supabase } from "../lib/supabaseClient";
import { useUser } from "../contexts/UserContext";
import { toast } from "sonner";

import SidebarFiltros from "../components/Explore/SidebarFiltros";
import CategorySlider from "../components/Explore/CategorySlider";
import ServiceCard, { ServiceResult } from "../components/Explore/ServiceCard";
import ServicePlaceholderCard from "../components/Explore/ServicePlaceholderCard";
import { mapRpcToServiceResult } from "../lib/serviceMapper";
import { enrichServiceResultsWithDisplayName } from "../lib/enrichProveedorNombre";
import { logSupabaseError } from "../lib/logSupabaseError";
import ServiceSkeleton from "../components/Explore/ServiceSkeleton";
import { COMUNAS_CHILE } from "../lib/comunas";
import { CAMPOS_POR_CATEGORIA } from "../lib/camposPorCategoria";
import { trackEvent } from "../lib/gtag";

interface Category {
    id: string;
    slug: string;
    nombre: string;
    icono: string;
}

// Fallback estático en caso de que la DB demore o falle.
// Iconos se renderizan vía SLUG_ICONS map en SidebarFiltros (Lucide), no por este campo.
const STATIC_CATEGORIES: Category[] = [
    { id: 'adiestramiento', slug: 'adiestramiento', nombre: 'Adiestramiento', icono: '' },
    { id: 'cuidado', slug: 'cuidado', nombre: 'Cuidado y Hospedaje', icono: '' },
    { id: 'etologia', slug: 'etologia', nombre: 'Etología y Conducta', icono: '' },
    { id: 'guarderia', slug: 'guarderia', nombre: 'Guardería Diurna', icono: '' },
    { id: 'paseos', slug: 'paseos', nombre: 'Paseo de Perros', icono: '' },
    { id: 'peluqueria', slug: 'peluqueria', nombre: 'Peluquería', icono: '' },
    { id: 'traslado', slug: 'traslado', nombre: 'Traslado', icono: '' },
    { id: 'fotografia', slug: 'fotografia', nombre: 'Fotografía de Mascotas', icono: '' },
    { id: 'veterinario', slug: 'veterinario', nombre: 'Veterinario a Domicilio', icono: '' },
    { id: 'servicios-funerarios', slug: 'servicios-funerarios', nombre: 'Servicios funerarios', icono: '' },
];

// PR2 sprint PRODUCTO-1 (2026-07-31) — cross-links por síntoma entre
// categorías relacionadas. Adiestramiento y Etología son servicios que
// suenan parecido pero tratan cosas distintas: obediencia/hábitos vs
// diagnóstico/modificación conductual. Sin este chip, el tutor que busca
// "mi perro es agresivo" cae en adiestramiento por defecto y no encuentra
// el especialista correcto. El chip aparece SOLO cuando el filtro actual
// del listado matchea la categoría origen, y linkea con `updateQueryParams`
// para mantener la comuna/orden que el tutor ya tenía puestos.
//
// Diseño: chip discreto (accent-50 bg, accent-800 text, sin fondo intenso,
// max-w para 1 línea en desktop, 2 en mobile). NO es banner. Se posiciona
// bajo el título de la categoría filtrada.
const CROSS_LINKS: Record<string, { destino: string; label: string }> = {
    adiestramiento: {
        destino: 'etologia',
        label: '¿Agresividad, miedos o ansiedad? → Etología y conducta',
    },
    etologia: {
        destino: 'adiestramiento',
        label: '¿Obediencia y hábitos? → Adiestramiento',
    },
};

const PAGE_SIZE = 20;

function getPaginationItems(current: number, total: number): (number | "...")[] {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, 5, "...", total];
    if (current >= total - 2) return [1, "...", total - 4, total - 3, total - 2, total - 1, total];
    return [1, "...", current - 1, current, current + 1, "...", total];
}

// ─── ExplorarPrelaunch ───────────────────────────────────────────────────────
function ExplorarPrelaunch() {
    const [email, setEmail] = useState('');
    const [cat, setCat] = useState('');
    const [done, setDone] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim()) return;

        try {
            const res = await fetch('/api/waitlist/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, categoria: cat, rol: 'tutor' }),
            });
            const data = await res.json();

            if (data.ok) {
                setDone(true);
            } else {
                toast.error('No pudimos guardar tu correo, intenta de nuevo');
            }
        } catch (err) {
            toast.error('No pudimos guardar tu correo, intenta de nuevo');
        }
    };

    // Sweep #2 M12 (2026-08-07): agregadas Etología (producto-1 PR2) y
    // Retratos (sprint anterior). Tema temático PO — mismo espíritu que
    // el fix M11 en Footer: los servicios recién lanzados también deben
    // aparecer en el waitlist ExplorarPrelaunch para captar señal de
    // demanda desde tutores en comunas sin proveedores todavía.
    const CATS = [
        { slug: 'cuidado', label: 'Cuidado y Hospedaje' },
        { slug: 'guarderia', label: 'Guardería diurna' },
        { slug: 'paseos', label: 'Paseo de perros' },
        { slug: 'peluqueria', label: 'Peluquería' },
        { slug: 'adiestramiento', label: 'Adiestramiento' },
        { slug: 'etologia', label: 'Etología y conducta' },
        { slug: 'veterinario', label: 'Veterinario a domicilio' },
        { slug: 'retratos', label: 'Retratos de mascotas' },
        { slug: 'traslado', label: 'Traslado' },
    ];

    return (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 px-6">
            <h3 className="text-xl font-semibold text-slate-900 mb-3">
                Estamos activando proveedores en tu zona
            </h3>
            <p className="text-slate-500 max-w-md mx-auto text-sm mb-8">
                Pawnecta está en pleno lanzamiento. Estamos incorporando y verificando proveedores en cada categoría y comuna. Deja tu correo y te avisamos en cuanto haya opciones cerca tuyo.
            </p>

            {done ? (
                <div className="bg-accent-50 border border-accent-200 rounded-2xl px-8 py-8 max-w-md mx-auto">
                    <p className="text-accent-800 font-semibold">¡Listo! Te avisamos en cuanto haya proveedores en tu zona.</p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
                    <input
                        type="email"
                        required
                        placeholder="Tu correo electrónico"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="flex-1 h-12 px-4 border border-slate-200 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 placeholder:text-slate-500 transition-colors"
                    />
                    <select
                        value={cat}
                        onChange={e => setCat(e.target.value)}
                        className="h-12 px-4 border border-slate-200 rounded-xl bg-white text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 transition-colors"
                    >
                        <option value="">Qué servicio...</option>
                        {CATS.map(c => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                    </select>
                    <button
                        type="submit"
                        className="h-12 px-6 bg-accent-600 hover:bg-accent-700 text-white font-semibold rounded-xl transition-colors text-sm shrink-0"
                    >
                        Avisarme cuando haya disponibles
                    </button>
                </form>
            )}

            {/* Sprint E-2 UX-2 (2026-09-15) — removido el link "¿Ofreces
                servicios para mascotas?" duplicado. El CTA de registro
                proveedor vive solo en Header + Footer del sitio. */}
            <p className="text-xs text-slate-500 mt-4">Sin spam. Solo te contactamos cuando tengamos proveedores en tu zona.</p>
        </div>
    );
}

export default function ExplorarPage() {
    const router = useRouter();
    const gridRef = useRef<HTMLDivElement>(null);
    const { user } = useUser();

    const [categories, setCategories] = useState<Category[]>(STATIC_CATEGORIES);;
    const [services, setServices] = useState<ServiceResult[]>([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(false);
    const [totalCount, setTotalCount] = useState(0);
    const [comunasSugeridas, setComunasSugeridas] = useState<string[]>([]);

    const [filters, setFilters] = useState({
        q: "",
        // Sprint Categorias: single-select (antes era `categorias: string[]`).
        // null = "todas las categorias". El path de fetch se simplifica a
        // una sola llamada a buscar_servicios; sub-filtros (inclusiones,
        // modalidad) son siempre coherentes con esta unica categoria.
        categoria: null as string | null,
        comuna: "",
        fecha: "",
        mascota: "any" as "perro" | "gato" | "otro" | "any",
        tamano: null as "pequeno" | "mediano" | "grande" | null,
        precioMin: "",
        precioMax: "",
        orden: "relevancia" as "relevancia" | "rating" | "precio_asc" | "precio_desc",
        // Slugs canonicos de inclusiones marcadas (AND semantics: el
        // servicio debe contener TODOS los slugs). Solo aplica cuando hay
        // categoria; sin categoria queda vacio (cleanup explicito en
        // updateQueryParams al cambiar la categoria).
        inclusiones: [] as string[],
        // Sprint Categorias: slugs de modalidades marcadas (OR semantics:
        // el servicio matchea si su `detalles->>'modalidad'` esta en la
        // lista). Solo aplica cuando la categoria es `cuidado`. Mismo
        // cleanup en cambio de categoria que inclusiones.
        modalidad: [] as string[],
    });

    const [pagina, setPagina] = useState(1);
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
    const [vista, setVista] = useState<'lista' | 'mapa'>('lista');

    // Cleanup one-time de la key legacy sin sufijo (compartida entre users).
    // Reemplazada por `pawnecta_last_search:${user.id}` scopeada. Evita que
    // sesiones nuevas hereden filtros de cuentas anteriores en el mismo browser.
    useEffect(() => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('pawnecta_last_search');
        }
    }, []);

    // 1. Cargar Categorías desde DB (reemplaza el fallback estático si tiene datos)
    useEffect(() => {
        async function fetchCategories() {
            const { data, error } = await supabase
                .from('categorias_servicio')
                .select('id, slug, nombre, icono')
                .order('nombre', { ascending: true });
            if (!error && data && data.length > 0) {
                setCategories(data as Category[]);
            }
            // Si falla, se mantiene el fallback estático
        }
        fetchCategories();
    }, []);

    // Serializar router.query para evitar re-renders infinitos.
    // router.query en Next.js crea una nueva referencia en cada render,
    // lo que dispararía el efecto infinitamente si se usara el objeto directamente.
    const queryKey = router.isReady ? JSON.stringify(router.query) : null;

    // 2+3. Unificado: leer URL → syncear filters → buscar.
    //       Un solo efecto evita race conditions entre sync y fetch.
    useEffect(() => {
        if (!router.isReady) return;

        const { q, categoria, comuna, mascota, tamano, precioMin, precioMax, orden, pagina: paginaParam, fecha, inclusiones, modalidad } = router.query;
        const hasQueryParams = q || categoria || comuna || mascota || precioMin || precioMax || orden || inclusiones || modalidad;

        // Si no hay params en la URL, intentar restaurar última búsqueda.
        // Solo para usuarios autenticados (key scopeada por user.id). Guests
        // NO heredan filtros de sesiones previas en el mismo browser.
        if (!hasQueryParams && typeof window !== 'undefined' && user?.id) {
            const saved = localStorage.getItem(`pawnecta_last_search:${user.id}`);
            if (saved) {
                try {
                    const parsed = JSON.parse(saved);
                    if (parsed && Object.keys(parsed).length > 0) {
                        // Toast informativo: avisa al user que estamos restaurando filtros
                        // de su última búsqueda. Se muestra una sola vez por restauración
                        // porque router.replace dispara este efecto de nuevo con
                        // hasQueryParams=true y no se vuelve a entrar al bloque.
                        toast.info('Retomando tu última búsqueda', {
                            description: 'Toca cualquier filtro para empezar de cero.',
                            duration: 4000,
                        });
                        // router.replace disparará este mismo efecto con los nuevos params
                        router.replace({ pathname: '/explorar', query: parsed }, undefined, { shallow: true });
                        return;
                    }
                } catch { /* ignore */ }
            }
        }

        // Derivar la categoria desde router.query (fuente de verdad). Es
        // single-select; URLs legacy con CSV (`a,b,c`) o multi-valor
        // (`?categoria=a&categoria=b`) se colapsan a la primera + replace
        // shallow a la URL canonica. Tambien atrapamos slugs legacy
        // hospedaje/domicilio aca para evitar dos passes de replace.
        const rawCategoria: string[] = categoria
            ? (typeof categoria === 'string' ? categoria.split(',').filter(Boolean) : (categoria as string[]))
            : [];
        const mappedCategorias = rawCategoria.map(s =>
            (s === 'hospedaje' || s === 'domicilio') ? 'cuidado' : s
        );
        const needsCanonicalReplace =
            // Mas de un valor (legacy multi-select): colapsamos al primero.
            mappedCategorias.length > 1
            // Algun slug legacy fue re-mapeado.
            || rawCategoria.some(s => s === 'hospedaje' || s === 'domicilio')
            // URL trajo `?categoria=` con string vacio o solo comas.
            || (typeof categoria === 'string' && categoria !== (mappedCategorias[0] ?? ''));
        if (needsCanonicalReplace) {
            const newQuery: Record<string, any> = { ...router.query };
            if (mappedCategorias.length === 0) {
                delete newQuery.categoria;
            } else {
                newQuery.categoria = mappedCategorias[0];
            }
            router.replace({ pathname: '/explorar', query: newQuery }, undefined, { shallow: true });
            return;
        }
        const currentCategoria: string | null = mappedCategorias[0] ?? null;

        // Inclusiones. Solo aplican cuando hay categoria seleccionada.
        // Sanitizamos contra las opciones canonicas de esa categoria para
        // descartar slugs manipulados via URL o legacy de otra categoria.
        const rawInclusiones: string[] = inclusiones
            ? (typeof inclusiones === 'string' ? inclusiones.split(',').filter(Boolean) : (inclusiones as string[]))
            : [];
        let currentInclusiones: string[] = [];
        if (currentCategoria) {
            const campoIncl = CAMPOS_POR_CATEGORIA[currentCategoria]?.find(c => c.key === 'inclusiones');
            const opcionesValidas = new Set(campoIncl?.opciones?.map(o => o.value) ?? []);
            currentInclusiones = Array.from(new Set(rawInclusiones)).filter(s => opcionesValidas.has(s));
        }

        // Modalidad: mismo patron de sanitizacion que inclusiones, pero
        // las opciones validas vienen del campo `modalidad` (hoy solo
        // existe en la categoria `cuidado`).
        const rawModalidad: string[] = modalidad
            ? (typeof modalidad === 'string' ? modalidad.split(',').filter(Boolean) : (modalidad as string[]))
            : [];
        let currentModalidad: string[] = [];
        if (currentCategoria) {
            const campoMod = CAMPOS_POR_CATEGORIA[currentCategoria]?.find(c => c.key === 'modalidad');
            const opcionesValidas = new Set(campoMod?.opciones?.map(o => o.value) ?? []);
            currentModalidad = Array.from(new Set(rawModalidad)).filter(s => opcionesValidas.has(s));
        }

        const currentComuna = (comuna as string) || '';
        const currentQ = (q as string) || '';
        const currentFecha = (fecha as string) || '';
        const currentMascota = (mascota as 'perro' | 'gato' | 'otro' | 'any') || 'any';
        const currentTamano = (tamano as 'pequeno' | 'mediano' | 'grande' | null) || null;
        const currentPrecioMin = (precioMin as string) || '';
        const currentPrecioMax = (precioMax as string) || '';
        const currentOrden = (orden as 'relevancia' | 'rating' | 'precio_asc' | 'precio_desc') || 'relevancia';
        const p = parseInt(paginaParam as string);
        const currentPagina = Number.isFinite(p) && p >= 1 ? p : 1;

        // Sincronizar estado (para UI: chips, sidebar, header)
        setFilters({
            q: currentQ,
            categoria: currentCategoria,
            comuna: currentComuna,
            fecha: currentFecha,
            mascota: currentMascota,
            tamano: currentTamano,
            precioMin: currentPrecioMin,
            precioMax: currentPrecioMax,
            orden: currentOrden,
            inclusiones: currentInclusiones,
            modalidad: currentModalidad,
        });
        setPagina(currentPagina);

        // ── Fetch inmediato con los valores leídos de router.query ──
        setLoading(true);
        setComunasSugeridas([]);

        const baseParams = {
            p_categoria_slug: currentCategoria,
            p_comuna: currentComuna || null,
            p_precio_max: currentPrecioMax ? parseInt(currentPrecioMax) : null,
            p_precio_min: currentPrecioMin ? parseInt(currentPrecioMin) : null,
            p_texto: currentQ || null,
            p_limit: PAGE_SIZE,
            p_offset: (currentPagina - 1) * PAGE_SIZE,
            p_inclusiones: currentInclusiones.length > 0 ? currentInclusiones : null,
            // Sprint Categorias: p_modalidad. NULL = sin filtro.
            p_modalidad: currentModalidad.length > 0 ? currentModalidad : null,
            p_orden: currentOrden,
        };

        async function run() {
            try {
                // Single-select de categoria: una sola llamada a la RPC.
                // La RPC ya hace el orden server-side via p_orden, asi que
                // el client-side sort heredado del path multi-RPC se
                // elimina junto con el branch.
                const { data, error } = await supabase.rpc('buscar_servicios', baseParams);
                if (error) throw error;
                const rows: any[] = data || [];
                const serverTotal = rows.length > 0 ? Number(rows[0].total_count) : 0;

                setTotalCount(serverTotal);

                // Sprint ANALYTICS-FUNNEL-TUTOR (2026-11-23): catalogo_visto —
                // mide cada landing en /explorar con filtros (o sin filtros).
                // Gate PL2: no-op en staging/preview/dev. Fire una sola vez
                // por carga porque este efecto re-corre solo cuando cambian
                // los filtros del router.query.
                trackEvent('catalogo_visto', {
                    categoria: currentCategoria || '',
                    comuna: currentComuna || '',
                    results_count: serverTotal,
                });

                const mapped = rows.map(mapRpcToServiceResult);
                // Mascota se filtra client-side (la RPC tambien lo hace,
                // pero mantenemos el filter por defensa contra rows que
                // tengan los flags acepta_perros/gatos nulos vs false).
                const filteredByMascota = mapped.filter(s => {
                    if (currentMascota === 'perro') return s.acepta_perros !== false;
                    if (currentMascota === 'gato') return s.acepta_gatos !== false;
                    return true;
                });
                // Sprint EXPLORAR-PRE-CAMPAÑA (2026-11-23) H3 Opción 2:
                // filtrar client-side servicios sin fotos del catálogo
                // público. Percepción "catálogo lleno" para tráfico
                // pagado (benchmark: card sin foto = 60-70% menos click
                // rate). Un servicio reaparece automáticamente al agregar
                // su primera foto desde el panel proveedor. Cero cambio
                // de schema ni de RPC. Impacto esperado: +15-25%
                // percepción de calidad visual del catálogo.
                const filteredByFotos = filteredByMascota.filter(s =>
                    Array.isArray(s.fotos) && s.fotos.length > 0
                );
                // Sprint pii-nombre-publico (2026-11-17): enrich con
                // displayName() desde proveedores_publicos (campos
                // separados nombre_publico/nombre/apellido_p). El RPC
                // emite `proveedor_nombre` como string pre-armado que
                // expone apellido legal para los 17/22 proveedores sin
                // nombre_publico. Fase 2 PII-VIEW-TIGHT ajusta el RPC
                // post-launch.
                const enriched = await enrichServiceResultsWithDisplayName(filteredByFotos, supabase);
                setServices(enriched);
                // Ajuste del totalCount visible al número de cards que
                // realmente se renderizan post-filtro client-side (fotos
                // + mascota). El serverTotal queda como referencia pero
                // la UI prioriza el conteo honesto de lo mostrado.
                if (filteredByFotos.length !== rows.length) {
                    setTotalCount(filteredByFotos.length);
                }

                // Sugerir comunas alternativas si no hay resultados con la
                // comuna actual. Reuso el slug ya seleccionado (la
                // categoria es single-select, no hay ambiguedad).
                if (rows.length === 0 && currentComuna && currentCategoria) {
                    // Sprint tipo-cd (2026-09-15) — .error destructurado + log Sentry.
                    const { data: altData, error: altErr } = await supabase.rpc('buscar_servicios', {
                        p_categoria_slug: currentCategoria,
                        p_comuna: null, p_precio_max: null,
                        p_precio_min: null, p_texto: null, p_limit: 50, p_offset: 0,
                    });
                    logSupabaseError('ssr:explorar:sugerencias_alt_rpc', altErr, { categoria: currentCategoria, comuna: currentComuna });
                    if (altData && altData.length > 0) {
                        const comunas = Array.from(new Set(
                            (altData as any[]).map((s: any) => s.comuna).filter(Boolean)
                        )).slice(0, 4) as string[];
                        setComunasSugeridas(comunas);
                    }
                }
            } catch (err) {
                console.error('Error fetching services:', err);
                setFetchError(true);
            } finally {
                setLoading(false);
            }
        }

        run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queryKey, user?.id]);

    // goToPage actualiza la URL (lo que dispara el efecto de arriba)
    const goToPage = useCallback((p: number) => {
        const total = Math.ceil(totalCount / PAGE_SIZE);
        if (p < 1 || p > total) return;

        const query: Record<string, string> = {};
        if (filters.q) query.q = filters.q;
        if (filters.categoria) query.categoria = filters.categoria;
        if (filters.comuna) query.comuna = filters.comuna;
        if (filters.fecha) query.fecha = filters.fecha;
        if (filters.mascota && filters.mascota !== 'any') query.mascota = filters.mascota;
        if (filters.mascota === 'perro' && filters.tamano) query.tamano = filters.tamano;
        if (filters.precioMin) query.precioMin = filters.precioMin;
        if (filters.precioMax) query.precioMax = filters.precioMax;
        if (filters.orden && filters.orden !== 'relevancia') query.orden = filters.orden;
        if (filters.inclusiones.length > 0) query.inclusiones = filters.inclusiones.join(',');
        if (filters.modalidad.length > 0) query.modalidad = filters.modalidad.join(',');
        if (p > 1) query.pagina = String(p);

        router.push({ pathname: '/explorar', query }, undefined, { shallow: true });

        setTimeout(() => {
            gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
    }, [filters, router, totalCount]);

    // 5. Actualizar filtros (resetea a página 1) y guardar en localStorage
    const updateQueryParams = (newParams: Partial<typeof filters>) => {
        const combined = { ...filters, ...newParams };

        // Cleanup: cualquier cambio de categoria invalida inclusiones Y
        // modalidad — los slugs son category-specific y la URL no debe
        // quedar inconsistente. Cubre los tres casos relevantes:
        // null → cat, cat → null, cat A → cat B.
        if (
            newParams.categoria !== undefined &&
            newParams.categoria !== filters.categoria
        ) {
            combined.inclusiones = [];
            combined.modalidad = [];
        }

        const query: Record<string, string> = {};
        if (combined.q) query.q = combined.q;
        if (combined.categoria) query.categoria = combined.categoria;
        if (combined.comuna) query.comuna = combined.comuna;
        if (combined.fecha) query.fecha = combined.fecha;
        if (combined.mascota && combined.mascota !== 'any') query.mascota = combined.mascota;
        if (combined.mascota === 'perro' && combined.tamano) query.tamano = combined.tamano;
        if (combined.precioMin) query.precioMin = combined.precioMin;
        if (combined.precioMax) query.precioMax = combined.precioMax;
        if (combined.orden && combined.orden !== 'relevancia') query.orden = combined.orden;
        if (combined.inclusiones && combined.inclusiones.length > 0) query.inclusiones = combined.inclusiones.join(',');
        if (combined.modalidad && combined.modalidad.length > 0) query.modalidad = combined.modalidad.join(',');

        // Persist last search scopeado por user.id para que sesiones
        // distintas en el mismo browser no hereden filtros. Guests no
        // persisten (decisión de producto).
        if (typeof window !== 'undefined' && user?.id) {
            const key = `pawnecta_last_search:${user.id}`;
            if (Object.keys(query).length > 0) {
                localStorage.setItem(key, JSON.stringify(query));
            } else {
                localStorage.removeItem(key);
            }
        }

        router.push({ pathname: '/explorar', query }, undefined, { shallow: true });

        // Scroll to top so user sees results after filter change
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleClearFilters = () => {
        if (typeof window !== 'undefined' && user?.id) {
            localStorage.removeItem(`pawnecta_last_search:${user.id}`);
        }
        router.push({ pathname: '/explorar' }, undefined, { shallow: true });
    };

    const totalPaginas = Math.ceil(totalCount / PAGE_SIZE);
    const paginationItems = getPaginationItems(pagina, totalPaginas);

    const hasActiveFilters =
        filters.categoria !== null ||
        filters.mascota !== 'any' ||
        !!filters.precioMin ||
        !!filters.precioMax ||
        !!filters.q ||
        !!filters.comuna ||
        filters.inclusiones.length > 0 ||
        filters.modalidad.length > 0;

    const activeFiltersCount = [
        filters.categoria !== null,
        filters.mascota !== 'any',
        !!filters.precioMin || !!filters.precioMax,
        !!filters.q,
        !!filters.comuna,
        filters.inclusiones.length > 0,
        filters.modalidad.length > 0,
    ].filter(Boolean).length;

    return (
        <div className="min-h-screen bg-slate-50">
            <Head>
                <title>Explorar Servicios | Pawnecta</title>
                <meta name="description" content="Busca y encuentra proveedores, paseadores, entrenadores y veterinarios verificados en tu comuna." />
                <link rel="canonical" href="https://www.pawnecta.com/explorar" />
                <meta property="og:type" content="website" />
                <meta property="og:url" content="https://www.pawnecta.com/explorar" />
                <meta property="og:title" content="Explorar Servicios | Pawnecta" />
                <meta property="og:description" content="Busca y encuentra proveedores, paseadores, entrenadores y veterinarios verificados en tu comuna." />
                <meta property="og:image" content="https://www.pawnecta.com/og-image.jpg" />
                <meta property="og:locale" content="es_CL" />
                <meta property="og:site_name" content="Pawnecta" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content="Explorar Servicios | Pawnecta" />
                <meta name="twitter:description" content="Busca y encuentra proveedores verificados en tu comuna." />
                <meta name="twitter:image" content="https://www.pawnecta.com/og-image.jpg" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'BreadcrumbList',
                            itemListElement: [
                                { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://www.pawnecta.com/' },
                                { '@type': 'ListItem', position: 2, name: 'Explorar' },
                            ],
                        })
                    }}
                />
            </Head>

            {/* ── MOBILE: botón flotante Filtros ── */}
            {/* Sprint cookie-banner-fix hotfix (2026-11-30) — bottom-6 estático
                quedaba tapado cuando el CookieBanner (fixed bottom-0 z-50) era
                visible en /explorar mobile. Cubro con --cookie-banner-h como el
                resto de superficies sticky/fixed del repo (FeedbackWidget, CTA
                ficha, modales). Fallback 0px cuando el banner no está visible. */}
            <div className="lg:hidden fixed left-1/2 -translate-x-1/2 z-40 bottom-[calc(1.5rem+var(--cookie-banner-h,0px))]">
                <button
                    onClick={() => setMobileFiltersOpen(true)}
                    className="flex items-center gap-2 bg-slate-900 text-white font-medium tracking-wide px-6 py-3 rounded-full shadow-lg text-sm"
                >
                    <Filter size={15} />
                    Filtros
                    {hasActiveFilters && (
                        <span className="bg-accent-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
                            {activeFiltersCount}
                        </span>
                    )}
                </button>
            </div>

            {/* ── MOBILE: drawer desde abajo ── */}
            {mobileFiltersOpen && (
                <>
                    <div
                        className="lg:hidden fixed inset-0 bg-black/40 z-40"
                        onClick={() => setMobileFiltersOpen(false)}
                    />
                    <div role="dialog" aria-modal="true" aria-labelledby="mobile-filters-title" className="lg:hidden fixed left-0 right-0 z-50 bg-white rounded-t-2xl shadow-2xl max-h-[85vh] overflow-y-auto" style={{ bottom: 'var(--cookie-banner-h, 0px)' }}>
                        <div className="flex items-center justify-between p-5 border-b border-slate-100">
                            <h2 id="mobile-filters-title" className="text-base font-semibold text-slate-900">Filtros</h2>
                            <button
                                onClick={() => setMobileFiltersOpen(false)}
                                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-5">
                            <SidebarFiltros
                                filters={filters}
                                categories={categories}
                                onFilterChange={updateQueryParams}
                                onClear={handleClearFilters}
                                card={false}
                            />
                        </div>
                        <div className="p-5 border-t border-slate-100">
                            <button
                                onClick={() => setMobileFiltersOpen(false)}
                                className="w-full bg-accent-600 text-white font-medium tracking-wide py-3 rounded-xl hover:bg-accent-700 transition-colors"
                            >
                                {/* Sprint fix-explorar-ux (2026-11-19) — si hubo
                                    error de carga, "Ver 0 resultados" es
                                    engañoso; mostrar "Cerrar" en su lugar. */}
                                {fetchError ? 'Cerrar' : `Ver ${totalCount} resultado${totalCount !== 1 ? 's' : ''}`}
                            </button>
                        </div>
                    </div>
                </>
            )}

            {/* ── LAYOUT: 2 columnas ── */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex gap-8 items-start">

                    {/* SIDEBAR — solo desktop */}
                    <aside aria-label="Filtros" className="hidden lg:block w-72 shrink-0 sticky top-24">
                        <SidebarFiltros
                            filters={filters}
                            categories={categories}
                            onFilterChange={updateQueryParams}
                            onClear={handleClearFilters}
                            card={true}
                        />
                    </aside>

                    {/* ÁREA DE RESULTADOS */}
                    <div className="flex-1 min-w-0">

                        {/* Sprint SLIDER-CATEGORIAS (2026-12-01) — slider
                            SOLO en mobile (lg:hidden). En desktop el sidebar
                            de la izquierda ya muestra el selector de categoría
                            y se duplicaba. Mobile: sincroniza con el drawer
                            de filtros via `filters.categoria` como single
                            source of truth — ambos leen y escriben el mismo
                            state, así que cualquier cambio desde el drawer
                            se refleja aquí y viceversa (revisión PO 2026-12-01). */}
                        <div className="lg:hidden mb-6 -mx-4 sm:-mx-6">
                            <CategorySlider
                                categories={categories}
                                activeSlug={filters.categoria}
                                onSelect={(slug) => updateQueryParams({ categoria: slug })}
                                variant="filtro"
                            />
                        </div>

                        {/* Encabezado */}
                        {/* Sprint EXPLORAR-PRE-CAMPAÑA (2026-11-23) H4: H1 con
                            diferenciador concreto para tráfico pagado. Antes:
                            "Explorar en tu zona" (genérico). Ahora: resalta
                            "verificados + en tu zona + reservar hoy" que son
                            los 3 diferenciadores reales del producto. Subcopy
                            cuant con count real del server cuando aplica. */}
                        <div className="mb-6">
                            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1.5">
                                {filters.q ? `Resultados para "${filters.q}"` : (
                                    filters.categoria
                                        ? `${categories.find(c => c.slug === filters.categoria)?.nombre || 'Servicios'} en tu zona`
                                        : 'Encuentra cuidadores verificados en tu zona'
                                )}
                            </h1>
                            <p className="text-sm text-slate-500">
                                {totalCount > 0
                                    ? `${totalCount} ${totalCount === 1 ? 'profesional disponible' : 'profesionales disponibles'} para reservar hoy.`
                                    : 'Profesionales de confianza para tu mascota, disponibles en tu comuna.'}
                            </p>

                            {/* Sprint tiendas-nav (2026-12-03) — bridge discreto
                                a /tiendas. /explorar sigue siendo el buscador
                                de servicios; /tiendas es el directorio para
                                productos. Chip estilo CROSS_LINKS para no
                                competir visualmente con el hero. */}
                            <Link
                                href="/tiendas"
                                className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-accent-800 bg-slate-50 hover:bg-accent-50 border border-slate-200 hover:border-accent-200 px-3 py-1.5 rounded-full transition-colors"
                            >
                                ¿Buscas productos? Ver directorio de tiendas
                            </Link>

                            {/* PR2 sprint PRODUCTO-1 — cross-link por síntoma entre
                                categorías relacionadas (Adiestramiento ↔ Etología).
                                Chip discreto (no banner), preserva la comuna y demás
                                filtros del tutor via updateQueryParams. Aparece solo
                                cuando el filtro actual matchea una key de CROSS_LINKS.
                                Copy tuteo chileno. */}
                            {filters.categoria && CROSS_LINKS[filters.categoria] && (
                                <button
                                    type="button"
                                    onClick={() => updateQueryParams({ categoria: CROSS_LINKS[filters.categoria!].destino })}
                                    className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-accent-800 bg-slate-50 hover:bg-accent-50 border border-slate-200 hover:border-accent-200 px-3 py-1.5 rounded-full transition-colors"
                                    data-testid="cross-link-categoria"
                                >
                                    {CROSS_LINKS[filters.categoria].label}
                                </button>
                            )}
                        </div>

                        {/* ── Chips de filtros activos ── */}
                        {(filters.categoria !== null || filters.mascota !== 'any' ||
                            filters.comuna || filters.precioMin || filters.precioMax || filters.fecha ||
                            filters.modalidad.length > 0) && (
                                <div className="flex flex-wrap gap-2 mb-4">

                                    {filters.categoria && (
                                        <span className="inline-flex items-center gap-1.5 bg-accent-50 border border-accent-200 text-accent-800 text-xs font-normal px-3 py-1.5 rounded-full">
                                            {categories.find(c => c.slug === filters.categoria)?.nombre ?? filters.categoria}
                                            <button
                                                onClick={() => updateQueryParams({ categoria: null })}
                                                className="text-accent-700 hover:text-accent-900 leading-none ml-0.5"
                                                aria-label="Quitar categoría"
                                            >×</button>
                                        </span>
                                    )}

                                    {filters.modalidad.map(modSlug => {
                                        const campoMod = filters.categoria
                                            ? CAMPOS_POR_CATEGORIA[filters.categoria]?.find(c => c.key === 'modalidad')
                                            : null;
                                        const label = campoMod?.opciones?.find(o => o.value === modSlug)?.label ?? modSlug;
                                        return (
                                            <span key={modSlug} className="inline-flex items-center gap-1.5 bg-accent-50 border border-accent-200 text-accent-800 text-xs font-normal px-3 py-1.5 rounded-full">
                                                {label}
                                                <button
                                                    onClick={() => updateQueryParams({ modalidad: filters.modalidad.filter(s => s !== modSlug) })}
                                                    className="text-accent-700 hover:text-accent-900 leading-none ml-0.5"
                                                    aria-label={`Quitar modalidad ${label}`}
                                                >×</button>
                                            </span>
                                        );
                                    })}

                                    {filters.comuna && (
                                        <span className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-normal px-3 py-1.5 rounded-full">
                                            <MapPin size={11} className="text-slate-500 shrink-0" /> {filters.comuna}
                                            <button
                                                onClick={() => updateQueryParams({ comuna: '' })}
                                                className="text-slate-500 hover:text-slate-900 leading-none ml-0.5"
                                            >×</button>
                                        </span>
                                    )}

                                    {filters.mascota !== 'any' && (
                                        <span className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-normal px-3 py-1.5 rounded-full">
                                            {filters.mascota === 'perro' ? <Dog size={11} className="text-slate-500 shrink-0" /> : filters.mascota === 'gato' ? <Cat size={11} className="text-slate-500 shrink-0" /> : <PawPrint size={11} className="text-slate-500 shrink-0" />}
                                            {filters.mascota === 'perro' ? 'Perros' : filters.mascota === 'gato' ? 'Gatos' : 'Otro'}
                                            <button
                                                onClick={() => updateQueryParams({ mascota: 'any', tamano: null })}
                                                className="text-slate-500 hover:text-slate-900 leading-none ml-0.5"
                                            >×</button>
                                        </span>
                                    )}

                                    {(filters.precioMin || filters.precioMax) && (
                                        <span className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-normal px-3 py-1.5 rounded-full">
                                            <DollarSign size={11} className="text-slate-500 shrink-0" /> ${filters.precioMin || '0'} – ${filters.precioMax || '∞'}
                                            <button
                                                onClick={() => updateQueryParams({ precioMin: '', precioMax: '' })}
                                                className="text-slate-500 hover:text-slate-900 leading-none ml-0.5"
                                            >×</button>
                                        </span>
                                    )}

                                    {filters.fecha && (
                                        <span className="inline-flex items-center gap-1.5 bg-accent-50 border border-accent-200 text-accent-800 text-xs font-normal px-3 py-1.5 rounded-full">
                                            📅 {new Date(filters.fecha + 'T12:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}
                                            <button
                                                onClick={() => updateQueryParams({ fecha: '' })}
                                                className="text-accent-700 hover:text-accent-900 leading-none ml-0.5"
                                            >×</button>
                                        </span>
                                    )}
                                </div>
                            )}

                        {/* Error de carga */}
                        {!loading && fetchError && (
                            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                                <p className="text-slate-500 mb-3">No se pudieron cargar los servicios.</p>
                                <button
                                    onClick={() => { setFetchError(false); setLoading(true); }}
                                    className="text-sm text-accent-700 font-medium hover:underline"
                                >
                                    Reintentar
                                </button>
                            </div>
                        )}

                        {/* Grilla */}
                        {!fetchError && loading ? (
                            <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                                <ServiceSkeleton />
                                <ServiceSkeleton />
                                <ServiceSkeleton />
                                <ServiceSkeleton />
                            </div>
                        ) : !fetchError && services.length === 0 ? (
                            (() => {
                                const hasActiveFilters =
                                    filters.categoria !== null ||
                                    !!filters.comuna ||
                                    filters.mascota !== 'any' ||
                                    !!filters.precioMin ||
                                    !!filters.precioMax ||
                                    filters.inclusiones.length > 0 ||
                                    filters.modalidad.length > 0;
                                // Sprint 4 Fase 3: cuando hay inclusiones marcadas
                                // y el resultado es vacio, el quick-fix de mayor
                                // payoff es aflojar ese filtro (los demas suelen
                                // ser "core" — categoria/comuna). Banner dedicado
                                // con CTA explicito a quitarlas.
                                const inclusionesActivas = filters.inclusiones.length > 0;
                                return hasActiveFilters ? (
                                    /* RAMA A: filtros activos, sin match */
                                    <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
                                        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-100 mx-auto mb-6">
                                            <Search size={28} className="text-slate-300" />
                                        </div>
                                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                                            {filters.comuna ? `Sin resultados en ${filters.comuna} ` : 'Sin resultados con estos filtros'}
                                        </h3>
                                        {inclusionesActivas ? (
                                            <>
                                                <p className="text-slate-500 mt-2 max-w-md mx-auto text-sm">
                                                    Ningún servicio cumple todos los requisitos seleccionados. Prueba quitando alguno.
                                                </p>
                                                <div className="flex flex-wrap justify-center gap-2 mt-4">
                                                    <button
                                                        onClick={() => updateQueryParams({ inclusiones: [] })}
                                                        className="inline-flex px-4 py-2 bg-accent-50 text-accent-800 font-medium rounded-full text-sm border border-accent-200 hover:bg-accent-100 transition-colors"
                                                    >
                                                        Quitar inclusiones
                                                    </button>
                                                </div>
                                            </>
                                        ) : comunasSugeridas.length > 0 ? (
                                            <>
                                                <p className="text-slate-500 mt-2 max-w-md mx-auto text-sm">
                                                    Hay proveedores disponibles en comunas cercanas:
                                                </p>
                                                <div className="flex flex-wrap justify-center gap-2 mt-4">
                                                    {comunasSugeridas.map(c => (
                                                        <button
                                                            key={c}
                                                            onClick={() => updateQueryParams({ comuna: c })}
                                                            className="inline-flex px-4 py-2 border border-slate-200 rounded-full text-sm text-slate-700 hover:bg-accent-50 hover:border-accent-600 hover:text-accent-600 transition-colors"
                                                        >
                                                            {c}
                                                        </button>
                                                    ))}
                                                </div>
                                            </>
                                        ) : (
                                            <p className="text-slate-500 mt-2 max-w-md mx-auto text-sm">
                                                Intenta ajustar los filtros o ampliar la búsqueda.
                                            </p>
                                        )}
                                        {/* Sprint E-2 UX-2 (2026-09-15) — removido el
                                            CTA "¿Eres proveedor? Publica tu servicio →"
                                            duplicado del bloque sin-resultados. El CTA
                                            de registro proveedor vive solo en Header +
                                            Footer del sitio. */}
                                        <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
                                            <button onClick={handleClearFilters} className="px-6 py-2.5 border border-slate-200 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-colors text-sm">
                                                Ver todos los servicios
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    /* RAMA B: sin filtros, estado pre-lanzamiento */
                                    <ExplorarPrelaunch />
                                );
                            })()
                        ) : fetchError ? null : (
                            // Sprint fix-explorar-ux (2026-11-19) — fetchError
                            // ya muestra su propio bloque de error arriba
                            // (L758); no renderizar también la barra "0
                            // resultados" + grid vacío. Antes aparecían ambos
                            // estados excluyentes al mismo tiempo.
                            <>
                                {/* Barra: conteo + orden + toggle vista */}
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                                    <p className="text-slate-500 font-medium shrink-0">
                                        {totalCount} resultado{totalCount !== 1 ? 's' : ''}
                                        {totalPaginas > 1 && vista === 'lista' && (
                                            <span className="text-slate-500 font-normal ml-1">
                                                — página {pagina} de {totalPaginas}
                                            </span>
                                        )}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-auto w-full sm:w-auto">
                                        {/* Toggle Lista / Mapa */}
                                        <div role="radiogroup" aria-label="Vista de resultados" className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
                                            <button
                                                role="radio"
                                                aria-checked={vista === 'lista'}
                                                onClick={() => setVista('lista')}
                                                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${vista === 'lista'
                                                    ? 'bg-slate-900 text-white'
                                                    : 'text-slate-600 hover:bg-slate-50'
                                                    }`}
                                                aria-label="Vista lista"
                                            >
                                                <List size={14} />
                                                <span className="hidden sm:inline">Lista</span>
                                            </button>
                                            <button
                                                role="radio"
                                                aria-checked={vista === 'mapa'}
                                                onClick={() => setVista('mapa')}
                                                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${vista === 'mapa'
                                                    ? 'bg-slate-900 text-white'
                                                    : 'text-slate-600 hover:bg-slate-50'
                                                    }`}
                                                aria-label="Vista mapa"
                                            >
                                                <Map size={14} />
                                                <span className="hidden sm:inline">Mapa</span>
                                            </button>
                                        </div>
                                        {vista === 'lista' && (
                                            <label htmlFor="explorar-orden" className="text-sm font-medium text-slate-500 sr-only sm:not-sr-only">Ordenar por:</label>
                                        )}
                                        {vista === 'lista' && (
                                            <select
                                                id="explorar-orden"
                                                value={filters.orden}
                                                onChange={(e) => updateQueryParams({ orden: e.target.value as any })}
                                                className="w-full sm:w-auto border border-slate-200 bg-white rounded-xl px-3 py-2 text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 transition-colors cursor-pointer appearance-none"
                                            >
                                                <option value="relevancia">Mejor coincidencia</option>
                                                <option value="rating">Mejor evaluados</option>
                                                <option value="precio_asc">Menor precio</option>
                                                <option value="precio_desc">Mayor precio</option>
                                            </select>
                                        )}
                                    </div>
                                </div>

                                {/* Grilla de resultados o Mapa */}
                                {vista === 'mapa' ? (
                                    <CaregiverMap services={services} />
                                ) : (
                                    <>
                                        {/* Sprint E-2 UX-1 + EMPTY-STATES (2026-09-15):
                                            solo 2 tarjetas de relleno máximo y solo cuando
                                            hay <3 servicios reales — antes rellenaba hasta
                                            12 (spam). Ver ACTA E / BACKLOG UX-1. */}
                                        {pagina === 1 && services.length > 0 && services.length < 3 && (
                                            <p className="text-sm text-slate-500 italic mb-4">
                                                Aún hay pocos proveedores en esta categoría — te mostramos algunos ejemplos de lo que podrías encontrar acá cuando la oferta crezca.
                                            </p>
                                        )}
                                        <div ref={gridRef} className="grid gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                                            {/* Sprint lh-lcp-explorar (2026-11-27) — AUDIT-LH Fix 2.
                                                Primera card en viewport = LCP element típico. Pasar
                                                priority=true solo a la primera card de la página 1 para
                                                que next/Image emita <link rel="preload" as="image"> en
                                                el <head>. Resto queda loading="lazy" por default. */}
                                            {services.map((service, idx) => (
                                                <ServiceCard
                                                    key={service.servicio_id}
                                                    service={service}
                                                    priority={pagina === 1 && idx === 0}
                                                />
                                            ))}
                                            {pagina === 1 && services.length > 0 && services.length < 3 && (() => {
                                                // Cap 2 fillers máximo, solo cuando hay <3
                                                // servicios reales. Antes: hasta 11 fillers
                                                // hasta llegar a 12 en el grid (spam). Ver
                                                // UX-1 + EMPTY-STATES BACKLOG.
                                                const ROTATION_SLUGS = ['cuidado', 'guarderia', 'paseos', 'peluqueria', 'adiestramiento', 'veterinario', 'traslado', 'fotografia'];
                                                const filterSlug = filters.categoria;
                                                const cantidad = Math.min(2, 3 - services.length);
                                                return Array.from({ length: cantidad }).map((_, i) => (
                                                    <ServicePlaceholderCard
                                                        key={`placeholder-${i}`}
                                                        categoriaSlug={filterSlug || ROTATION_SLUGS[i % ROTATION_SLUGS.length]}
                                                        comuna={filters.comuna || undefined}
                                                        variant="full"
                                                    />
                                                ));
                                            })()}
                                        </div>
                                    </>
                                )}

                                {/* Controles de paginación — solo en vista lista */}
                                {vista === 'lista' && totalPaginas > 1 && (
                                    <div className="mt-10 flex items-center justify-center gap-1.5">
                                        <button
                                            onClick={() => goToPage(pagina - 1)}
                                            disabled={pagina === 1}
                                            className={`flex items-center gap-1 border border-slate-200 text-slate-700 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${pagina === 1 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-slate-50'}`}
                                            aria-label="Página anterior"
                                        >
                                            <ChevronLeft size={16} />
                                            <span className="hidden sm:inline">Anterior</span>
                                        </button>

                                        <div className="hidden sm:flex items-center gap-1.5">
                                            {paginationItems.map((item, idx) =>
                                                item === "..." ? (
                                                    <span key={`ellipsis-${idx}`} className="px-2 py-2 text-slate-500 text-sm select-none">…</span>
                                                ) : (
                                                    <button
                                                        key={item}
                                                        onClick={() => goToPage(item as number)}
                                                        className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${item === pagina ? 'bg-accent-600 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                                                        aria-current={item === pagina ? 'page' : undefined}
                                                    >
                                                        {item}
                                                    </button>
                                                )
                                            )}
                                        </div>

                                        <span className="sm:hidden rounded-lg px-3 py-2 text-sm font-medium bg-accent-600 text-white">
                                            {pagina}
                                        </span>

                                        <button
                                            onClick={() => goToPage(pagina + 1)}
                                            disabled={pagina === totalPaginas}
                                            className={`flex items-center gap-1 border border-slate-200 text-slate-700 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${pagina === totalPaginas ? 'opacity-40 cursor-not-allowed' : 'hover:bg-slate-50'}`}
                                            aria-label="Página siguiente"
                                        >
                                            <span className="hidden sm:inline">Siguiente</span>
                                            <ChevronRight size={16} />
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Sprint E-2 UX-2 (2026-09-15) — removida la sección CTA
                Proveedores del final de /explorar. El CTA de registro
                proveedor vive solo en Header + Footer del sitio, no en
                secciones laterales/bottom banners de páginas de contenido. */}
        </div>
    );
}
