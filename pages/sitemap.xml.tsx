import { GetServerSideProps } from "next";
import { supabase } from "../lib/supabaseClient";
import { COMUNAS_SEO } from "./[categoria]/[comuna]";
import { BLOG_POSTS } from "../lib/blogData";

const STATIC_ROUTES = [
    "/", "/explorar", "/publica", "/blog", "/eventos", "/faq", "/terminos", "/privacidad",
];

// Sprint SITEMAP-CATEGORIAS (2026-12-01). Lista mirror de los getStaticPaths
// de pages/[categoria]/index.tsx y pages/[categoria]/[comuna].tsx — slugs
// de SEO (distinto a slugs BD en algunos casos: guarderia-diurna, paseo,
// veterinaria). 'servicios-funerarios' agregada del sprint funerarios
// 2026-12-01. Deuda: cuando Tiendas aterrice, sumar 'tiendas' si tendrá
// landing SEO propia distinta a /explorar?tipo=tienda.
const CATEGORIA_SLUGS_SEO = [
    'cuidado',
    'guarderia-diurna',
    'paseo',
    'peluqueria',
    'adiestramiento',
    'veterinaria',
    'traslado',
    'servicios-funerarios',
];

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
    // Fetch approved providers — la vista proveedores_publicos solo expone
    // aprobados por diseño (mismo patrón que /servicio/[id].tsx gSSP).
    const { data: proveedores, error: proveedoresError } = await supabase
        .from("proveedores_publicos")
        .select("id, updated_at");

    // Fetch active services (PL1-C, Sprint PRELAUNCH-1): además del filtro
    // activo=true, cruzamos con la vista proveedores_publicos para excluir
    // servicios cuyo proveedor no está aprobado. Sin este cruce, el sitemap
    // publica URLs que el gSSP responde con notFound:true → Google reindexa
    // 404s. La vista solo expone aprobados → filtro en memoria por proveedor_id.
    const { data: servicios, error: serviciosError } = await supabase
        .from("servicios_publicados")
        .select("id, updated_at, proveedor_id")
        .eq("activo", true);

    // Sprint EVENTOS-MVP-PULIDO PR 2 (2026-11-24): fetch de eventos
    // individuales publicados + no deleted + fecha futura (misma lógica
    // que /eventos lista + RLS public_read). Sitemap incluye cada
    // /eventos/[id] para que buscadores indexen. Eventos pasados no se
    // listan ni en sitemap (page detalle vuelve 404 para pasados).
    const today = new Date().toISOString().slice(0, 10);
    const { data: eventos, error: eventosError } = await supabase
        .from("eventos")
        .select("id, fecha")
        .eq("publicado", true)
        .is("deleted_at", null)
        .gte("fecha", today);

    // Sweep #1 fix B2 (2026-08-07) — FAIL-LOUD:
    // Si cualquiera de los 3 fetches falla o retorna null, el sitemap SIN el
    // dataset completo NO debe servir XML "válido pero vacío" con 200 OK.
    // El bug pre-fix era: `|| []` colapsaba silencioso → sitemap con solo 6
    // STATIC_ROUTES + Cache-Control s-maxage=3600 → Google recrawls, sees
    // shrunken sitemap, drops previously-indexed /servicio/* + /proveedor/*
    // → catástrofe SEO silente por ≥1h. Fix: retornar HTTP 500 SIN
    // Cache-Control cacheable, que la CDN + Google no persistan el error.
    // El próximo crawl retornará al sitemap completo.
    //
    // Eventos NO entran en el FAIL-LOUD gate: si la tabla no existe (pre-
    // apply de la migration EVENTOS MVP en algún entorno) o el fetch falla,
    // caemos a sitemap sin eventos individuales — aceptable. El array se
    // normaliza a [] en el concat. Las tablas críticas SEO (proveedores +
    // servicios) siguen con el gate hard.
    if (proveedoresError || serviciosError || proveedores === null || servicios === null) {
        const errorSummary = [
            proveedoresError && `proveedores_publicos: ${proveedoresError.message}`,
            serviciosError && `servicios_publicados: ${serviciosError.message}`,
            proveedores === null && !proveedoresError && "proveedores fetch returned null",
            servicios === null && !serviciosError && "servicios fetch returned null",
        ].filter(Boolean).join(" | ");
        console.error(`[sitemap] fetch failure — aborting sitemap generation:`, errorSummary);
        res.setHeader("Content-Type", "text/plain");
        // Cache-Control: no-store — asegurar que la CDN NO cachee el error.
        // Recovery: próximo crawl regenera cuando la DB responda.
        res.setHeader("Cache-Control", "no-store");
        res.statusCode = 500;
        res.write(`Sitemap generation failed: ${errorSummary}`);
        res.end();
        return { props: {} };
    }

    const proveedoresAprobadosIds = new Set(proveedores.map(p => p.id));
    const serviciosPublicables = servicios.filter(
        s => proveedoresAprobadosIds.has(s.proveedor_id)
    );

    const now = new Date().toISOString().split('T')[0];

    let urls = STATIC_ROUTES.map(r =>
        `  <url><loc>https://pawnecta.com${r}</loc><lastmod>${now}</lastmod><priority>${r === '/' ? '1.0' : '0.7'}</priority></url>`
    );

    // Provider profiles (todos los aprobados).
    urls = urls.concat(proveedores.map(p =>
        `  <url><loc>https://pawnecta.com/proveedor/${p.id}</loc><lastmod>${(p.updated_at || now).split('T')[0]}</lastmod><priority>0.8</priority></url>`
    ));

    // Service pages — solo servicios activos de proveedores aprobados.
    urls = urls.concat(serviciosPublicables.map(s =>
        `  <url><loc>https://pawnecta.com/servicio/${s.id}</loc><lastmod>${(s.updated_at || now).split('T')[0]}</lastmod><priority>0.9</priority></url>`
    ));

    // Sprint EVENTOS-MVP-PULIDO PR 2 (2026-11-24): eventos individuales
    // publicados + futuros. Fallback a [] si el fetch falló (gate suave,
    // ver nota arriba). Priority 0.6 — contenido temporal, menor que
    // servicios/proveedores que son evergreen.
    if (eventosError) {
        console.warn('[sitemap] eventos fetch failed, skipping eventos individuales:', eventosError.message);
    }
    const eventosList = eventos ?? [];
    urls = urls.concat(eventosList.map(e =>
        `  <url><loc>https://pawnecta.com/eventos/${e.id}</loc><lastmod>${now}</lastmod><priority>0.6</priority></url>`
    ));

    // Sprint SITEMAP-CATEGORIAS (2026-12-01). Landings SEO por categoría +
    // combos categoría × comuna. 8 cats × 15 comunas = 120 URLs / cat.
    // Pre-sprint: estas URLs se renderizaban via SSG (getStaticPaths) pero
    // NO estaban en sitemap.xml → Google no las indexaba automáticamente.
    // Priority 0.6 — contenido evergreen SEO, menor que fichas /servicio/
    // (0.9) y /proveedor/ (0.8) por abajo del sitio real.
    urls = urls.concat(CATEGORIA_SLUGS_SEO.map(cat =>
        `  <url><loc>https://pawnecta.com/${cat}</loc><lastmod>${now}</lastmod><priority>0.6</priority></url>`
    ));
    for (const cat of CATEGORIA_SLUGS_SEO) {
        for (const com of COMUNAS_SEO) {
            urls.push(
                `  <url><loc>https://pawnecta.com/${cat}/${com.slug}</loc><lastmod>${now}</lastmod><priority>0.5</priority></url>`
            );
        }
    }

    // Sprint BLOG-GANAR-CUIDANDO (2026-12-09). Posts individuales del blog.
    // Antes: solo /blog (índice) estaba en STATIC_ROUTES → Google indexaba
    // la lista pero no los posts. Agregamos todos los posts con priority
    // 0.5 — evergreen SEO content de captación tutor/proveedor.
    urls = urls.concat(BLOG_POSTS.map(p =>
        `  <url><loc>https://pawnecta.com/blog/${p.slug}</loc><lastmod>${p.date}</lastmod><priority>0.5</priority></url>`
    ));

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

    res.setHeader("Content-Type", "text/xml");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate");
    res.write(xml);
    res.end();

    return { props: {} };
};

export default function Sitemap() { return null; }
