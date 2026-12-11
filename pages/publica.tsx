// pages/publica.tsx
// ---------------------------------------------------------------------------
// Landing /publica — reescritura pedida por PO 2026-12-09 PM (PR #311 WIP).
// Página de venta cálida para prestadores/profesionales. Reemplaza la
// versión MVP anterior (4 tarjetas en grilla) por secciones alternadas
// foto/texto, botón accent-600 protagonista, 6 beneficios con captura
// real del producto (slots preparados; fotos aterrizan tras GO del PO
// sobre 2 candidatas por slot), franja de confianza, FAQ, cierre y
// barra fija inferior en móvil.
//
// Config:
//   lib/landingContent.ts  → textos, orden secciones, mapping de imágenes
//   lib/landingTokens.ts   → tamaños tipográficos, colores, espaciados,
//                            variantes del hero
//
// 2 variantes hero por URL query `?hero=A` vs `?hero=B` (default A).
// Ambas comparten copy — lo que cambia es la composición visual.
//
// Pixel Meta: evento `trackCustom('PublicaCTAClick')` al click del CTA,
// gated por META_PIXEL_ENABLED + fbq presente. Solo con consentimiento
// (hasFbq implica consent banner aceptado — la carga del script fbq se
// condiciona al mismo gate en el proyecto).
// ---------------------------------------------------------------------------

import Head from 'next/head';
import Link from 'next/link';
import type { GetStaticProps } from 'next';
import { useRouter } from 'next/router';
import { useCallback, useMemo } from 'react';
import { ArrowRight, BadgeCheck, Check, type LucideIcon } from 'lucide-react';

import { LandingTokens } from '../lib/landingTokens';
import {
    Hero,
    Beneficios,
    PorQueGratis,
    Pasos,
    Faq,
    Cierre,
    Seo,
    LandingImages,
    type Beneficio,
} from '../lib/landingContent';
import { META_PIXEL_ENABLED } from '../lib/metaPixel';

// ── Helpers ───────────────────────────────────────────────────────────

/**
 * Construye el href del CTA preservando src + utm_* actuales de la URL.
 * El src default es "publica"; el proveedor viene con `rol=proveedor` ya
 * seteado para saltar la pregunta de rol en el wizard.
 */
function buildCtaHref(query: Record<string, string | string[] | undefined>): string {
    const params = new URLSearchParams();
    params.set('rol', 'proveedor');
    const src = typeof query.src === 'string' && query.src ? query.src : 'publica';
    params.set('src', src);
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const) {
        const v = query[k];
        if (typeof v === 'string' && v) params.set(k, v);
    }
    return `/register?${params.toString()}`;
}

/**
 * Dispara el pixel evento al click. Gated por META_PIXEL_ENABLED +
 * presencia de `window.fbq` (que solo se inyecta tras consent). Cero PII.
 */
function emitCtaPixel(): void {
    if (!META_PIXEL_ENABLED) return;
    if (typeof window === 'undefined') return;
    const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
    if (typeof fbq !== 'function') return;
    try {
        fbq('trackCustom', 'PublicaCTAClick');
    } catch {
        // Sin PII, sin estado — silencio defensivo.
    }
}

// ── Pieza reutilizable: botón CTA ─────────────────────────────────────

interface CtaButtonProps {
    href: string;
    label?: string;
    size?: 'large' | 'medium' | 'mobileFull';
    testid?: string;
    className?: string;
    onNavigate?: () => void;
}

function CtaButton({ href, label, size = 'large', testid, className, onNavigate }: CtaButtonProps) {
    const sizeCls =
        size === 'large' ? LandingTokens.cta.sizeLarge
            : size === 'mobileFull' ? LandingTokens.cta.sizeMobileFull
                : LandingTokens.cta.sizeMedium;
    const text = label ?? Hero.cta;
    return (
        <Link
            href={href}
            data-testid={testid}
            onClick={() => { emitCtaPixel(); onNavigate?.(); }}
            className={`${LandingTokens.cta.base} ${sizeCls} ${className ?? ''}`.trim()}
        >
            {text}
            <ArrowRight className="w-5 h-5" />
        </Link>
    );
}

// ── Pieza reutilizable: placeholder para imagen pendiente ─────────────

interface LandingImageBlockProps {
    imageKey: keyof typeof LandingImages;
    icon?: LucideIcon;
    className?: string;
}

function LandingImageBlock({ imageKey, icon: Icon, className }: LandingImageBlockProps) {
    const img = LandingImages[imageKey];
    if (img.src) {
        // Sprint landing-captures Phase 2 (2026-12-10) — frame CSS para
        // capturas del producto. 'mobile' = frame de celular (notch
        // superior); 'desktop' = frame de browser (3 dots). Si
        // deviceType no está seteado, renderiza sin frame (hero y fotos
        // Unsplash/Pexels no se enmarcan).
        const base = (
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={img.src}
                alt={img.alt}
                className="w-full h-full object-cover"
                loading="lazy"
                width={1200}
                height={900}
            />
        );
        if (img.deviceType === 'mobile') {
            // Sprint publica-fase3 (2026-12-10) — el frame se ajusta al alto
            // del card contenedor (aspect-[4/3] en "Cómo funciona"), para
            // que las 3 tarjetas tengan la misma altura visual. El img
            // adentro usa object-cover + object-top para que la parte
            // superior del contenido (título, pasos, tipo de cuenta) siga
            // siendo visible cuando la captura es más alta que el frame.
            return (
                <div className={`h-full w-full flex items-center justify-center p-3 ${className ?? ''}`.trim()}>
                    <div className="relative h-full aspect-[9/16] rounded-[1.5rem] bg-slate-900 p-1.5 shadow-xl">
                        {/* Notch superior */}
                        <div className="absolute left-1/2 top-1.5 z-10 h-3 w-14 -translate-x-1/2 rounded-b-xl bg-slate-900" aria-hidden="true" />
                        <div className="h-full w-full overflow-hidden rounded-[1.2rem] bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={img.src}
                                alt={img.alt}
                                className="h-full w-full object-cover object-top"
                                loading="lazy"
                                width={1200}
                                height={900}
                            />
                        </div>
                    </div>
                </div>
            );
        }
        if (img.deviceType === 'desktop') {
            return (
                <div className={`relative rounded-xl bg-slate-100 shadow-lg ring-1 ring-slate-200 ${className ?? ''}`.trim()}>
                    {/* Browser top bar con 3 dots */}
                    <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-200 rounded-t-xl bg-slate-50" aria-hidden="true">
                        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    </div>
                    <div className="overflow-hidden rounded-b-xl">
                        {base}
                    </div>
                </div>
            );
        }
        // Sin frame (hero, fotos banco libre).
        return (
            <div className={`w-full h-full ${className ?? ''}`.trim()}>
                {base}
            </div>
        );
    }
    // Placeholder: gradiente sobrio + ícono. El `alt` sigue en aria-label
    // para a11y, pero NO se renderiza como texto visible (sprint
    // pub-placeholder 2026-12-10 — PO: "mientras no haya captura, el
    // espacio muestra solo el ícono sobre el fondo verde, sin texto").
    return (
        <div
            role="img"
            aria-label={img.alt}
            className={`w-full h-full bg-gradient-to-br from-accent-100 to-accent-50 flex items-center justify-center text-accent-700 p-6 ${className ?? ''}`.trim()}
        >
            {Icon && <Icon className="w-10 h-10 text-accent-500" />}
        </div>
    );
}

// ── Hero variante A: foto de fondo + texto centrado ───────────────────

function HeroVariantA({ ctaHref }: { ctaHref: string }) {
    const t = LandingTokens.hero.variantA;
    return (
        <section className={t.section}>
            <div className="absolute inset-0">
                <LandingImageBlock imageKey="heroA" />
            </div>
            <div className={t.overlay} aria-hidden="true" />
            <div className={t.content}>
                <p className={`${LandingTokens.typography.eyebrow} text-white/80 mb-4`}>
                    {Hero.eyebrow}
                </p>
                <h1 className={`${LandingTokens.typography.h1} mb-5`}>
                    {Hero.h1Pre}{' '}
                    <span className={LandingTokens.typography.destacadoSobreFoto}>
                        {Hero.h1Destacado}
                    </span>
                </h1>
                <p className={`${LandingTokens.typography.bajada} text-white/90 mb-8 max-w-2xl mx-auto`}>
                    {Hero.bajada}
                </p>
                <CtaButton
                    href={ctaHref}
                    testid="publica-cta-hero"
                    size="large"
                    label={Hero.cta}
                />
            </div>
        </section>
    );
}

// ── Hero variante B: foto a un lado + texto al otro ───────────────────

function HeroVariantB({ ctaHref }: { ctaHref: string }) {
    const t = LandingTokens.hero.variantB;
    return (
        <section className={t.section}>
            <div className={t.wrapper}>
                <div className={t.textCol}>
                    <p className={`${LandingTokens.typography.eyebrow} text-accent-700 mb-4`}>
                        {Hero.eyebrow}
                    </p>
                    <h1 className={`${LandingTokens.typography.h1} ${LandingTokens.text.primary} mb-5`}>
                        {Hero.h1Pre}{' '}
                        <span className={LandingTokens.typography.destacado}>{Hero.h1Destacado}</span>
                    </h1>
                    <p className={`${LandingTokens.typography.bajada} ${LandingTokens.text.secondary} mb-8`}>
                        {Hero.bajada}
                    </p>
                    <CtaButton
                        href={ctaHref}
                        testid="publica-cta-hero"
                        size="large"
                        label={Hero.cta}
                    />
                </div>
                <div className={t.imageWrapper}>
                    <LandingImageBlock imageKey="heroB" />
                </div>
            </div>
        </section>
    );
}

// ── Franja de confianza (3 chips) ─────────────────────────────────────

function TrustBar() {
    return (
        <div className={LandingTokens.trustBar.container}>
            <div className={LandingTokens.trustBar.inner}>
                {Hero.trustChips.map((chip) => (
                    <span key={chip} className="inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-accent-600" />
                        {chip}
                    </span>
                ))}
            </div>
        </div>
    );
}

// ── Fila beneficio foto/texto alternado ───────────────────────────────

function BenefitRow({ beneficio, index, ctaHref }: { beneficio: Beneficio; index: number; ctaHref: string }) {
    const t = LandingTokens.benefitRow;
    const Icon = beneficio.icon;
    const invert = index % 2 === 1; // par: img izq / impar: img der
    const bgCls = index % 2 === 0 ? LandingTokens.bg.base : LandingTokens.bg.soft;
    // Sprint landing-captures Phase 1 (2026-12-10) — caption "Imágenes
    // referenciales" bajo capturas reales de producto con datos ficticios
    // (PO condition para Phase 1 merge).
    const isCapture = LandingImages[beneficio.imageKey]?.isCapture === true;
    return (
        <section className={`${bgCls} ${LandingTokens.section.pad}`}>
            <div className={LandingTokens.section.container}>
                <div className={t.wrapper}>
                    <div className={invert ? 'md:order-2' : ''}>
                        <div className={t.imageWrapper}>
                            <LandingImageBlock imageKey={beneficio.imageKey} icon={Icon} />
                        </div>
                        {isCapture && (
                            <p className="text-xs text-slate-500 mt-2 italic">
                                Imágenes referenciales
                            </p>
                        )}
                    </div>
                    <div className={invert ? 'md:order-1' : ''}>
                        <div className={t.iconChip}>
                            <Icon className="w-5 h-5" />
                        </div>
                        <h2 className={`${LandingTokens.typography.h2} ${LandingTokens.text.primary} mb-4`}>
                            {beneficio.title}
                        </h2>
                        <p className={`${LandingTokens.typography.body} ${LandingTokens.text.secondary} mb-6`}>
                            {beneficio.body}
                        </p>
                        {/* Cada sección repite el CTA (regla PO). En móvil, el fixed-bottom
                            ya está siempre visible — acá se repite para desktop. */}
                        <div className="hidden md:block">
                            <CtaButton
                                href={ctaHref}
                                testid={`publica-cta-benefit-${index + 1}`}
                                size="medium"
                                label={Hero.cta}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

// ── Sección "¿Por qué es gratis?" (3 bloques + compromiso) ────────────
// Copy aprobado PO 2026-12-09 vespertino. Cero promesas, plazos ni cifras.
// Va DESPUÉS de los beneficios y ANTES de "Cómo funciona".

function PorQueGratisSection() {
    return (
        <section className={`${LandingTokens.bg.base} ${LandingTokens.section.pad}`}>
            <div className={LandingTokens.section.container}>
                <h2 className={`${LandingTokens.typography.h2} ${LandingTokens.text.primary} text-center mb-10`}>
                    {PorQueGratis.h2}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 mb-10">
                    {PorQueGratis.bloques.map((b) => {
                        const Icon = b.icon;
                        return (
                            <div
                                key={b.title}
                                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
                            >
                                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-accent-50 text-accent-700 mb-4">
                                    <Icon className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <h3 className={`${LandingTokens.typography.h3} ${LandingTokens.text.primary} mb-2`}>
                                    {b.title}
                                </h3>
                                <p className={`${LandingTokens.typography.bodySmall} ${LandingTokens.text.secondary}`}>
                                    {b.body}
                                </p>
                            </div>
                        );
                    })}
                </div>
                <div className="bg-accent-50 border border-accent-200 rounded-2xl p-6 md:p-8 text-center">
                    <p className={`${LandingTokens.typography.body} text-accent-900 font-medium`}>
                        {PorQueGratis.compromiso}
                    </p>
                </div>
            </div>
        </section>
    );
}

// ── Sección Cómo funciona (3 pasos) ───────────────────────────────────

function ComoFunciona() {
    return (
        <section className={`${LandingTokens.bg.soft} ${LandingTokens.section.pad}`}>
            <div className={LandingTokens.section.container}>
                <h2 className={`${LandingTokens.typography.h2} ${LandingTokens.text.primary} text-center mb-12`}>
                    Cómo funciona
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                    {Pasos.map((p) => {
                        const Icon = p.icon;
                        // Sprint publica-fase3 (2026-12-10) — caption "Imágenes
                        // referenciales" bajo capturas reales de producto con
                        // datos ficticios (PO rule, igual que BenefitRow).
                        const isCapture = LandingImages[p.imageKey]?.isCapture === true;
                        return (
                            <div key={p.n} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                                <div className="aspect-[4/3] bg-slate-100">
                                    <LandingImageBlock imageKey={p.imageKey} icon={Icon} />
                                </div>
                                {isCapture && (
                                    <p className="text-xs text-slate-500 italic px-6 pt-3">
                                        Imágenes referenciales
                                    </p>
                                )}
                                <div className="p-6">
                                    <div className="flex items-center gap-3 mb-3">
                                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-accent-600 text-white font-bold text-sm">
                                            {p.n}
                                        </span>
                                        <h3 className={`${LandingTokens.typography.h3} ${LandingTokens.text.primary}`}>
                                            {p.title}
                                        </h3>
                                    </div>
                                    <p className={`${LandingTokens.typography.bodySmall} ${LandingTokens.text.secondary}`}>
                                        {p.body}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

// ── FAQ ───────────────────────────────────────────────────────────────

function FaqSection() {
    return (
        <section className={`${LandingTokens.bg.base} ${LandingTokens.section.pad}`}>
            <div className={LandingTokens.section.containerNarrow}>
                <h2 className={`${LandingTokens.typography.h2} ${LandingTokens.text.primary} text-center mb-10`}>
                    Preguntas frecuentes
                </h2>
                <div className="space-y-4">
                    {Faq.map((item) => (
                        <details
                            key={item.q}
                            className="group border border-slate-200 rounded-2xl bg-white shadow-sm overflow-hidden"
                        >
                            <summary className="flex items-center justify-between p-5 md:p-6 cursor-pointer list-none">
                                <span className={`${LandingTokens.typography.h3} ${LandingTokens.text.primary}`}>
                                    {item.q}
                                </span>
                                <span className="text-accent-600 group-open:rotate-180 transition-transform">
                                    <ArrowRight className="w-5 h-5 rotate-90" />
                                </span>
                            </summary>
                            <div className="px-5 md:px-6 pb-5 md:pb-6">
                                <p className={`${LandingTokens.typography.body} ${LandingTokens.text.secondary}`}>
                                    {item.a}
                                </p>
                            </div>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}

// ── Cierre ────────────────────────────────────────────────────────────

function CierreSection({ ctaHref }: { ctaHref: string }) {
    return (
        <section className={`${LandingTokens.bg.deep} ${LandingTokens.section.padLarge}`}>
            <div className={`${LandingTokens.section.containerNarrow} text-center`}>
                <BadgeCheck className="w-10 h-10 text-accent-400 mx-auto mb-5" />
                <h2 className={`${LandingTokens.typography.h2} mb-3`}>
                    {Cierre.h2}{' '}
                    <span className={LandingTokens.typography.destacadoSobreFoto}>
                        {Cierre.h2Destacado}
                    </span>
                </h2>
                <p className={`${LandingTokens.typography.bajada} text-white/80 mb-8 max-w-xl mx-auto`}>
                    {Hero.bajada}
                </p>
                <CtaButton
                    href={ctaHref}
                    testid="publica-cta-cierre"
                    size="large"
                    label={Cierre.cta}
                />
            </div>
        </section>
    );
}

// ── Barra fija móvil con CTA ──────────────────────────────────────────

function StickyMobileCta({ ctaHref }: { ctaHref: string }) {
    return (
        <div className={LandingTokens.stickyMobile.wrapper}>
            <CtaButton
                href={ctaHref}
                testid="publica-cta-sticky-mobile"
                size="mobileFull"
                label={Hero.cta}
            />
        </div>
    );
}

// ── Page ──────────────────────────────────────────────────────────────

interface PublicaProps {
    totalProveedores: number;
}

export default function PublicaPage({ totalProveedores: _total }: PublicaProps) {
    const router = useRouter();

    // Sprint hero-b-only (2026-12-10) — PO eligió hero B como único.
    // HeroVariantA queda en el archivo como respaldo (función definida +
    // import LandingImages.heroA sigue válido), pero cero render. Si el
    // PO decide recuperarla, reactivar aquí con la lógica previa de
    // query `?hero=A|B`.
    const HeroComponent = HeroVariantB;

    const ctaHref = useMemo(() => buildCtaHref(router.query), [router.query]);

    // Mantenemos el totalProveedores en getStaticProps por si el PO
    // quiere reactivar el chip ≥100 en el futuro; hoy no se renderiza
    // (decisión PO: oculto hasta N≥100, y además la landing no debería
    // depender de un contador que puede confundir si baja).
    const _unused = _total;

    const noIndex = useCallback(() => false, []);
    noIndex();

    return (
        <div className={`min-h-screen flex flex-col ${LandingTokens.bg.base} ${LandingTokens.stickyMobile.bodyPadding}`}>
            <Head>
                <title>{Seo.title}</title>
                <meta name="description" content={Seo.description} />
                <link rel="canonical" href={Seo.url} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={Seo.url} />
                <meta property="og:title" content={Seo.title} />
                <meta property="og:description" content={Seo.ogDescription} />
                <meta property="og:image" content="https://www.pawnecta.com/og-image.jpg" />
                <meta property="og:locale" content="es_CL" />
                <meta property="og:site_name" content="Pawnecta" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content={Seo.title} />
                <meta name="twitter:description" content={Seo.ogDescription} />
                <meta name="twitter:image" content="https://www.pawnecta.com/og-image.jpg" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'WebPage',
                            name: Seo.title,
                            description: Seo.description,
                            url: Seo.url,
                            inLanguage: 'es-CL',
                        }),
                    }}
                />
            </Head>

            <main className="flex-1">
                <HeroComponent ctaHref={ctaHref} />
                <TrustBar />

                {Beneficios.map((b, i) => (
                    <BenefitRow key={b.title} beneficio={b} index={i} ctaHref={ctaHref} />
                ))}

                <PorQueGratisSection />

                <ComoFunciona />
                <FaqSection />
                <CierreSection ctaHref={ctaHref} />
            </main>

            <StickyMobileCta ctaHref={ctaHref} />
        </div>
    );
}

export const getStaticProps: GetStaticProps<PublicaProps> = async () => {
    // Mantener el conteo para futuro chip ≥100. Hoy no se renderiza.
    try {
        const { supabase } = await import('../lib/supabaseClient');
        const { count } = await supabase
            .from('proveedores_publicos')
            .select('id', { count: 'exact', head: true });
        return { props: { totalProveedores: count ?? 0 }, revalidate: 3600 };
    } catch {
        return { props: { totalProveedores: 0 }, revalidate: 3600 };
    }
};
