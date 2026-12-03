// lib/emailOptOuts.ts
// ---------------------------------------------------------------------------
// Sprint EMAILS-UNSUBSCRIBE-UNIFIED PR 1 (2026-12-01) — helper para la nueva
// tabla `email_opt_outs` (migrada por PO 2026-12-01 ~15:10 UTC, ver
// docs/bitacora/incidentes-20261201.md § ACTA (b)).
//
// Patrón hasOptedOut()/recordOptOut()/recordOptIn() — consulta previa al
// send() de cualquier email de categoría opt-out-able (mensajes, resenas,
// invitaciones, recordatorios, nudges).
//
// Match contra category específica O 'all' (opt-out global).
//
// Fail-open: si la query falla por error de BD, hasOptedOut retorna false
// (NO bloquea el send por un error de query — mejor enviar que silenciar
// por falso positivo). Error loggeado para diagnóstico.
//
// Soporte "destinatario sin cuenta" (invitaciones externas): deuda
// documentada, activar antes del primer envío a direcciones sin cuenta.
// Requerirá agregar `email_hash text NULLABLE` + `CHECK` constraint.
// Ver docs/planes/emails-unsubscribe-unified-20261127.md.
// ---------------------------------------------------------------------------
import type { SupabaseClient } from '@supabase/supabase-js';

export type OptOutCategory =
    | 'nudges'
    | 'mensajes'
    | 'resenas'
    | 'invitaciones'
    | 'recordatorios'
    | 'all';

const VALID_CATEGORIES: readonly OptOutCategory[] = [
    'nudges',
    'mensajes',
    'resenas',
    'invitaciones',
    'recordatorios',
    'all',
];

export function isValidCategory(c: string): c is OptOutCategory {
    return (VALID_CATEGORIES as readonly string[]).includes(c);
}

/**
 * Chequeo pre-send: ¿el user hizo opt-out de esta categoría?
 * Match contra la categoría específica O 'all' (opt-out global).
 * Fail-open: si la query falla, retorna false (no bloquea el envío).
 */
export async function hasOptedOut(
    authUserId: string,
    category: OptOutCategory,
    supabaseAdmin: SupabaseClient,
): Promise<boolean> {
    if (!authUserId || !category) return false;
    try {
        const { data, error } = await supabaseAdmin
            .from('email_opt_outs')
            .select('id')
            .eq('auth_user_id', authUserId)
            .in('category', [category, 'all'])
            .limit(1);
        if (error) {
            console.error('[hasOptedOut] query error:', error.message);
            return false; // fail-open
        }
        return (data?.length ?? 0) > 0;
    } catch (err) {
        console.error('[hasOptedOut] unexpected error:', err);
        return false;
    }
}

/**
 * Registra un opt-out. Idempotente por UNIQUE (auth_user_id, category).
 * `source` cataloga el origen: 'email_link' | 'settings_ui' | 'admin_manual' | 'migration_legacy'.
 */
export async function recordOptOut(
    authUserId: string,
    category: OptOutCategory,
    source: string,
    supabaseAdmin: SupabaseClient,
): Promise<boolean> {
    if (!authUserId || !category) return false;
    const { error } = await supabaseAdmin
        .from('email_opt_outs')
        .insert({ auth_user_id: authUserId, category, source });
    // 23505 = unique_violation — idempotente, OK.
    if (error && error.code !== '23505') {
        console.error('[recordOptOut] insert error:', error.message, error.code);
        return false;
    }
    return true;
}

/**
 * Elimina un opt-out. Útil para "re-opt-in" desde settings UI.
 */
export async function recordOptIn(
    authUserId: string,
    category: OptOutCategory,
    supabaseAdmin: SupabaseClient,
): Promise<boolean> {
    if (!authUserId || !category) return false;
    const { error } = await supabaseAdmin
        .from('email_opt_outs')
        .delete()
        .eq('auth_user_id', authUserId)
        .eq('category', category);
    if (error) {
        console.error('[recordOptIn] delete error:', error.message);
        return false;
    }
    return true;
}
