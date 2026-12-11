// lib/landingContent.ts
// ---------------------------------------------------------------------------
// Contenido completo de /publica: textos, 6 beneficios con captura real,
// 3 pasos, FAQ, cierre, 2 variantes hero. Centralizado acá para que ajustes
// de copy puedan iterarse en minutos sin tocar el componente page.
//
// Reglas pedidas por PO 2026-12-09 PM:
//   1. Cada beneficio corresponde a una función que existe y funciona hoy
//      en prod para todos los proveedores aprobados (verificado por el
//      auditor en el backlog). Si una queda discontinuada, remover la
//      fila entera, no promesa a medias.
//   2. Cero "gratis para siempre". Cero testimonios. Cero cifras inventadas.
//   3. Botón repetido al final de cada sección + fijo abajo móvil.
//
// Imágenes: paths en `public/landing/*`. Antes de pin cada slot, el PO
// recibe 2 candidatas (ver `public/landing/CREDITS.md`). Mientras los
// slots siguen sin foto aprobada, el componente renderiza un placeholder
// (gradiente + ícono Lucide) que NO quiebra el layout.
// ---------------------------------------------------------------------------

import type { LucideIcon } from 'lucide-react';
import {
    Megaphone, CalendarCheck2, MessageSquare, LineChart, Star, Share2,
    UserPlus, ListChecks, Inbox,
    Compass, TrendingUp, Store,
} from 'lucide-react';

export type HeroVariant = 'A' | 'B';

export const DEFAULT_HERO_VARIANT: HeroVariant = 'A';

// ── Imágenes ─────────────────────────────────────────────────────────
// Cada slot espera `src` del archivo final en `public/landing/*` + `alt`
// descriptivo (tuteo, sin emojis). Mientras `src` sea `null`, el componente
// renderiza un placeholder genérico — el PO decide qué foto va con las
// candidatas en `public/landing/CREDITS.md`.
export interface LandingImage {
    src: string | null;
    alt: string;
    // Fuente + licencia para el archivo de créditos. Visible solo en
    // `public/landing/CREDITS.md`, no en la página.
    fuente?: string;
    licencia?: string;
    // Sprint landing-captures Phase 1 (2026-12-10) — marca una imagen
    // como captura real del producto con datos ficticios seed. La
    // página renderiza "Imágenes referenciales" debajo. Decisión PO.
    isCapture?: boolean;
    // Sprint landing-captures Phase 2 (2026-12-10) — tipo de frame CSS a
    // envolver sobre la imagen (solo cuando isCapture=true). 'mobile' usa
    // frame rounded + notch (estilo celular); 'desktop' usa frame rounded
    // + 3 window dots (estilo browser). Decisión PO: "marcos simples de
    // celular/navegador en CSS o SVG".
    deviceType?: 'mobile' | 'desktop';
}

export const LandingImages: Record<string, LandingImage> = {
    heroA: {
        src: '/landing/hero-a.webp',
        alt: 'Persona paseando varios perros con correas en un parque soleado',
        fuente: 'Pexels — Blue Bird, https://www.pexels.com/photo/7210535/',
        licencia: 'Pexels License (uso comercial libre)',
    },
    heroB: {
        src: '/landing/hero-b.webp',
        alt: 'Manos acariciando la cabeza de un perro feliz al aire libre',
        fuente: 'Unsplash — Vinícius Costa, https://unsplash.com/photos/RmuJbMY0u-4',
        licencia: 'Unsplash License',
    },
    seccion1: {
        src: '/landing/seccion1-peluqueria.webp',
        alt: 'Peluquero recortando el pelo de un perro blanco con tijeras profesionales',
        fuente: 'Unsplash — Buddy AN, https://unsplash.com/photos/LpK2xddrElI',
        licencia: 'Unsplash License',
    },
    seccion2_agenda: {
        src: '/landing/seccion2-agenda.webp',
        alt: 'Captura real del panel de solicitudes del proveedor con reservas pendientes',
        fuente: 'Captura propia staging Pawnecta — cuenta QA, datos ficticios',
        licencia: 'Propia',
        isCapture: true,
        deviceType: 'desktop',
    },
    seccion3_chat: {
        src: '/landing/seccion3-chat.webp',
        alt: 'Captura real del chat entre proveedor y tutor coordinando una reserva',
        fuente: 'Captura propia staging Pawnecta — cuenta QA, mensajes ficticios',
        licencia: 'Propia',
        isCapture: true,
        deviceType: 'desktop',
    },
    seccion4_stats: {
        src: '/landing/seccion4-stats.webp',
        alt: 'Captura real del panel de estadísticas con 182 vistas, 28 clics WhatsApp, 12 contactos y rating 4.7',
        fuente: 'Captura propia staging Pawnecta — proveedor demo "Daniela F." (non-admin), números creíbles seed',
        licencia: 'Propia',
        isCapture: true,
        deviceType: 'desktop',
    },
    seccion5_resenas: {
        src: '/landing/seccion5-resenas.webp',
        alt: 'Vista móvil del perfil público de una proveedora con badge "4.7 · 3 evaluaciones"',
        fuente: 'Captura propia staging Pawnecta — proveedor demo "Daniela F.", datos ficticios',
        licencia: 'Propia',
        isCapture: true,
        deviceType: 'mobile',
    },
    seccion6_perfil: {
        src: '/landing/seccion6-perfil.webp',
        alt: 'Vista escritorio del perfil público de una proveedora con bio, credenciales y servicios activos',
        fuente: 'Captura propia staging Pawnecta — proveedor demo "Daniela F.", datos ficticios',
        licencia: 'Propia',
        isCapture: true,
        deviceType: 'desktop',
    },
    paso1: {
        src: '/landing/paso1-registro.webp',
        alt: 'Captura móvil del formulario de registro de proveedor',
        fuente: 'Captura propia staging Pawnecta — formulario /register',
        licencia: 'Propia',
        isCapture: true,
        deviceType: 'mobile',
    },
    paso2: {
        src: '/landing/paso2-wizard.webp',
        alt: 'Captura del formulario para publicar un servicio con los campos de categoría, título, descripción y precio',
        fuente: 'Captura propia staging Pawnecta — cuenta demo proveedor, datos ficticios',
        licencia: 'Propia',
        isCapture: true,
        deviceType: 'mobile',
    },
    paso3: {
        src: '/landing/paso3-bandeja.webp',
        alt: 'Captura de la bandeja de solicitudes del proveedor mostrando reservas pendientes de confirmación',
        fuente: 'Captura propia staging Pawnecta — cuenta demo proveedor, solicitudes ficticias',
        licencia: 'Propia',
        isCapture: true,
        deviceType: 'mobile',
    },
};

// ── Hero ─────────────────────────────────────────────────────────────
export const Hero = {
    eyebrow: 'Para profesionales del cuidado animal',
    h1Pre: 'Consigue más clientes para tu servicio de mascotas.',
    h1Destacado: 'Gratis.',
    bajada:
        'Publica tu servicio en minutos y recibe solicitudes de tutores de tu comuna. Sin costo de inscripción y sin comisión: lo que cobras es tuyo.',
    cta: 'Publicar mi servicio gratis',
    trustChips: ['Gratis', 'Sin comisión', 'Publicas en minutos'],
} as const;

// ── 6 Beneficios con captura real ────────────────────────────────────
export interface Beneficio {
    icon: LucideIcon;
    title: string;
    body: string;
    imageKey: keyof typeof LandingImages;
}

export const Beneficios: Beneficio[] = [
    {
        icon: Megaphone,
        title: 'Clientes sin pagar publicidad',
        body: 'Los tutores te encuentran por categoría y comuna. Nosotros traemos la demanda.',
        imageKey: 'seccion1',
    },
    {
        icon: CalendarCheck2,
        title: 'Agenda incluida',
        body: 'Define tus horarios y recibe reservas en línea, por hora o por noche, con recordatorio automático al tutor.',
        imageKey: 'seccion2_agenda',
    },
    {
        icon: MessageSquare,
        title: 'Chat con tus clientes',
        body: 'Responde consultas y coordina sin dar tu número si no quieres.',
        imageKey: 'seccion3_chat',
    },
    {
        icon: LineChart,
        title: 'Estadísticas de tu ficha',
        body: 'Mira cuántas personas vieron tu servicio y cuántas te contactaron.',
        imageKey: 'seccion4_stats',
    },
    {
        icon: Star,
        title: 'Reseñas que te recomiendan',
        body: 'Cada cliente puede evaluarte, y esas notas trabajan por ti.',
        imageKey: 'seccion5_resenas',
    },
    {
        icon: Share2,
        title: 'Perfil propio para compartir',
        body: 'Un link con tus servicios, fotos y redes para WhatsApp e Instagram, con sello de identidad verificada si lo pides.',
        imageKey: 'seccion6_perfil',
    },
];

// ── ¿Por qué es gratis? (3 bloques + compromiso) ─────────────────────
// Textos aprobados por PO 2026-12-09 vespertino. NO modificar sin GO:
// cada palabra calzó con una decisión de modelo de negocio. Cero promesas,
// plazos ni cifras.
export interface PorQueGratisBloque {
    icon: LucideIcon;
    title: string;
    body: string;
}

export const PorQueGratis = {
    h2: '¿Por qué es gratis?',
    bloques: [
        {
            icon: Compass,
            title: 'Qué queremos ser',
            body: 'La plataforma más completa de servicios para mascotas en Chile: un solo lugar donde los tutores encuentran y eligen con reseñas reales.',
        },
        {
            icon: TrendingUp,
            title: 'Por qué te conviene estar desde ahora',
            body: 'Quienes llegan primero acumulan reseñas y visibilidad antes que el resto. Tu ficha empieza a trabajar por ti desde el primer día.',
        },
        {
            icon: Store,
            title: 'Cómo nos financiaremos',
            body: 'Hoy no cobramos nada. Más adelante nos financiaremos con publicidad de marcas del rubro y con opciones de mayor visibilidad para quien las quiera. No cobraremos comisión por tus clientes.',
        },
    ] satisfies PorQueGratisBloque[],
    compromiso: 'Nuestro compromiso: publicar tu servicio y recibir clientes seguirá siendo gratis. Lo que sea pagado será siempre opcional.',
} as const;

// ── Cómo funciona (3 pasos) ──────────────────────────────────────────
export interface Paso {
    icon: LucideIcon;
    n: number;
    title: string;
    body: string;
    imageKey: keyof typeof LandingImages;
}

export const Pasos: Paso[] = [
    {
        icon: UserPlus,
        n: 1,
        title: 'Te registras',
        body: 'Correo y datos básicos. Toma un par de minutos.',
        imageKey: 'paso1',
    },
    {
        icon: ListChecks,
        n: 2,
        title: 'Publicas tu servicio',
        body: 'Eliges categoría, pones precio y comunas donde trabajas. Tu ficha queda activa inmediatamente.',
        imageKey: 'paso2',
    },
    {
        icon: Inbox,
        n: 3,
        title: 'Recibes solicitudes',
        body: 'Los tutores te encuentran, reservan en tu agenda o te escriben al chat. Tú coordinas el detalle.',
        imageKey: 'paso3',
    },
];

// ── FAQ ──────────────────────────────────────────────────────────────
export interface FaqItem {
    q: string;
    a: string;
}

export const Faq: FaqItem[] = [
    {
        q: '¿De verdad es gratis?',
        a: 'Sí. Publicar no tiene costo y no cobraremos comisión por reserva.',
    },
    {
        q: '¿Cómo se va a financiar Pawnecta?',
        a: 'Pawnecta no cobra comisión ni participa de tus pagos. Nos financiaremos con publicidad de marcas relacionadas con mascotas y con opciones voluntarias para destacar tu ficha. Publicar y recibir clientes seguirá siendo gratis.',
    },
    {
        q: '¿Cómo me pagan?',
        a: 'Directo, entre tú y el tutor. Pawnecta no interviene en el pago.',
    },
    {
        q: '¿Qué necesito para partir?',
        a: 'Un correo y los datos básicos de tu servicio. Las fotos y los detalles los puedes agregar después.',
    },
    {
        q: '¿Puedo ofrecer más de un servicio?',
        a: 'Sí, los que quieras.',
    },
];

// ── Cierre ───────────────────────────────────────────────────────────
export const Cierre = {
    h2: 'Tu próximo cliente ya está buscando.',
    h2Destacado: 'Publica gratis hoy.',
    cta: 'Publicar mi servicio gratis',
} as const;

// ── SEO ──────────────────────────────────────────────────────────────
export const Seo = {
    title: 'Publica tu servicio para mascotas gratis — Pawnecta',
    description:
        'Consigue más clientes para tu servicio de mascotas sin pagar publicidad ni comisión. Publica en minutos y recibe reservas en tu comuna.',
    url: 'https://www.pawnecta.com/publica',
    ogDescription: 'Gratis, sin comisión, publicas en minutos.',
} as const;
