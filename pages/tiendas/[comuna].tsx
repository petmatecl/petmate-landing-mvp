// Sprint TIENDAS opción A PR H (2026-12-03). Landing SEO
// `/tiendas/[comuna]` — pieza 4 del plan.
//
// Patrón: getStaticPaths genera una ruta por cada comuna que tiene al
// menos una tienda; getStaticProps filtra el listado + ISR revalidate
// 300s. La página es casi idéntica a `/tiendas` pero PRE-filtrada por
// la comuna del path, y con `<title>` + `<meta description>` +
// JSON-LD `LocalBusiness`/`ItemList` para que Google indexe landings
// locales ("tiendas para mascotas en providencia", etc.).
//
// Fallback: `'blocking'` para que una comuna que aparezca por primera
// vez tras un signup nuevo se renderice server-side en el primer hit
// y luego quede cacheada.
//
// Slug de la comuna normalizado: lowercase + sin tildes + espacios a
// '-'. Ej. "La Florida" → "la-florida", "Ñuñoa" → "nunoa". El valor
// de BD mantiene las tildes + mayúsculas; el slug es solo para URL.

import type { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Store, Search, MapPin, ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import TiendaCard from '../../components/Tiendas/TiendaCard';
import { esTienda, type TiendaData, type TipoPerfil, type TiendaTipo, type TiendaHorario } from '../../lib/types/tienda';

interface Props {
    comunaSlug: string;
    comunaLabel: string;
    tiendas: TiendaData[];
}

function slugify(s: string): string {
    return s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

export default function TiendasPorComunaPage({ comunaSlug, comunaLabel, tiendas }: Props) {
    const [searchText, setSearchText] = useState('');
    const [filterTipo, setFilterTipo] = useState<'todas' | TiendaTipo>('todas');

    const filtradas = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return tiendas.filter(t => {
            if (filterTipo !== 'todas' && t.tienda_tipo !== filterTipo) return false;
            if (q) {
                const haystack = [t.nombre_publico || '', t.bio || ''].join(' ').toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [tiendas, searchText, filterTipo]);

    const title = `Tiendas para mascotas en ${comunaLabel} | Pawnecta`;
    const description = `Encuentra tiendas de productos para mascotas en ${comunaLabel}: alimento, accesorios, juguetes y más, de locales físicos y online, verificadas por Pawnecta.`;

    // JSON-LD ItemList — Google indexa landings locales mejor cuando
    // el HTML declara un listado estructurado. Solo las tiendas con
    // nombre_publico + comuna confirmada.
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Tiendas para mascotas en ${comunaLabel}`,
        itemListElement: tiendas.slice(0, 20).map((t, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
                '@type': 'LocalBusiness',
                name: t.nombre_publico,
                address: t.comuna ? { '@type': 'PostalAddress', addressLocality: t.comuna } : undefined,
                url: `https://www.pawnecta.com/tienda/${t.id}`,
            },
        })),
    };

    return (
        <>
            <Head>
                <title>{title}</title>
                <meta name="description" content={description} />
                <meta property="og:title" content={title} />
                <meta property="og:description" content={description} />
                <meta property="og:type" content="website" />
                <link rel="canonical" href={`https://www.pawnecta.com/tiendas/${comunaSlug}`} />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
            </Head>
            <main className="min-h-screen bg-slate-50">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
                    <Link
                        href="/tiendas"
                        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-4"
                    >
                        <ArrowLeft size={16} /> Todas las tiendas
                    </Link>
                    <header className="mb-8">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent-50 border border-accent-200 rounded-full text-accent-700 text-xs font-medium mb-3">
                            <Store size={14} /> Tiendas en {comunaLabel}
                        </div>
                        <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight mb-2">
                            Tiendas para mascotas en {comunaLabel}
                        </h1>
                        <p className="text-slate-600 max-w-2xl">
                            {tiendas.length === 0
                                ? `Aún no tenemos tiendas registradas en ${comunaLabel}. Estamos sumando nuevas cada semana.`
                                : `${tiendas.length} ${tiendas.length === 1 ? 'tienda registrada' : 'tiendas registradas'} en ${comunaLabel}. Compara horarios, ubicación y productos.`}
                        </p>
                    </header>

                    {tiendas.length > 0 && (
                        <div className="bg-white border border-slate-200 rounded-2xl p-4 md:p-5 mb-6 shadow-sm">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                    <input
                                        type="text"
                                        value={searchText}
                                        onChange={e => setSearchText(e.target.value)}
                                        placeholder="Buscar por nombre o descripción"
                                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent-500 focus:border-transparent"
                                    />
                                </div>
                                <select
                                    value={filterTipo}
                                    onChange={e => setFilterTipo(e.target.value as 'todas' | TiendaTipo)}
                                    className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent-500 bg-white"
                                >
                                    <option value="todas">Todos los tipos de tienda</option>
                                    <option value="fisica">Solo tiendas físicas</option>
                                    <option value="virtual">Solo tiendas online</option>
                                    <option value="ambas">Físicas y online</option>
                                </select>
                            </div>
                        </div>
                    )}

                    {filtradas.length === 0 && tiendas.length > 0 && (
                        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
                            <Store size={32} className="mx-auto text-slate-400 mb-3" />
                            <p className="text-sm">No encontramos tiendas con esos filtros en {comunaLabel}.</p>
                        </div>
                    )}

                    {tiendas.length === 0 && (
                        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
                            <MapPin size={32} className="mx-auto text-slate-400 mb-3" />
                            <p className="text-slate-700 font-medium mb-1">Sé el primero en {comunaLabel}</p>
                            <p className="text-sm text-slate-500 mb-4">
                                Si tienes una tienda para mascotas en esta comuna, publica tu ficha gratis.
                            </p>
                            <Link
                                href="/register?rol=proveedor"
                                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-accent-600 rounded-xl hover:bg-accent-700 transition-colors"
                            >
                                Publicar mi tienda
                            </Link>
                        </div>
                    )}

                    {filtradas.length > 0 && (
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

export const getStaticPaths: GetStaticPaths = async () => {
    // Sprint pv-no-static (2026-12-11) — skip static generation en previews
    // para proteger el Disk IO Budget de Supabase staging.
    if (process.env.VERCEL_ENV === 'preview') {
        return { paths: [], fallback: 'blocking' };
    }
    // Sprint tiendas-off (2026-12-03) — gate TIENDAS_ENABLED. En prod cero
    // paths pre-generados → cualquier request a /tiendas/[comuna] cae a
    // getStaticProps que también lo bloquea. Staging + previews encendido.
    const { TIENDAS_ENABLED } = await import('../../lib/featureFlags');
    if (!TIENDAS_ENABLED) {
        // Sprint hf-tiendas-gate (2026-12-04) — era `fallback: false`, lo
        // que hacía que Next desregistrara la ruta del routing table y el
        // request cayera al catch-all `pages/[categoria]/[comuna].tsx`
        // (observado en prod: /tiendas/providencia → 200 vacío vía esa
        // ruta). Con 'blocking' la ruta queda registrada y getStaticProps
        // (que también gatea con notFound) responde 404 directo.
        return { paths: [], fallback: 'blocking' };
    }
    try {
        const { data, error } = await supabase
            .from('proveedores_publicos')
            .select('comuna, tipo_perfil');

        if (error || !data) {
            return { paths: [], fallback: 'blocking' };
        }

        const comunasConTienda = new Set<string>();
        data.forEach(row => {
            if (row.comuna && esTienda(row.tipo_perfil as string)) {
                comunasConTienda.add(row.comuna as string);
            }
        });

        const paths = Array.from(comunasConTienda).map(c => ({
            params: { comuna: slugify(c) },
        }));

        return { paths, fallback: 'blocking' };
    } catch (e) {
        console.error('Error en getStaticPaths de /tiendas/[comuna]', e);
        return { paths: [], fallback: 'blocking' };
    }
};

export const getStaticProps: GetStaticProps<Props> = async (context) => {
    // Sprint tiendas-off (2026-12-03) — mismo gate que getStaticPaths.
    const { TIENDAS_ENABLED } = await import('../../lib/featureFlags');
    if (!TIENDAS_ENABLED) {
        return { notFound: true, revalidate: 60 };
    }

    const comunaSlug = context.params?.comuna as string;
    if (!comunaSlug) {
        return { notFound: true };
    }

    try {
        const { data, error } = await supabase
            .from('proveedores_publicos')
            .select(`
                id, nombre_publico, foto_perfil, bio, comuna,
                tipo_perfil, tienda_tipo, tienda_direccion, tienda_horario,
                tienda_sitio_web, tienda_zona_despacho, tienda_lat, tienda_lng,
                rut_verificado
            `);

        if (error || !data) {
            return { notFound: true, revalidate: 60 };
        }

        // Match comuna por slug normalizado. Reversibilidad perfecta no
        // es posible (perdemos tildes + mayúsculas) — el label real se
        // recupera del PRIMER row que matchea el slug, preservando la
        // forma original guardada en BD.
        const matchingRows = data.filter(row => {
            if (!row.comuna) return false;
            if (!esTienda(row.tipo_perfil as string)) return false;
            return slugify(row.comuna as string) === comunaSlug;
        });

        if (matchingRows.length === 0) {
            return { notFound: true, revalidate: 60 };
        }

        const comunaLabel = matchingRows[0]!.comuna as string;

        const tiendas: TiendaData[] = matchingRows.map(row => ({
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
            verificado: Boolean(row.rut_verificado),
        }));

        return {
            props: { comunaSlug, comunaLabel, tiendas },
            revalidate: 300,
        };
    } catch (e) {
        console.error('Error en getStaticProps de /tiendas/[comuna]', e);
        return { notFound: true, revalidate: 60 };
    }
};
