import { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { supabase } from '../../lib/supabaseClient';
import { mapRpcToServiceResult } from '../../lib/serviceMapper';
import { enrichServiceResultsWithDisplayName } from '../../lib/enrichProveedorNombre';
import ServiceCard, { ServiceResult } from '../../components/Explore/ServiceCard';
import ServicePlaceholderCard from '../../components/Explore/ServicePlaceholderCard';
import { MapPinIcon } from '@heroicons/react/24/outline';
import { Search } from 'lucide-react';
import Breadcrumb from '../../components/Shared/Breadcrumb';
import NotFoundContent from '../../components/Shared/NotFoundContent';
import { COMUNAS_SEO } from './[comuna]';

interface CategoryPageProps {
    categoria: {
        nombre: string;
        slug: string;
        descripcion?: string;
    };
    services: ServiceResult[];
}

export default function CategoryPage({ categoria, services }: CategoryPageProps) {
    // Sprint incidente-usuario-fix (2026-09-24) — guard defensivo cuando
    // `categoria` es undefined en el hydrate del cliente. Escenario que
    // origina el fix: SPA navigation cliente-side a `/usuario` (u otro slug
    // no listado en getStaticPaths) resuelve el path contra este [categoria]
    // sin pasar por el redirect server-side de next.config.js (que solo
    // aplica a request pathname `/usuario`, no al fetch `/_next/data/.../
    // usuario.json?categoria=usuario`). En prod bug real capturado como
    // Sentry issue JAVASCRIPT-NEXTJS-9 (2026-09-24 · release 6774fbd) tras
    // que un tutor volviera del chat con "Volver al Panel" apuntando a
    // /usuario. Sin este guard, `categoria.nombre` a la línea siguiente
    // revienta con TypeError. Con el guard, el componente muestra el 404
    // canónico compartido con /404.tsx.
    if (!categoria) return <NotFoundContent />;

    const pageTitle = `${categoria.nombre} | Encuentra Profesionales en Pawnecta`;
    const pageDescription = `Encuentra los mejores proveedores de ${categoria.nombre.toLowerCase()} en Santiago y Chile. Perfiles verificados, reseñas reales y trato personalizado.`;

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <Head>
                <title>{pageTitle}</title>
                <meta name="description" content={pageDescription} />
                <link rel="canonical" href={`https://www.pawnecta.com/${categoria.slug}`} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={`https://www.pawnecta.com/${categoria.slug}`} />
                <meta property="og:title" content={pageTitle} />
                <meta property="og:description" content={pageDescription} />
                <meta property="og:image" content="https://www.pawnecta.com/og-image.jpg" />
                <meta property="og:locale" content="es_CL" />
                <meta property="og:site_name" content="Pawnecta" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content={pageTitle} />
                <meta name="twitter:description" content={pageDescription} />
                <meta name="twitter:image" content="https://www.pawnecta.com/og-image.jpg" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'BreadcrumbList',
                            itemListElement: [
                                { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://www.pawnecta.com/' },
                                { '@type': 'ListItem', position: 2, name: 'Explorar', item: 'https://www.pawnecta.com/explorar' },
                                { '@type': 'ListItem', position: 3, name: categoria.nombre },
                            ],
                        })
                    }}
                />
            </Head>

            <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 md:py-12">
                <Breadcrumb items={[
                    { label: 'Inicio', href: '/' },
                    { label: categoria.nombre },
                ]} />

                {/* Encabezado */}
                <div className="mb-12">
                    <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
                        {categoria.nombre} <span className="text-accent-700">cerca de ti</span>
                    </h1>
                    <p className="text-lg text-slate-600 mt-4 max-w-2xl">
                        {categoria.descripcion || `Descubre los mejores profesionales de ${categoria.nombre.toLowerCase()} en nuestra red. Filtra por tu comuna para encontrar opciones más cercanas.`}
                    </p>
                </div>

                {/* Buscador Rápido de Comunas (Enlaces SEO) */}
                <div className="mb-12 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                    <div className="flex items-center gap-2 mb-4">
                        <MapPinIcon className="w-5 h-5 text-accent-700" />
                        <h2 className="text-lg font-semibold text-slate-900">Busca por comuna en Santiago</h2>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-4">
                        {COMUNAS_SEO.map((comuna) => (
                            <Link
                                key={comuna.slug}
                                href={`/${categoria.slug}/${comuna.slug}`}
                                className="px-4 py-2 bg-slate-50 text-slate-700 font-medium rounded-full border border-slate-200 hover:border-accent-600 hover:text-accent-600 hover:bg-accent-50 transition-all text-sm"
                            >
                                {comuna.name}
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Grilla de Servicios (Todos los de la categoría) */}
                {services.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200">
                        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-100 mx-auto mb-6">
                            <Search size={28} className="text-slate-500" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 tracking-tight">
                            Sin resultados por ahora
                        </h3>
                        <p className="text-slate-500 mt-2 max-w-md mx-auto">
                            Intenta con otra categoria o comuna.
                        </p>
                        <div className="mt-8 flex justify-center">
                            <Link href="/explorar" className="px-6 py-3 bg-transparent text-slate-700 font-medium rounded-xl border border-slate-300 hover:bg-slate-50 transition-colors">
                                Ver todos los servicios
                            </Link>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="flex justify-between items-end mb-6">
                            <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
                                Todos los profesionales
                            </h2>
                            <p className="text-slate-500 font-medium">
                                {services.length} resultado{services.length !== 1 ? 's' : ''}
                            </p>
                        </div>
                        <div className="grid gap-4 sm:gap-6 grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pb-24 sm:pb-0">
                            {services.map((service) => (
                                <ServiceCard key={service.servicio_id} service={service} />
                            ))}
                            {services.length < 8 && Array.from({ length: 8 - services.length }).map((_, i) => (
                                <ServicePlaceholderCard
                                    key={`placeholder-${i}`}
                                    categoriaSlug={categoria.slug}
                                    variant="full"
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export const getStaticPaths: GetStaticPaths = async () => {
    // Legacy slugs (hospedaje, visita-domicilio) se redirigen a /cuidado via next.config.js.
    // Sprint SERVICIOS-FUNERARIOS (2026-12-01) PR 4 — agregado 'servicios-funerarios'
    // post SQL prod (slug BD = slug SEO, matchea categorias_servicio.slug directo).
    const categorias = [
        'cuidado', 'guarderia-diurna', 'paseo',
        'peluqueria', 'adiestramiento', 'veterinaria', 'traslado',
        'retratos',
        'servicios-funerarios',
    ];
    return {
        paths: categorias.map(slug => ({ params: { categoria: slug } })),
        fallback: false
    };
};

export const getStaticProps: GetStaticProps = async ({ params }) => {
    const categorySlug = params?.categoria as string;

    // 1. Obtener categoría
    const { data: catData, error: catError } = await supabase
        .from('categorias_servicio')
        .select('id, nombre, slug, descripcion')
        .eq('slug', categorySlug)
        .single();

    if (catError || !catData) {
        return { notFound: true };
    }

    // 2. Buscar servicios (sin filtro de comuna, pero podríamos limitar a los 100 mejores para SEO inicial)
    // Filtros adicionales (mascota, precio_min, etc.) se pueden agregar si esta página
    // se hace interactiva en el futuro. Por ahora SEO listing sin filtros adicionales.
    const { data: services, error: servicesError } = await supabase.rpc('buscar_servicios', {
        p_categoria_slug: categorySlug,
        // Dejamos comuna null para traer todos
        p_comuna: null,
        p_precio_max: null
    });

    if (servicesError) {
        console.error("Error fetching category services:", servicesError);
    }

    // Sweep #1 fix B4 (2026-08-07) — paridad completa del ServiceResult
    // en TODOS los mapping paths: reemplazar el pass-through raw (que
    // rompía `fotos` como paths de storage sin proxy y podía silenciar
    // futuros fields nuevos como el `tiene_agenda_activa` del PR1) por
    // el mapper canónico `mapRpcToServiceResult`. Badge "Reserva online"
    // ahora consistente en /[categoria]/, /[categoria]/[comuna] y /explorar.
    // Sprint pii-nombre-publico (2026-11-17) — enrich con displayName()
    // desde proveedores_publicos (campos separados). El RPC emite
    // `proveedor_nombre` pre-armado "nombre apellido_p" para proveedores
    // sin nombre_publico. SSG regenera cada 3600s → este fetch extra
    // ocurre solo en rebuild.
    const mappedServices = (services || []).map(mapRpcToServiceResult);
    const enrichedServices = await enrichServiceResultsWithDisplayName(mappedServices, supabase);
    return {
        props: {
            categoria: catData,
            services: enrichedServices,
        },
        revalidate: 3600, // Revalidar cada hora
    };
};
