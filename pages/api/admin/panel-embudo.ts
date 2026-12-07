// pages/api/admin/panel-embudo.ts
// ----------------------------------------------------------------------------
// Sprint Bloque D item 10 (2026-12-07) — PANEL-EMBUDO.
//
// Vista admin con conteos simples del embudo de conversión:
//   1. Registros proveedores por semana (últimas 8 semanas).
//   2. Registros tutores por semana (últimas 8 semanas).
//   3. Publicaron primer servicio = proveedores con >=1 servicio activo.
//   4. Completaron ficha = proveedores con foto + bio + comuna + contacto
//      (whatsapp/teléfono) — proxy mínimo del "perfil usable".
//   5. Origen de registros = placeholder "N/A" hasta ORIGEN-REGISTROS (item 9).
//
// GATE: verifySession + isAdmin (patrón id-only).
// ----------------------------------------------------------------------------
import type { NextApiRequest, NextApiResponse } from 'next';
import { wrapApiHandlerWithSentry } from '@sentry/nextjs';
import { createClient } from '@supabase/supabase-js';
import { verifySession, isAdmin } from '../../../lib/apiAuth';
import { apiLimiter } from '../../../lib/rateLimit';
import { logSupabaseError } from '../../../lib/logSupabaseError';

export type PanelEmbudoResponse = {
    registros_por_semana: Array<{
        semana_iso: string; // 'YYYY-Www' (ISO week).
        semana_inicio: string; // 'YYYY-MM-DD' (lunes de la semana).
        proveedores: number;
        tutores: number;
    }>;
    publicaron_primer_servicio: {
        total_proveedores_aprobados: number;
        con_al_menos_1_servicio_activo: number;
    };
    completaron_ficha: {
        total_proveedores_aprobados: number;
        con_ficha_minima_completa: number;
    };
    origen_de_registros: {
        disponible: false;
        mensaje: string;
    };
};

// Lunes ISO de la fecha dada (como ancla de semana).
function mondayOf(isoDate: string): string {
    const d = new Date(isoDate);
    const day = d.getUTCDay(); // 0=domingo, 1=lunes, ..., 6=sábado
    const diff = day === 0 ? -6 : 1 - day;
    d.setUTCDate(d.getUTCDate() + diff);
    return d.toISOString().slice(0, 10);
}

// ISO week string 'YYYY-Www' del lunes dado.
function isoWeek(mondayIso: string): string {
    const d = new Date(mondayIso + 'T00:00:00Z');
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + yearStart.getUTCDay() + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    if (!(await apiLimiter(req, res))) return;

    const userId = await verifySession(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: 'Forbidden' });

    const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    try {
        // ── (1) Registros por semana — últimas 8 semanas desde hoy.
        const hoy = new Date();
        const hace8Semanas = new Date(hoy.getTime() - 8 * 7 * 86400000);
        const cutoffIso = hace8Semanas.toISOString();

        const [provsResult, tutoresResult] = await Promise.all([
            supabaseAdmin
                .from('proveedores')
                .select('created_at')
                .eq('estado', 'aprobado')
                .gte('created_at', cutoffIso),
            supabaseAdmin
                .from('usuarios_buscadores')
                .select('created_at')
                .gte('created_at', cutoffIso),
        ]);
        logSupabaseError('api-admin:panel-embudo:provs8w', provsResult.error);
        logSupabaseError('api-admin:panel-embudo:tutores8w', tutoresResult.error);
        if (provsResult.error) throw provsResult.error;
        if (tutoresResult.error) throw tutoresResult.error;

        // Agregar por semana ISO.
        const semanasMap = new Map<string, { semana_inicio: string; proveedores: number; tutores: number }>();
        for (const row of (provsResult.data ?? []) as Array<{ created_at: string }>) {
            const mon = mondayOf(row.created_at);
            if (!semanasMap.has(mon)) semanasMap.set(mon, { semana_inicio: mon, proveedores: 0, tutores: 0 });
            semanasMap.get(mon)!.proveedores++;
        }
        for (const row of (tutoresResult.data ?? []) as Array<{ created_at: string }>) {
            const mon = mondayOf(row.created_at);
            if (!semanasMap.has(mon)) semanasMap.set(mon, { semana_inicio: mon, proveedores: 0, tutores: 0 });
            semanasMap.get(mon)!.tutores++;
        }
        const registros_por_semana = Array.from(semanasMap.entries())
            .map(([mon, v]) => ({
                semana_iso: isoWeek(mon),
                semana_inicio: v.semana_inicio,
                proveedores: v.proveedores,
                tutores: v.tutores,
            }))
            .sort((a, b) => a.semana_inicio.localeCompare(b.semana_inicio));

        // ── (2) Publicaron primer servicio.
        const totalAprobados = await supabaseAdmin
            .from('proveedores')
            .select('id', { count: 'exact', head: true })
            .eq('estado', 'aprobado');
        logSupabaseError('api-admin:panel-embudo:total-aprobados', totalAprobados.error);
        if (totalAprobados.error) throw totalAprobados.error;

        // Proveedores con al menos 1 servicio activo (count de distinct
        // proveedor_id). Fetch IDs + unique en JS — evita subquery compleja.
        const { data: svcActivos, error: svcErr } = await supabaseAdmin
            .from('servicios_publicados')
            .select('proveedor_id')
            .eq('activo', true);
        logSupabaseError('api-admin:panel-embudo:svc-activos', svcErr);
        if (svcErr) throw svcErr;
        const idsConServicio = new Set((svcActivos ?? []).map((r: { proveedor_id: string }) => r.proveedor_id));

        // ── (3) Completaron ficha = proveedores aprobados con foto +
        //        bio + comuna + al menos uno de whatsapp/teléfono.
        //        Proxy mínimo del "perfil usable".
        const { data: fichaRows, error: fichaErr } = await supabaseAdmin
            .from('proveedores')
            .select('id, foto_perfil, bio, comuna, whatsapp, telefono')
            .eq('estado', 'aprobado');
        logSupabaseError('api-admin:panel-embudo:ficha-rows', fichaErr);
        if (fichaErr) throw fichaErr;
        const conFichaCompleta = (fichaRows ?? []).filter((p: {
            foto_perfil: string | null;
            bio: string | null;
            comuna: string | null;
            whatsapp: string | null;
            telefono: string | null;
        }) =>
            !!p.foto_perfil && !!p.bio && !!p.comuna && (!!p.whatsapp || !!p.telefono)
        ).length;

        const response: PanelEmbudoResponse = {
            registros_por_semana,
            publicaron_primer_servicio: {
                total_proveedores_aprobados: totalAprobados.count ?? 0,
                con_al_menos_1_servicio_activo: idsConServicio.size,
            },
            completaron_ficha: {
                total_proveedores_aprobados: totalAprobados.count ?? 0,
                con_ficha_minima_completa: conFichaCompleta,
            },
            origen_de_registros: {
                disponible: false,
                mensaje: 'Pendiente item ORIGEN-REGISTROS (UTM tracking al signup).',
            },
        };

        return res.status(200).json(response);
    } catch (err) {
        return res.status(500).json({ error: (err as Error).message });
    }
}

export default wrapApiHandlerWithSentry(handler, '/api/admin/panel-embudo');
