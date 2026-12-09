import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { Dog, Users, Clock, BadgeCheck, CircleDollarSign, UserPlus, ListChecks, MessageSquare, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

interface PublicaProps {
    totalProveedores: number;
}

const BENEFICIOS = [
    {
        icon: Users,
        title: 'Visibilidad local',
        body: 'Apareces en las búsquedas de tutoras en tu comuna. Hoy Pawnecta cubre comunas de la RM y Valparaíso.',
    },
    {
        icon: Clock,
        title: 'Agenda sin fricción',
        body: 'Configuras tus horarios una vez y las tutoras reservan directo. Cero chat para coordinar hora y día.',
    },
    {
        icon: BadgeCheck,
        title: 'Perfil verificado',
        body: 'Subes tu carnet y obtienes el badge de identidad verificada. Más confianza para el tutor significa más reservas.',
    },
    {
        icon: CircleDollarSign,
        title: 'Sin comisiones por ahora',
        body: 'No cobramos comisión en el lanzamiento. Las transacciones las coordinas directo con la tutora por chat o WhatsApp.',
    },
];

const PASOS = [
    {
        icon: UserPlus,
        n: 1,
        title: 'Regístrate',
        body: 'Email y contraseña, más un wizard corto con tus datos básicos. Toma un par de minutos.',
    },
    {
        icon: ListChecks,
        n: 2,
        title: 'Publica tu servicio',
        body: 'Eliges categoría, subes fotos, pones precio y describes. Tu ficha queda activa inmediatamente.',
    },
    {
        icon: MessageSquare,
        n: 3,
        title: 'Recibe reservas',
        body: 'La tutora encuentra tu ficha, reserva en tu agenda y te notificamos por email. Coordinas el detalle por chat o WhatsApp.',
    },
];

export const getStaticProps: GetStaticProps<PublicaProps> = async () => {
    const { count } = await supabase
        .from('proveedores_publicos')
        .select('id', { count: 'exact', head: true });

    return {
        props: { totalProveedores: count ?? 0 },
        revalidate: 3600,
    };
};

export default function PublicaPage({ totalProveedores }: PublicaProps) {
    const pageTitle = 'Publica tu servicio para mascotas en Pawnecta';
    const pageDescription = 'Súmate a la red chilena de cuidadoras, paseadoras, groomers, veterinarias y adiestradoras de mascotas. Gratis mientras creces. Publica tu servicio en minutos.';
    const pageUrl = 'https://www.pawnecta.com/publica';
    const ctaHref = '/register?rol=proveedor&src=publica';

    return (
        <div className="min-h-screen bg-white flex flex-col">
            <Head>
                <title>{pageTitle}</title>
                <meta name="description" content={pageDescription} />
                <link rel="canonical" href={pageUrl} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={pageUrl} />
                <meta property="og:title" content={pageTitle} />
                <meta property="og:description" content="Comparte lo que haces. Encuentra tus próximos clientes." />
                <meta property="og:image" content="https://www.pawnecta.com/og-image.jpg" />
                <meta property="og:locale" content="es_CL" />
                <meta property="og:site_name" content="Pawnecta" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content={pageTitle} />
                <meta name="twitter:description" content="Comparte lo que haces. Encuentra tus próximos clientes." />
                <meta name="twitter:image" content="https://www.pawnecta.com/og-image.jpg" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'WebPage',
                            name: pageTitle,
                            description: pageDescription,
                            url: pageUrl,
                            inLanguage: 'es-CL',
                        }),
                    }}
                />
            </Head>

            <main className="flex-1">
                <section className="bg-gradient-to-b from-orange-50 to-white">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
                        <div className="inline-flex items-center gap-2 text-orange-700 bg-orange-100 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
                            <Dog className="w-4 h-4" />
                            <span>Para profesionales del cuidado de mascotas</span>
                        </div>
                        <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-6 leading-tight">
                            Comparte lo que haces.<br />
                            <span className="text-orange-600">Encuentra tus próximos clientes.</span>
                        </h1>
                        <p className="text-lg sm:text-xl text-slate-700 mb-10 max-w-2xl mx-auto">
                            Súmate a la red chilena de cuidadoras, paseadoras, groomers, veterinarias y adiestradoras.
                            Publica tu servicio en minutos y recibe reservas directo en tu agenda.
                        </p>
                        <Link
                            href={ctaHref}
                            data-testid="publica-cta-hero"
                            className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold px-8 py-4 rounded-xl text-lg shadow-sm transition-colors"
                        >
                            Publicar mi servicio
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                        {totalProveedores >= 100 && (
                            <p className="mt-6 text-sm text-slate-500">
                                Ya somos {totalProveedores.toLocaleString('es-CL')} profesionales publicados en Chile.
                            </p>
                        )}
                    </div>
                </section>

                <section className="py-16 sm:py-20">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6">
                        <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
                            Por qué publicar en Pawnecta
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {BENEFICIOS.map((b) => {
                                const Icon = b.icon;
                                return (
                                    <div key={b.title} className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
                                        <div className="inline-flex items-center justify-center w-12 h-12 bg-white rounded-xl border border-slate-200 mb-4">
                                            <Icon className="w-6 h-6 text-orange-600" />
                                        </div>
                                        <h3 className="text-lg font-semibold text-slate-900 mb-2">{b.title}</h3>
                                        <p className="text-slate-700 text-sm leading-relaxed">{b.body}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section className="py-16 sm:py-20 bg-slate-50 border-y border-slate-200">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6">
                        <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
                            Cómo funciona
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                            {PASOS.map((p) => {
                                const Icon = p.icon;
                                return (
                                    <div key={p.n} className="bg-white border border-slate-200 rounded-2xl p-6">
                                        <div className="flex items-center gap-3 mb-4">
                                            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-orange-600 text-white font-bold text-sm">
                                                {p.n}
                                            </span>
                                            <Icon className="w-5 h-5 text-slate-500" />
                                        </div>
                                        <h3 className="text-lg font-semibold text-slate-900 mb-2">{p.title}</h3>
                                        <p className="text-slate-700 text-sm leading-relaxed">{p.body}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section className="py-16 sm:py-20">
                    <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
                        <h2 className="text-3xl font-bold text-slate-900 mb-4">
                            ¿Lista para empezar?
                        </h2>
                        <p className="text-lg text-slate-700 mb-8">
                            Crear tu cuenta y publicar tu primer servicio toma solo unos minutos.
                        </p>
                        <Link
                            href={ctaHref}
                            data-testid="publica-cta-final"
                            className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold px-8 py-4 rounded-xl text-lg shadow-sm transition-colors"
                        >
                            Publica tu servicio
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                        <p className="mt-8 text-sm text-slate-500">
                            ¿Eres tutora buscando servicios?{' '}
                            <Link href="/explorar" className="text-orange-600 hover:underline font-medium">
                                Explora Pawnecta
                            </Link>
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
