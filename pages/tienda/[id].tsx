// Sprint TIENDAS opción A PR E (2026-12-03). Ficha pública dedicada
// `/tienda/[id]`. Alternativa URL-dedicada a embeber TiendaFichaView
// dentro de /proveedor/[id] — mantiene la ficha de proveedor servicios
// intacta y da una URL SEO limpia para tiendas puras.
//
// Fetch: vista `proveedores_publicos` ya expone columnas tienda_*
// (verificado via supabase-prod-ro 2026-12-03 15:59 UTC) + tipo_perfil.
// Si el proveedor consultado NO tiene tipo_perfil='tienda' o 'ambos',
// devolvemos 404 — el mismo id vive también en /proveedor/[id] para
// perfiles 'servicios' / 'ambos'.
//
// SEO: title + description en metadata. ISR revalidate 300s (5min).

import type { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import { supabase } from '../../lib/supabaseClient';
import { esTienda, type TiendaData, type TipoPerfil, type TiendaTipo, type TiendaHorario } from '../../lib/types/tienda';
import TiendaFichaView from '../../components/Tiendas/TiendaFichaView';

interface Props {
    tienda: TiendaData;
}

export default function TiendaPage({ tienda }: Props) {
    const nombre = tienda.nombre_publico || 'Tienda';
    const comunaTxt = tienda.comuna ? ` en ${tienda.comuna}` : '';
    const titulo = `${nombre}${comunaTxt} | Pawnecta`;
    const bioTrim = (tienda.bio || '').trim();
    const descripcion = bioTrim
        ? bioTrim.slice(0, 160)
        : `${nombre} — tienda para mascotas en Pawnecta${comunaTxt}.`;

    return (
        <>
            <Head>
                <title>{titulo}</title>
                <meta name="description" content={descripcion} />
                <meta property="og:title" content={titulo} />
                <meta property="og:description" content={descripcion} />
                {tienda.logo && <meta property="og:image" content={tienda.logo} />}
                <meta property="og:type" content="profile" />
            </Head>
            <main className="min-h-screen bg-slate-50">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
                    <TiendaFichaView tienda={tienda} />
                </div>
            </main>
        </>
    );
}

// ISR — path-on-demand con revalidate 300s. Patrón idéntico a
// /proveedor/[id] (sprint cache-fichas, PR #269).
export const getStaticPaths: GetStaticPaths = async () => {
    return { paths: [], fallback: 'blocking' };
};

export const getStaticProps: GetStaticProps<Props> = async (context) => {
    // Sprint tiendas-off (2026-12-03) — gate TIENDAS_ENABLED. En prod
    // responde 404 hasta GO visual del PO. Staging + previews encendido.
    const { TIENDAS_ENABLED } = await import('../../lib/featureFlags');
    if (!TIENDAS_ENABLED) {
        return { notFound: true, revalidate: 60 };
    }

    const { id } = context.params as { id: string };

    try {
        const { data, error } = await supabase
            .from('proveedores_publicos')
            .select(`
                id, nombre_publico, foto_perfil, bio, comuna,
                tipo_perfil, tienda_tipo, tienda_direccion, tienda_horario,
                tienda_sitio_web, tienda_zona_despacho, tienda_lat, tienda_lng,
                verificacion_estado
            `)
            .eq('id', id)
            .maybeSingle();

        if (error || !data) {
            return { notFound: true, revalidate: 60 };
        }

        // Guard: solo perfiles con tipo_perfil='tienda' o 'ambos' se
        // renderizan en /tienda/[id]. Los 'servicios' puros caen en 404 —
        // el id del mismo proveedor vive en /proveedor/[id].
        if (!esTienda(data.tipo_perfil)) {
            return { notFound: true, revalidate: 60 };
        }

        const tienda: TiendaData = {
            id: data.id as string,
            nombre_publico: (data.nombre_publico as string | null) ?? null,
            logo: (data.foto_perfil as string | null) ?? null,
            bio: (data.bio as string | null) ?? null,
            comuna: (data.comuna as string | null) ?? null,
            tipo_perfil: data.tipo_perfil as TipoPerfil,
            tienda_tipo: data.tienda_tipo as TiendaTipo,
            tienda_direccion: (data.tienda_direccion as string | null) ?? null,
            tienda_horario: (data.tienda_horario as TiendaHorario | null) ?? null,
            tienda_sitio_web: (data.tienda_sitio_web as string | null) ?? null,
            tienda_zona_despacho: (data.tienda_zona_despacho as string[] | null) ?? null,
            tienda_lat: (data.tienda_lat as number | null) ?? null,
            tienda_lng: (data.tienda_lng as number | null) ?? null,
            // categorias_tienda: pendiente de fetch (relación m2m futura)
            verificacion_estado: (data.verificacion_estado as TiendaData['verificacion_estado']) ?? 'sin_enviar',
        };

        return {
            props: { tienda },
            revalidate: 300,
        };
    } catch (e) {
        console.error('Error en getStaticProps de tienda', e);
        return { notFound: true, revalidate: 60 };
    }
};
