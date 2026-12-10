import Head from "next/head";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { GetStaticProps, GetStaticPaths } from "next";
import { BLOG_POSTS, BlogPost } from "../../lib/blogData";
import { Calendar, Clock, User, ChevronLeft, Share2, ArrowRight, Sparkles,
    Sun, ThermometerSun, Cat, ClipboardList, Heart, Home as HomeIcon, Hotel, Footprints, Store, Dog, FileText, Book, HandCoins } from "lucide-react";

// Sprint blog-img-fix (2026-11-19) — placeholder gris con ícono Lucide cuando
// coverImage es vacío. Regla CLAUDE.md: cero imágenes IA ni fotos stock de
// personas/mascotas en el blog.
const COVER_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>> = {
    Sun, ThermometerSun, Cat, ClipboardList, Heart, Home: HomeIcon, Hotel, Footprints, Store, Dog, FileText, Book, HandCoins,
};

function CoverPlaceholder({ iconName, size = 96 }: { iconName?: string; size?: number }) {
    const Icon = iconName && COVER_ICONS[iconName] ? COVER_ICONS[iconName] : FileText;
    return (
        <div className="w-full h-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
            <Icon size={size} aria-hidden="true" />
        </div>
    );
}

// Mapeo categoría → copy específico del CTA contextual. `cta` + `subtitulo`
// opcionales — cuando faltan, se usa el default de "buscar profesionales"
// (tutor-facing). La entrada `proveedor` cambia la cara del CTA hacia
// captación (sprint BLOG-GANAR-CUIDANDO 2026-12-09).
const CATEGORIA_CTA_COPY: Record<string, { titulo: string; href: string; cta?: string; subtitulo?: string }> = {
    veterinario: { titulo: "¿Necesitas un veterinario verificado?", href: "/veterinario" },
    hospedaje: { titulo: "¿Buscas hospedaje confiable para tu mascota?", href: "/hospedaje" },
    guarderia: { titulo: "¿Necesitas guardería diurna en tu comuna?", href: "/guarderia" },
    paseos: { titulo: "¿Buscas un paseador profesional?", href: "/paseos" },
    domicilio: { titulo: "¿Necesitas cuidado a domicilio?", href: "/domicilio" },
    peluqueria: { titulo: "¿Buscas peluquería para tu mascota?", href: "/peluqueria" },
    adiestramiento: { titulo: "¿Necesitas un adiestrador profesional?", href: "/adiestramiento" },
    traslado: { titulo: "¿Necesitas traslado seguro para tu mascota?", href: "/traslado" },
    fotografia: { titulo: "¿Buscas un fotógrafo de mascotas?", href: "/fotografia" },
    proveedor: {
        titulo: "Publica tu servicio gratis en Pawnecta",
        href: "/register?rol=proveedor&src=blog",
        cta: "Publicar mi servicio",
        subtitulo: "Sin comisión, publicas en minutos y los tutores te encuentran por categoría y comuna.",
    },
};

interface Props {
    post: BlogPost;
    relatedPosts: BlogPost[];
}

import { Check } from "lucide-react";
import { useState } from "react";

const ShareButton = ({ title, text }: { title: string, text: string }) => {
    const [copied, setCopied] = useState(false);

    const handleShare = async () => {
        const url = window.location.href;

        if (navigator.share) {
            try {
                await navigator.share({
                    title,
                    text,
                    url
                });
            } catch (err) {
                console.log('Error sharing:', err);
            }
        } else {
            // Fallback to clipboard
            try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            } catch (err) {
                console.error('Failed to copy:', err);
            }
        }
    };

    return (
        <button
            onClick={handleShare}
            className={`flex items-center gap-2 transition-all duration-300 ${copied ? "text-accent-700 bg-accent-50 px-3 py-1.5 rounded-full" : "hover:text-accent-600"
                }`}
            title="Compartir"
        >
            {copied ? (
                <>
                    <Check size={18} />
                    <span className="font-medium">¡Link copiado!</span>
                </>
            ) : (
                <Share2 size={20} />
            )}
        </button>
    );
};

export default function BlogPostPage({ post, relatedPosts }: Props) {
    if (!post) return null;

    return (
        <div className="bg-slate-50 min-h-screen pb-20 pt-24 font-sans text-slate-600 antialiased">
            <Head>
                <title>{post.title} — Blog Pawnecta</title>
                <meta name="description" content={post.excerpt} />

                {/* OG Tags */}
                <meta property="og:title" content={post.title} />
                <meta property="og:description" content={post.excerpt} />
                {post.coverImage && <meta property="og:image" content={post.coverImage} />}
                <meta property="og:type" content="article" />

                {/* Structured data — sprint BLOG-GANAR-CUIDANDO 2026-12-09.
                    Article para todos los posts (datos ya existentes).
                    FAQPage condicional cuando post.faq está definido.
                    Deuda: llevar FAQ al resto de posts — BACKLOG > BLOG-FAQ-JSONLD-ROLLOUT. */}
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "Article",
                            headline: post.title,
                            description: post.excerpt,
                            datePublished: post.date,
                            dateModified: post.date,
                            author: { "@type": "Organization", name: post.author },
                            publisher: {
                                "@type": "Organization",
                                name: "Pawnecta",
                                logo: {
                                    "@type": "ImageObject",
                                    url: "https://www.pawnecta.com/logo.png",
                                },
                            },
                            ...(post.coverImage
                                ? { image: `https://www.pawnecta.com${post.coverImage}` }
                                : {}),
                            mainEntityOfPage: {
                                "@type": "WebPage",
                                "@id": `https://www.pawnecta.com/blog/${post.slug}`,
                            },
                        }),
                    }}
                />
                {post.faq && post.faq.length > 0 && (
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{
                            __html: JSON.stringify({
                                "@context": "https://schema.org",
                                "@type": "FAQPage",
                                mainEntity: post.faq.map(item => ({
                                    "@type": "Question",
                                    name: item.q,
                                    acceptedAnswer: {
                                        "@type": "Answer",
                                        text: item.a,
                                    },
                                })),
                            }),
                        }}
                    />
                )}
            </Head>

            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                {/* Back Link */}
                <div className="mb-8">
                    <Link href="/blog" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-accent-600 transition-colors">
                        <ChevronLeft size={16} className="mr-1" /> Volver al Blog
                    </Link>
                </div>

                {/* Article Card - Paper Style */}
                <article className="bg-white rounded-2xl p-8 md:p-14 shadow-sm border-2 border-slate-300 overflow-hidden mb-16">

                    {/* Header */}
                    <header className="mb-10 text-center md:text-left border-b border-slate-300 pb-10">
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mb-6">
                            {post.tags.map(tag => (
                                <span key={tag} className="inline-flex items-center rounded-full bg-accent-50 px-3 py-1 text-xs font-medium text-accent-800 uppercase tracking-widest">
                                    {tag}
                                </span>
                            ))}
                        </div>

                        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 leading-tight tracking-tight">
                            {post.title}
                        </h1>

                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-sm text-slate-500 font-medium">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                                    <User size={16} />
                                </div>
                                <span className="text-slate-900">{post.author}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Calendar size={16} className="text-slate-500" />
                                <span>{post.date}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Clock size={16} className="text-slate-500" />
                                <span>{post.readTime}</span>
                            </div>
                        </div>
                    </header>

                    {/* Featured Image — sprint blog-img-fix: placeholder gris con ícono Lucide cuando coverImage vacío */}
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden mb-12 shadow-sm border-2 border-slate-300">
                        {post.coverImage ? (
                            <Image
                                src={post.coverImage}
                                alt={post.title}
                                fill
                                className="object-cover"
                                priority
                            />
                        ) : (
                            <CoverPlaceholder iconName={post.coverIcon} size={128} />
                        )}
                    </div>

                    {/* Content — Deuda UI 2026-08-18 (T6-3): removidas ~14
                        clases `prose-*` que eran NO-OP en runtime — el plugin
                        `@tailwindcss/typography` NUNCA estuvo instalado (0
                        rules `.prose` en el CSS bundle prod verificado).
                        Además, el contenido HTML del post (via
                        dangerouslySetInnerHTML) ya trae classNames explícitos
                        por tag desde el backend/CMS (h3 con `text-xl font-bold
                        text-slate-800 mt-8 mb-4`, etc.) — el plugin sería
                        redundante incluso si se instalara.
                        Cero cambio visible al usuario. -35KB de bundle CSS
                        potenciales evitados vs instalar el plugin sin
                        necesidad real. */}
                    <div dangerouslySetInnerHTML={{ __html: post.content }} />

                    {/* CTA contextual — vincula tráfico orgánico a producto */}
                    {(() => {
                        const ctaCopy = post.categoriaRelacionada
                            ? CATEGORIA_CTA_COPY[post.categoriaRelacionada]
                            : null;
                        const titulo = ctaCopy?.titulo ?? "Encuentra servicios verificados para tu mascota";
                        const href = ctaCopy?.href ?? "/explorar";
                        const ctaTexto = ctaCopy?.cta ?? "Ver profesionales";
                        const subtitulo = ctaCopy?.subtitulo ?? "Conecta directo con profesionales en tu comuna en Pawnecta.";
                        return (
                            <div className="mt-16 rounded-2xl border border-accent-100 bg-white p-8 text-center">
                                <div className="flex justify-center mb-4 text-accent-600">
                                    <Sparkles size={28} strokeWidth={1.5} aria-hidden="true" />
                                </div>
                                <h3 className="text-xl font-semibold text-slate-900 mb-2">
                                    {titulo}
                                </h3>
                                <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
                                    {subtitulo}
                                </p>
                                <Link
                                    href={href}
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-accent-600 text-white font-semibold rounded-xl hover:bg-accent-700 transition-colors"
                                >
                                    {ctaTexto}
                                    <ArrowRight size={16} aria-hidden="true" />
                                </Link>
                            </div>
                        );
                    })()}

                    {/* Share / Footer of Article */}
                    <div className="mt-16 pt-8 border-t border-slate-300 flex items-center justify-between text-slate-500 text-sm">
                        <span>Compartir este artículo</span>
                        <div className="flex gap-4">
                            <ShareButton title={post.title} text={post.excerpt} />
                        </div>
                    </div>
                </article>

                {/* Related Articles Section */}
                {relatedPosts.length > 0 && (
                    <section className="border-t border-slate-300 pt-16 mt-16">
                        <h2 className="text-2xl font-semibold text-slate-900 tracking-tight mb-8">Te podría interesar</h2>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {relatedPosts.map((relatedPost) => (
                                <Link href={`/blog/${relatedPost.slug}`} key={relatedPost.id} className="group">
                                    <article className="flex flex-col h-full bg-white rounded-2xl overflow-hidden border-2 border-slate-300 shadow-sm hover:shadow-md hover:shadow-accent-900/5 transition-all duration-300">
                                        {/* Image — placeholder gris si coverImage vacío */}
                                        <div className="relative h-48 overflow-hidden">
                                            {relatedPost.coverImage ? (
                                                <Image
                                                    src={relatedPost.coverImage}
                                                    alt={relatedPost.title}
                                                    fill
                                                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                                                />
                                            ) : (
                                                <CoverPlaceholder iconName={relatedPost.coverIcon} size={56} />
                                            )}
                                        </div>

                                        {/* Content */}
                                        <div className="p-5 flex flex-col flex-grow">
                                            <h3 className="text-lg font-semibold text-slate-900 mb-2 group-hover:text-accent-600 transition-colors line-clamp-2">
                                                {relatedPost.title}
                                            </h3>
                                            <p className="text-slate-500 text-sm line-clamp-2 mb-4">
                                                {relatedPost.excerpt}
                                            </p>
                                            <div className="mt-auto flex items-center text-accent-700 font-medium text-xs uppercase tracking-widest">
                                                Leer más <ArrowRight size={14} className="ml-1 group-hover:translate-x-1 transition-transform" />
                                            </div>
                                        </div>
                                    </article>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}

export const getStaticPaths: GetStaticPaths = async () => {
    const paths = BLOG_POSTS.map((post) => ({
        params: { slug: post.slug },
    }));

    return { paths, fallback: false };
};

export const getStaticProps: GetStaticProps = async ({ params }) => {
    const post = BLOG_POSTS.find((p) => p.slug === params?.slug);

    if (!post) {
        return {
            notFound: true,
        };
    }

    // Find related posts (exclude current post)
    const relatedPosts = BLOG_POSTS
        .filter(p => p.id !== post.id)
        .slice(0, 3);

    return {
        props: {
            post,
            relatedPosts
        },
    };
};
