// Sprint TIENDAS opción A PR F (2026-12-03). Directorio público de tiendas
// `/tiendas` — pieza 2 del plan, buscador/listado dedicado.
//
// Decisión URL dedicada (vs toggle en /explorar): /explorar queda limpio
// para buscador de servicios; /tiendas es buscador de tiendas. Fetch
// alternativo (proveedores_publicos filter tipo_perfil) sin tocar el
// RPC buscar_servicios ni la UI del SidebarFiltros actual.
//
// SSR con getStaticProps + ISR revalidate 300s. Patrón idéntico a las
// landings SEO del repo. Filtros client-side (comuna + tienda_tipo +
// búsqueda text) para no requerir RPC nuevo.
//
// Pendiente del sprint (otros PRs):
// - Toggle en /explorar que linkee a /tiendas (nav bridge).
// - Admin filter tiendas en /admin/proveedores (PR G).
// - Landing SEO /tiendas/[comuna] (PR H, requiere generateStaticPaths).
// - Mapa colores categoría tiendas (PR I, chico).

import type { GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Store, Search, MapPin, Globe } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import TiendaCard from '../../components/Tiendas/TiendaCard';
import { esTienda, type TiendaData, type TipoPerfil, type TiendaTipo, type TiendaHorario } from '../../lib/types/tienda';

interface Props {
    tiendas: TiendaData[];
}

export default function TiendasDirectorioPage({ tiendas }: Props) {
    const [searchText, setSearchText] = useState('');
    const [filterComuna, setFilterComuna] = useState<string>('');
    const [filterTipo, setFilterTipo] = useState<'todas' | TiendaTipo>('todas');

    const comunasDisponibles = useMemo(() => {
        const set = new Set<string>();
        tiendas.forEach(t => {
            if (t.comuna) set.add(t.comuna);
        });
        return Array.from(set).sort();
    }, [tiendas]);

    const filtradas = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return tiendas.filter(t => {
            if (filterComuna && t.comuna !== filterComuna) return false;
            if (filterTipo !== 'todas' && t.tienda_tipo !== filterTipo) return false;
            if (q) {
                const haystack = [
                    t.nombre_publico || '',
                    t.bio || '',
                    t.comuna || '',
                ].join(' ').toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [tiendas, searchText, filterComuna, filterTipo]);

    return (
        <>
            <Head>
                <title>Tiendas para mascotas en Chile | Pawnecta</title>
                <meta name="description" content="Directorio de tiendas de productos para mascotas en Chile. Encuentra alimento, accesorios, juguetes y más en tiendas físicas y online verificadas por Pawnecta." />
                <meta property="og:title" content="Tiendas para mascotas en Chile | Pawnecta" />
                <meta property="og:description" content="Directorio de tiendas de productos para mascotas en Chile." />
                <meta property="og:type" content="website" />
            </Head>
            <main className="min-h-screen bg-slate-50">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
                    <header className="mb-8">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent-50 border border-accent-200 rounded-full text-accent-700 text-xs font-medium mb-3">
                            <Store size={14} /> Directorio de tiendas
                        </div>
                        <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight mb-2">
                            Tiendas para mascotas
                        </h1>
                        <p className="text-slate-600 max-w-2xl">
                            Encuentra tiendas verificadas con productos para tu mascota en Chile. Físicas y online.
                        </p>
                    </header>

                    {/* Filtros */}
                    <section className="bg-white rounded-xl border border-slate-200 p-4 md:p-5 mb-6 shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <label className="relative flex items-center">
                                <Search size={16} className="absolute left-3 text-slate-400" aria-hidden="true" />
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder="Buscar tienda..."
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
                                    aria-label="Buscar tienda"
                                />
                            </label>
                            <label className="relative flex items-center">
                                <MapPin size={16} className="absolute left-3 text-slate-400 pointer-events-none" aria-hidden="true" />
                                <select
                                    value={filterComuna}
                                    onChange={(e) => setFilterComuna(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-500 focus:border-accent-500 bg-white"
                                    aria-label="Filtrar por comuna"
                                >
                                    <option value="">Todas las comunas</option>
                                    {comunasDisponibles.map(c => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                            </label>
                            <label className="relative flex items-center">
                                <Globe size={16} className="absolute left-3 text-slate-400 pointer-events-none" aria-hidden="true" />
                                <select
                                    value={filterTipo}
                                    onChange={(e) => setFilterTipo(e.target.value as 'todas' | TiendaTipo)}
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-500 focus:border-accent-500 bg-white"
                                    aria-label="Filtrar por tipo"
                                >
                                    <option value="todas">Todos los tipos</option>
                                    <option value="fisica">Tiendas físicas</option>
                                    <option value="virtual">Tiendas online</option>
                                    <option value="ambas">Física + online</option>
                                </select>
                            </label>
                        </div>
                    </section>

                    {/* Resultados */}
                    {filtradas.length === 0 ? (
                        <section className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 text-slate-400 mb-4">
                                <Store size={28} strokeWidth={1.5} aria-hidden="true" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 mb-2">
                                No encontramos tiendas con estos filtros
                            </h3>
                            <p className="text-sm text-slate-500 mb-5">
                                Prueba quitar algún filtro o cambiar el término de búsqueda.
                            </p>
                            <Link
                                href="/register?rol=proveedor"
                                className="inline-flex items-center justify-center h-10 rounded-xl bg-accent-600 px-5 text-sm font-semibold text-white hover:bg-accent-700 transition-colors"
                            >
                                Publicar mi tienda
                            </Link>
                        </section>
                    ) : (
                        <>
                            <p className="text-sm text-slate-500 mb-4">
                                {filtradas.length} {filtradas.length === 1 ? 'tienda' : 'tiendas'}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                                {filtradas.map(t => (
                                    <TiendaCard key={t.id} tienda={t} />
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </main>
        </>
    );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
    // Sprint tiendas-off (2026-12-03) — gate TIENDAS_ENABLED. En prod
    // responde 404 hasta GO visual del PO. Staging + previews encendido.
    const { TIENDAS_ENABLED } = await import('../../lib/featureFlags');
    if (!TIENDAS_ENABLED) {
        return { notFound: true, revalidate: 60 };
    }

    try {
        const { data, error } = await supabase
            .from('proveedores_publicos')
            .select(`
                id, nombre_publico, foto_perfil, bio, comuna,
                tipo_perfil, tienda_tipo, tienda_direccion, tienda_horario,
                tienda_sitio_web, tienda_zona_despacho, tienda_lat, tienda_lng,
                verificacion_estado
            `);

        if (error || !data) {
            console.error('Error en getStaticProps de /tiendas', error);
            return { props: { tiendas: [] }, revalidate: 60 };
        }

        // Guard: solo tipo_perfil='tienda'|'ambos'. El filter sql podría
        // hacerlo server-side (más eficiente) pero la vista proveedores_publicos
        // no permite OR sobre 2 valores con eq() — usamos .in() en lugar. Para
        // mantener el patrón declarativo del repo, filtramos en client-side
        // sobre el fetch completo, que para el volumen esperado (<500 tiendas
        // en launch) es trivial.
        const tiendas: TiendaData[] = data
            .filter(row => esTienda(row.tipo_perfil))
            .map(row => ({
                id: row.id as string,
                nombre_publico: (row.nombre_publico as string | null) ?? null,
                logo: (row.foto_perfil as string | null) ?? null,
                bio: (row.bio as string | null) ?? null,
                comuna: (row.comuna as string | null) ?? null,
                tipo_perfil: row.tipo_perfil as TipoPerfil,
                tienda_tipo: row.tienda_tipo as TiendaTipo,
                tienda_direccion: (row.tienda_direccion as string | null) ?? null,
                tienda_horario: (row.tienda_horario as TiendaHorario | null) ?? null,
                tienda_sitio_web: (row.tienda_sitio_web as string | null) ?? null,
                tienda_zona_despacho: (row.tienda_zona_despacho as string[] | null) ?? null,
                tienda_lat: (row.tienda_lat as number | null) ?? null,
                tienda_lng: (row.tienda_lng as number | null) ?? null,
                verificacion_estado: (row.verificacion_estado as TiendaData['verificacion_estado']) ?? 'sin_enviar',
            }));

        return {
            props: { tiendas },
            revalidate: 300,
        };
    } catch (e) {
        console.error('Error en getStaticProps de /tiendas', e);
        return { props: { tiendas: [] }, revalidate: 60 };
    }
};
