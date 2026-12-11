import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Button from '../../components/UI/Button';
import { GetStaticProps, GetStaticPaths } from 'next';
import { supabase } from '../../lib/supabaseClient';
import { mapRpcToServiceResult } from '../../lib/serviceMapper';
import { enrichServiceResultsWithDisplayName } from '../../lib/enrichProveedorNombre';
import { logSupabaseError } from '../../lib/logSupabaseError';
import ServiceCard, { ServiceResult } from '../../components/Explore/ServiceCard';
import ServicePlaceholderCard from '../../components/Explore/ServicePlaceholderCard';
import Breadcrumb from '../../components/Shared/Breadcrumb';
import { buildRegisterUrl } from '../../lib/placeholderCopy';
import { Sparkles, ArrowRight } from 'lucide-react';

// --- Comunas for SEO ---
export const COMUNAS_SEO: { slug: string; name: string }[] = [
    { slug: 'providencia', name: 'Providencia' },
    { slug: 'las-condes', name: 'Las Condes' },
    { slug: 'nunoa', name: 'Ñuñoa' },
    { slug: 'vitacura', name: 'Vitacura' },
    { slug: 'santiago', name: 'Santiago' },
    { slug: 'maipu', name: 'Maipú' },
    { slug: 'la-florida', name: 'La Florida' },
    { slug: 'san-miguel', name: 'San Miguel' },
    { slug: 'macul', name: 'Macul' },
    { slug: 'la-reina', name: 'La Reina' },
    { slug: 'lo-barnechea', name: 'Lo Barnechea' },
    { slug: 'penalolen', name: 'Peñalolén' },
    { slug: 'pudahuel', name: 'Pudahuel' },
    { slug: 'quilicura', name: 'Quilicura' },
    { slug: 'estacion-central', name: 'Estación Central' },
];

// --- Utility functions ---
export function comunaToSlug(nombre: string): string {
    return nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
}

export function slugToComuna(slug: string): string {
    // Map of common slugs to proper names
    const COMUNAS: Record<string, string> = {
        'providencia': 'Providencia',
        'las-condes': 'Las Condes',
        'nunoa': 'Ñuñoa',
        'vitacura': 'Vitacura',
        'santiago': 'Santiago',
        'maipu': 'Maipú',
        'la-florida': 'La Florida',
        'san-miguel': 'San Miguel',
        'macul': 'Macul',
        'la-reina': 'La Reina',
        'lo-barnechea': 'Lo Barnechea',
        'penalolen': 'Peñalolén',
        'pudahuel': 'Pudahuel',
        'quilicura': 'Quilicura',
        'estacion-central': 'Estación Central',
        'cerrillos': 'Cerrillos',
        'renca': 'Renca',
        'conchali': 'Conchalí',
        'huechuraba': 'Huechuraba',
        'independencia': 'Independencia',
    };
    return COMUNAS[slug] || slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

interface Props {
    categoria: { nombre: string; slug: string; icono: string } | null;
    comuna: string;
    services: ServiceResult[];
    // Sprint tipo-cd v2 — flag de degradación: true si el getStaticProps
    // no pudo cargar categoría/servicios por error transitorio. En vez de
    // afirmar "no hay proveedores en esta comuna" (que es información falsa
    // si la query falló), la UI muestra estado de error + CTA a /explorar.
    errorLoading?: boolean;
}

export default function CategoriaComuna({ categoria, comuna, services, errorLoading }: Props) {
    if (errorLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
                <div className="text-center max-w-md">
                    <h1 className="text-xl font-semibold text-slate-900 mb-3">No pudimos cargar esta página</h1>
                    <p className="text-slate-500 mb-6">Tuvimos un problema temporal al leer los datos. Intenta explorar todas las categorías o vuelve a cargar en unos minutos.</p>
                    {/*
                     * BUTTON-CANON batch bloque-j-2-b2 (2026-09-21):
                     * migrado a `<Button>` con `size="cta-hero"` (legacy
                     * size, ver components/UI/Button.tsx JSDoc). El
                     * className renderizado matchea exact al ad-hoc
                     * previo: `bg-accent-600 hover:bg-accent-700 text-white
                     * px-6 py-3 text-base font-semibold rounded-xl gap-2
                     * inline-flex items-center justify-center
                     * transition-colors`. Página `/{categoria}/{comuna}`
                     * NO está en las 8 baselines del gate visual —
                     * validación estructural por grep del className.
                     */}
                    <Button href="/explorar" variant="primary" size="cta-hero" className="gap-2">
                        Ir a explorar
                    </Button>
                </div>
            </div>
        );
    }
    if (!categoria) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-slate-500">Categoría no encontrada.</p>
            </div>
        );
    }

    const title = `${categoria.nombre} en ${comuna} | Pawnecta`;
    const description = `Encuentra ${services.length > 0 ? services.length : ''} proveedores de ${categoria.nombre.toLowerCase()} verificados en ${comuna}. Compara perfiles, lee evaluaciones y contacta directo. Sin costo de registro.`;

    // JSON-LD ItemList
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `${categoria.nombre} en ${comuna}`,
        numberOfItems: services.length,
        itemListElement: services.map((s, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `https://www.pawnecta.com/servicio/${s.servicio_id}`,
            name: s.titulo,
        })),
    };

    return (
        <>
            <Head>
                <title>{title}</title>
                <meta name="description" content={description} />
                <link rel="canonical" href={`https://www.pawnecta.com/${categoria.slug}/${encodeURIComponent(comuna.toLowerCase())}`} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={`https://www.pawnecta.com/${categoria.slug}/${encodeURIComponent(comuna.toLowerCase())}`} />
                <meta property="og:title" content={title} />
                <meta property="og:description" content={description} />
                <meta property="og:image" content="https://www.pawnecta.com/og-image.jpg" />
                <meta property="og:locale" content="es_CL" />
                <meta property="og:site_name" content="Pawnecta" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content={title} />
                <meta name="twitter:description" content={description} />
                <meta name="twitter:image" content="https://www.pawnecta.com/og-image.jpg" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'BreadcrumbList',
                            itemListElement: [
                                { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://www.pawnecta.com/' },
                                { '@type': 'ListItem', position: 2, name: 'Explorar', item: 'https://www.pawnecta.com/explorar' },
                                { '@type': 'ListItem', position: 3, name: categoria.nombre, item: `https://www.pawnecta.com/explorar?categoria=${categoria.slug}` },
                                { '@type': 'ListItem', position: 4, name: comuna },
                            ],
                        })
                    }}
                />
            </Head>

            <div className="min-h-screen bg-slate-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

                    <Breadcrumb items={[
                        { label: 'Inicio', href: '/' },
                        { label: 'Explorar', href: '/explorar' },
                        { label: categoria.nombre, href: `/explorar?categoria=${categoria.slug}` },
                        { label: comuna },
                    ]} />

                    {/* Header */}
                    <div className="mb-10">
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                            {categoria.nombre} en {comuna}
                        </h1>
                        {services.length > 0 && (
                            <p className="text-slate-500 mt-2 max-w-2xl">
                                Encuentra {services.length} proveedor{services.length !== 1 ? 'es' : ''} de {categoria.nombre.toLowerCase()} en {comuna}. Compara perfiles y contacta directo.
                            </p>
                        )}
                    </div>

                    {/* Grid */}
                    {services.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {services.map(s => (
                                <ServiceCard key={s.servicio_id} service={s} />
                            ))}
                        </div>
                    ) : (
                        <>
                            {/* Banner sé el primero */}
                            <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 mb-8 text-center">
                                <div className="flex justify-center mb-4 text-accent-600">
                                    <Sparkles size={32} strokeWidth={1.5} aria-hidden="true" />
                                </div>
                                <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 mb-3">
                                    Aún no hay {categoria.nombre.toLowerCase()} en {comuna}. Sé el primero.
                                </h2>
                                <p className="text-slate-500 mb-6 max-w-xl mx-auto leading-relaxed">
                                    Pawnecta es nuevo en tu zona. Únete antes que nadie y aparece primero en las búsquedas.
                                </p>
                                <Link
                                    href={buildRegisterUrl(categoria.slug, comuna)}
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-accent-600 text-white font-semibold rounded-xl hover:bg-accent-700 transition-colors"
                                >
                                    Publica gratis tu servicio
                                    <ArrowRight size={16} aria-hidden="true" />
                                </Link>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {[
                                    undefined,
                                    `Sé el primero en aparecer cuando alguien busque ${categoria.nombre.toLowerCase()} en ${comuna}`,
                                    'Conecta con tutores reales sin intermediarios',
                                ].map((customTitle, i) => (
                                    <ServicePlaceholderCard
                                        key={`placeholder-${i}`}
                                        categoriaSlug={categoria.slug}
                                        comuna={comuna}
                                        variant="full"
                                        customTitle={customTitle}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}

export const getStaticPaths: import('next').GetStaticPaths = async () => {
    // Sprint pv-no-static (2026-12-11) — skip static generation en
    // previews. Prod pre-genera 120 paths (8 cats × 15 comunas), cada
    // uno con 2 queries Supabase en getStaticProps = 240 queries al
    // build. En previews eso tumbaba el Disk IO Budget de Supabase
    // staging. `fallback: 'blocking'` cubre cualquier request on-demand.
    if (process.env.VERCEL_ENV === 'preview') {
        return { paths: [], fallback: 'blocking' };
    }
    // Legacy slugs (hospedaje, visita-domicilio) se redirigen a /cuidado/<comuna> via next.config.js.
    // Sprint SERVICIOS-FUNERARIOS (2026-12-01) PR 4 — agregado 'servicios-funerarios'
    // post SQL prod.
    const categorias = [
        'cuidado', 'guarderia-diurna', 'paseo',
        'peluqueria', 'adiestramiento', 'veterinaria', 'traslado',
        'servicios-funerarios',
    ];
    const paths = [];
    for (const cat of categorias) {
        for (const com of COMUNAS_SEO) {
            paths.push({ params: { categoria: cat, comuna: com.slug } });
        }
    }
    return {
        paths,
        fallback: 'blocking'
    };
};

export const getStaticProps: import('next').GetStaticProps = async ({ params }) => {
    const { categoria: categoriaSlug, comuna: comunaSlug } = params as { categoria: string; comuna: string };

    // Sprint hf-tiendas-gate (2026-12-04) — validación estricta de slugs
    // ANTES de query a BD. Catch-all respondía 200 para cualquier combinación
    // (/xyz/providencia → 200 con categoria=null; /cuidado/xyz → 200 con
    // services=[]). Debe 404 cuando la comuna no está en la lista blanca
    // SEO o la categoría no existe en BD.
    if (!COMUNAS_SEO.find(c => c.slug === comunaSlug)) {
        return { notFound: true, revalidate: 60 };
    }

    const comunaNombre = slugToComuna(comunaSlug);

    try {
        // Get categoria info
        // Sprint tipo-cd (2026-09-15) v2 — cambio de comportamiento: si
        // cualquiera de las 2 queries falla, THROW → cae al catch outer →
        // props con `errorLoading: true`. Antes: `catData=null` → categoria=null
        // → página SEO cached con "Categoría no encontrada" que en realidad
        // sí existe. Peor con la RPC: si falla, `services=[]` afirmaba
        // "no hay proveedores en esta comuna" durante la ventana de revalidate
        // 1h, dañando descubrimiento hasta el siguiente rebuild.
        const { data: catData, error: catErr } = await supabase
            .from('categorias_servicio')
            .select('nombre, slug, icono')
            .eq('slug', categoriaSlug)
            .maybeSingle();
        logSupabaseError('ssr:categoria-comuna:categoria_lookup', catErr, { categoriaSlug });
        if (catErr) throw catErr;

        // Sprint hf-tiendas-gate (2026-12-04) — categoría inexistente =
        // 404, no página SEO con "Categoría no encontrada" en HTTP 200.
        if (!catData) {
            return { notFound: true, revalidate: 60 };
        }

        const categoria = catData;

        // Get services via RPC
        let services: ServiceResult[] = [];
        if (categoria) {
            const { data, error: rpcErr } = await supabase.rpc('buscar_servicios', {
                p_categoria_slug: categoriaSlug,
                p_comuna: comunaNombre,
                p_limit: 30,
                p_offset: 0,
            });
            logSupabaseError('ssr:categoria-comuna:buscar_servicios', rpcErr, { categoriaSlug, comunaNombre });
            if (rpcErr) throw rpcErr;

            // Sweep #1 fix B4 (2026-08-07) — paridad completa del ServiceResult
            // en TODOS los mapping paths: el inline mapper previo omitía
            // `tiene_agenda_activa` (agregado por producto-1 PR1) → badge
            // "Reserva online" invisible en esta SEO landing page pese a
            // aparecer en /explorar. Cross-page inconsistency crítica —
            // fix: consumir `mapRpcToServiceResult` canónico.
            // Sprint pii-nombre-publico (2026-11-17) — enrich con displayName().
            const mapped = (data || []).map(mapRpcToServiceResult);
            services = await enrichServiceResultsWithDisplayName(mapped, supabase);
        }

        return {
            props: { categoria, comuna: comunaNombre, services },
            revalidate: 3600 // Revalidate every hour
        };
    } catch (e) {
        // Sprint tipo-cd v2 — flag errorLoading + revalidate corto (60s) para
        // recuperación rápida cuando la BD vuelva. Antes: props con
        // services=[] + revalidate 1h → afirmábamos "sin servicios" durante
        // una hora completa aunque la BD ya estuviera sana.
        console.error('Error en [categoria]/[comuna] getStaticProps:', e);
        return {
            props: { categoria: null, comuna: comunaNombre, services: [], errorLoading: true },
            revalidate: 60,
        };
    }
};
