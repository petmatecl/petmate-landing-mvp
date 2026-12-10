// lib/useProveedorStats.ts
// ---------------------------------------------------------------------------
// Sprint tipo-b lote 1 (2026-09-09) — hook de stats del dashboard proveedor.
// Sprint rpc-stats-fix (2026-12-10) — REFACTOR: reemplaza 7 queries directas
// contra `eventos_tracking` + 2 contra otras tablas por UNA llamada RPC
// `public.proveedor_stats(p_proveedor_id uuid)`.
//
// Motivo del refactor: `eventos_tracking` en prod tiene RLS ENABLED pero cero
// policy de SELECT para authenticated — el hook anterior retornaba 0 a TODOS
// los proveedores reales. Bug descubierto 2026-12-10, sprint landing-captures
// Phase 2. Ver `migrations/20261210_rpc_proveedor_stats.sql` para la RPC.
//
// La RPC es SECURITY DEFINER con validación ownership (auth.uid() = propio
// proveedor OR is_admin()). Cero exposición de filas — solo agregados.
//
// Shape del return de la RPC (una fila):
//   vistas_7d · vistas_prev_7d · conversaciones_30d · whatsapp_clicks_30d
//   · contactos_30d · rating_promedio · total_evaluaciones
// El cálculo de trend y conversion rate se mantiene en el hook (misma
// lógica que antes) consumiendo esos agregados.
//
// Manejo de error: si la RPC falla, el error se expone en el return del
// hook y las 6 stat cards renderean <EstadoErrorCompacto /> (dash con
// tooltip "No se pudo cargar" + retry) — mismo contrato que antes.
// ---------------------------------------------------------------------------
import { useState, useCallback } from 'react';
import type { PostgrestError } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';

interface ProveedorStats {
    vistas: number;
    vistasTrend: string | null;
    vistasTrendValue: number;
    consultas: number;
    whatsappClicks: number;
    contactosTotal: number;
    conversionRate: string;
    ratingAvg: string;
    evalCount: number;
}

const DEFAULT_STATS: ProveedorStats = {
    vistas: 0,
    vistasTrend: null,
    vistasTrendValue: 0,
    consultas: 0,
    whatsappClicks: 0,
    contactosTotal: 0,
    conversionRate: '0%',
    ratingAvg: '0.0',
    evalCount: 0,
};

interface ProveedorStatsRpcRow {
    vistas_7d: number;
    vistas_prev_7d: number;
    conversaciones_30d: number;
    whatsapp_clicks_30d: number;
    contactos_30d: number;
    rating_promedio: number | string;
    total_evaluaciones: number;
}

export function useProveedorStats(provId: string, _authId: string) {
    void _authId; // param preservado por compatibilidad con callers previos
    const [stats, setStats] = useState<ProveedorStats>(DEFAULT_STATS);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<PostgrestError | null>(null);

    const refetch = useCallback(async () => {
        if (!provId) return;
        setLoading(true);
        setError(null);

        try {
            // Sprint rpc-stats-fix (2026-12-10) — una sola RPC en vez de 7
            // queries. La función RETURNS TABLE con 1 fila; supabase-js
            // devuelve un array con esa fila.
            const { data, error: rpcError } = await supabase.rpc('proveedor_stats', {
                p_proveedor_id: provId,
            });

            if (rpcError) {
                console.error('[useProveedorStats] RPC proveedor_stats error:', rpcError.message);
                setError(rpcError);
                setLoading(false);
                return;
            }

            const row: ProveedorStatsRpcRow | undefined = Array.isArray(data) ? data[0] : data;
            if (!row) {
                setError({ message: 'empty_rpc_response', details: '', hint: '', code: '' } as PostgrestError);
                setLoading(false);
                return;
            }

            const vistas = row.vistas_7d ?? 0;
            const vistasPrev = row.vistas_prev_7d ?? 0;
            let vistasTrendValue = 0;
            let vistasTrend: string | null = null;
            if (vistasPrev > 0) {
                const percent = Math.round(((vistas - vistasPrev) / vistasPrev) * 100);
                vistasTrendValue = percent;
                vistasTrend = percent >= 0 ? `+${percent}% esta semana` : `${percent}% esta semana`;
            } else if (vistas > 0) {
                vistasTrendValue = 100;
                vistasTrend = '+100% esta semana';
            }

            const consultas = row.conversaciones_30d ?? 0;
            const whatsappClicks = row.whatsapp_clicks_30d ?? 0;
            const contactosTotal = row.contactos_30d ?? 0;

            // Conversión: misma lógica que antes (contactos preferidos; si
            // no hay, fallback a consultas + whatsappClicks).
            const totalContactos = contactosTotal > 0 ? contactosTotal : (consultas + whatsappClicks);
            const conversionRate = vistas > 0
                ? ((totalContactos / vistas) * 100).toFixed(1) + '%'
                : '0%';

            // rating_promedio viene de la RPC como numeric (puede llegar como
            // string via supabase-js); normalizar a 1 decimal.
            const ratingRaw = typeof row.rating_promedio === 'string'
                ? parseFloat(row.rating_promedio)
                : (row.rating_promedio ?? 0);
            const ratingAvg = Number.isFinite(ratingRaw) ? ratingRaw.toFixed(1) : '0.0';
            const evalCount = row.total_evaluaciones ?? 0;

            setStats({
                vistas,
                vistasTrend,
                vistasTrendValue,
                consultas,
                whatsappClicks,
                contactosTotal,
                conversionRate,
                ratingAvg,
                evalCount,
            });
        } catch (e) {
            console.error('useProveedorStats unexpected error:', e);
            setError({ message: String(e), details: '', hint: '', code: '' } as PostgrestError);
        } finally {
            setLoading(false);
        }
    }, [provId]);

    return { stats, loading, error, refetch };
}
