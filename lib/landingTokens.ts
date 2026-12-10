// lib/landingTokens.ts
// ---------------------------------------------------------------------------
// Tokens visuales de la landing /publica. Centralizados acá para que los
// ajustes del PO (tamaños de título, color/forma del botón, espaciados)
// puedan cambiarse en minutos sin tocar la estructura del page.
//
// Convención: todo valor es un string Tailwind class — se compone directo
// en className. Cuando un token tenga variantes móvil/escritorio, se
// incluyen las dos clases separadas por espacio (ej. "text-3xl md:text-6xl").
// ---------------------------------------------------------------------------

export const LandingTokens = {
    // ── Tipografía ────────────────────────────────────────────────────
    typography: {
        // Jerarquía marcada: H1 muy grande, H2 mediano, bajada grande,
        // body cómodo. Font system heredado: sans → Outfit.
        h1: 'text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05]',
        h2: 'text-3xl md:text-4xl font-bold tracking-tight leading-tight',
        h3: 'text-xl md:text-2xl font-semibold tracking-tight leading-snug',
        bajada: 'text-lg md:text-xl leading-relaxed',
        body: 'text-base md:text-lg leading-relaxed',
        bodySmall: 'text-sm leading-relaxed',
        eyebrow: 'text-xs md:text-sm font-semibold tracking-widest uppercase',
        // Palabra destacada "Gratis" (H1) — accent-600 para contraste
        // con fondo claro + accent-400 si el hero va sobre foto oscura.
        destacado: 'text-accent-600',
        destacadoSobreFoto: 'text-accent-300',
    },

    // ── Colores de fondo alternados entre secciones ───────────────────
    bg: {
        base: 'bg-white',
        soft: 'bg-slate-50',
        deep: 'bg-deep-900 text-white',
        trust: 'bg-accent-50',
    },

    // ── Texto ─────────────────────────────────────────────────────────
    text: {
        primary: 'text-slate-900',
        secondary: 'text-slate-700',
        muted: 'text-slate-500',
        onDeep: 'text-white',
    },

    // ── Botón CTA principal ───────────────────────────────────────────
    cta: {
        base: 'inline-flex items-center justify-center gap-2 bg-accent-600 hover:bg-accent-700 active:bg-accent-800 text-white font-semibold rounded-xl shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2',
        sizeLarge: 'px-8 py-4 text-lg',
        sizeMedium: 'px-6 py-3 text-base',
        // Para la barra fija de móvil
        sizeMobileFull: 'px-6 py-3.5 text-base w-full',
    },

    // ── Espaciados verticales entre secciones ─────────────────────────
    section: {
        // Padding vertical de cada sección. Más respiro a móvil para
        // que no se sienta apelmazado.
        pad: 'py-14 md:py-20',
        padLarge: 'py-20 md:py-28',
        padCompact: 'py-10 md:py-14',
        // Max width consistente con el resto del sitio
        container: 'max-w-6xl mx-auto px-4 sm:px-6',
        containerNarrow: 'max-w-4xl mx-auto px-4 sm:px-6',
    },

    // ── Tarjetas (para FAQ y donde haga falta) ────────────────────────
    card: {
        base: 'bg-white border border-slate-200 rounded-2xl p-6 md:p-7 shadow-sm',
    },

    // ── Franja de confianza (debajo del hero) ─────────────────────────
    trustBar: {
        container: 'bg-accent-50 border-y border-accent-100',
        inner: 'max-w-4xl mx-auto px-4 py-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-accent-800',
    },

    // ── Fila alternada foto/texto ─────────────────────────────────────
    benefitRow: {
        wrapper: 'grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center',
        // Orden invertido por fila par: imagen a la derecha en móvil
        // siempre arriba; en desktop alterna.
        imageWrapper: 'rounded-2xl overflow-hidden shadow-lg bg-slate-100 aspect-[4/3]',
        iconChip: 'inline-flex items-center justify-center w-11 h-11 rounded-xl bg-accent-100 text-accent-700 mb-4',
    },

    // ── Hero ──────────────────────────────────────────────────────────
    hero: {
        // Variante A: foto de fondo full con overlay + texto encima.
        variantA: {
            section: 'relative min-h-[560px] md:min-h-[640px] flex items-center justify-center text-white',
            overlay: 'absolute inset-0 bg-gradient-to-b from-deep-900/80 via-deep-900/60 to-deep-900/70',
            content: 'relative max-w-4xl mx-auto px-4 sm:px-6 py-16 md:py-24 text-center',
        },
        // Variante B: foto a un lado (derecha), texto al otro (izquierda) en md+.
        variantB: {
            section: 'bg-gradient-to-b from-accent-50 to-white',
            wrapper: 'max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 items-center',
            textCol: 'md:pr-4',
            imageWrapper: 'rounded-3xl overflow-hidden shadow-xl bg-slate-200 aspect-[4/3] md:aspect-[4/5]',
        },
    },

    // ── Barra fija de móvil con CTA ───────────────────────────────────
    stickyMobile: {
        wrapper: 'md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] px-4 py-3',
        // deja padding bottom al body principal para que no tape contenido.
        bodyPadding: 'pb-24 md:pb-0',
    },
} as const;
