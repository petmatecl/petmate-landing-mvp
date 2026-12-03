import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { createClient } from '@supabase/supabase-js';
import { verifySession, isAdmin } from '../../../lib/apiAuth';
import { apiLimiter } from '../../../lib/rateLimit';
import { logSupabaseError } from '../../../lib/logSupabaseError';

// Sprint PERF F5 (2026-11-27) — endpoint on-demand revalidation para la ficha
// pública de un servicio. Validaciones defensivas:
//   - POST solo.
//   - Rate limit apiLimiter (30 req/min por IP).
//   - verifySession → debe venir con Authorization: Bearer <access_token>.
//   - servicioId debe ser UUID válido (NO ruta arbitraria del cliente).
//   - Ownership check: el caller es el proveedor del servicio O admin.
//
// Sprint revalid-desac (2026-12-03) — ampliado: al desactivar / reactivar /
// editar un servicio, invalidar además las superficies de listado que
// mostraban (o dejarán de mostrar) la card:
//   - / (home, ISR 30s)
//   - /{seoSlug} (landing categoría, ISR 3600s) — mapa BD→SEO hardcoded
//     igual al `getStaticPaths` de `pages/[categoria]/index.tsx`.
//   - /{seoSlug}/{comunaSlug} por cada comuna en `servicios_publicados.
//     comunas_cobertura`. La landing `[comuna]` usa fallback: 'blocking',
//     entonces revalidate funciona para cualquier comuna (ya cacheada o no).
// Sin este fix, la card de un servicio desactivado persiste hasta 1h en la
// landing categoría + 60s en landing cat-comuna + 30s en el home, llevando
// a tutores a páginas que al click dan 404.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Mapa BD categoria.slug → SEO slug usado en las rutas de `/[categoria]`.
// Mantener alineado con `pages/[categoria]/index.tsx > getStaticPaths`.
// Las categorías sin mapeo (etologia, fotografia) no tienen landing SEO
// dedicada → se skipean silente.
const CATEGORIA_BD_TO_SEO: Record<string, string> = {
    'cuidado': 'cuidado',
    'guarderia': 'guarderia-diurna',
    'paseos': 'paseo',
    'peluqueria': 'peluqueria',
    'adiestramiento': 'adiestramiento',
    'veterinario': 'veterinaria',
    'traslado': 'traslado',
    'retratos': 'retratos',
    'servicios-funerarios': 'servicios-funerarios',
};

// Slugify comuna — misma fn que `pages/[categoria]/[comuna].tsx > comunaToSlug`.
// Duplicada acá para no importar desde pages/ (API routes evitan cross-import
// de componentes pesados). Mantener alineada si la del page cambia.
function comunaSlug(nombre: string): string {
    return nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!(await apiLimiter(req, res))) return;

    const userId = await verifySession(req);
    if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const body = (req.body ?? {}) as { servicioId?: unknown };
    const servicioId = typeof body.servicioId === 'string' ? body.servicioId : '';
    if (!UUID_RE.test(servicioId)) {
        return res.status(400).json({ error: 'servicioId inválido' });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
        return res.status(500).json({ error: 'Missing config' });
    }
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    // Mapear servicioId → proveedor_id + auth_user_id del dueño +
    // categoría (para landing SEO) + comunas_cobertura (para landing
    // cat-comuna). El JOIN con categorias_servicio trae el slug BD que
    // mapeamos a slug SEO vía CATEGORIA_BD_TO_SEO.
    const { data: svc, error: svcErr } = await supabaseAdmin
        .from('servicios_publicados')
        .select('proveedor_id, comunas_cobertura, proveedores!inner(auth_user_id), categoria:categorias_servicio(slug)')
        .eq('id', servicioId)
        .maybeSingle();
    logSupabaseError('api:revalidate-servicio:lookup', svcErr, { servicioId });

    // Si el servicio no existe (fue eliminado), igual revalidamos /servicio/{id}
    // para que Next cachee el 404. Sin ownership check en este caso: solo
    // admin puede dispararlo para IDs huérfanos.
    const proveedorAuthId = (svc?.proveedores as any)?.auth_user_id ?? null;
    const proveedorId = svc?.proveedor_id ?? null;
    const categoriaSlugBd: string | null = (svc?.categoria as any)?.slug ?? null;
    const comunasCobertura: string[] = Array.isArray(svc?.comunas_cobertura)
        ? (svc!.comunas_cobertura as string[])
        : [];

    const adminFlag = await isAdmin(userId);
    const isOwner = proveedorAuthId !== null && proveedorAuthId === userId;
    if (!adminFlag && !isOwner) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    // Construir lista de paths a revalidar. Fire-and-forget: errores en
    // una ruta no impiden revalidar las otras (Promise.allSettled).
    const pathsToRevalidate: string[] = [
        `/servicio/${servicioId}`,
        '/', // home — ISR 30s, muestra grid de servicios_publicados
    ];
    if (proveedorId) {
        pathsToRevalidate.push(`/proveedor/${proveedorId}`);
    }
    const seoSlug = categoriaSlugBd ? CATEGORIA_BD_TO_SEO[categoriaSlugBd] : null;
    if (seoSlug) {
        pathsToRevalidate.push(`/${seoSlug}`); // landing categoría — ISR 3600s
        // Landing cat-comuna por cada comuna de cobertura. [comuna].tsx usa
        // fallback: 'blocking' → revalidate es seguro para cualquier slug.
        for (const comuna of comunasCobertura) {
            if (!comuna || typeof comuna !== 'string') continue;
            const cSlug = comunaSlug(comuna);
            if (cSlug) pathsToRevalidate.push(`/${seoSlug}/${cSlug}`);
        }
    }

    const results = await Promise.allSettled(
        pathsToRevalidate.map((path) => res.revalidate(path)),
    );
    const errors = results
        .filter((r) => r.status === 'rejected')
        .map((r) => (r as PromiseRejectedResult).reason?.message ?? 'unknown');

    if (errors.length > 0) {
        console.error('[revalidate/servicio] errores:', errors);
        return res.status(200).json({ revalidated: false, errors });
    }
    return res.status(200).json({ revalidated: true });
}

export default wrapApiHandlerWithSentry(handler, '/api/revalidate/servicio');
