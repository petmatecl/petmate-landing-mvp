// e2e/fixtures/servicio-cuidado-reservable.ts
// ---------------------------------------------------------------------------
// Sprint cookie-banner-mob (2026-11-29) — fixture staging-only para los specs
// de cookie-banner que necesitan una ficha de servicio reservable REAL (CTA
// "Reservar" habilitado). El patrón de reusar el catálogo /explorar no
// funciona en staging porque todas las cards son "ejemplo" (CTA deshabilitado)
// o la comuna del tutor no matchea ninguna oferta activa — ver nota al pie
// del spec `interceptacion.spec.ts` describe modal reserva.
//
// Diseño:
//   - Reutiliza `crearServicioCuidadoConF2` para un servicio F2 completo
//     (activo, agendamiento_habilitado, picker funcional).
//   - Idempotente: antes de crear nuevo, barre huérfanos del prefijo F2-3
//     (mismo helper que ya usan los specs f2-3) y reutiliza el primer
//     servicio reservable disponible del proveedor si existe.
//   - Guard STAGING-ONLY redundante con `supabaseAdmin.ts` pero aplica
//     también al cliente proveedor (JWT) — cubre el caso de un llamado
//     accidental desde un spec que use `getSupabaseAsProveedor` directo.
//   - Cleanup delega a `borrarServicioResiliente` (idem fixtures hermanos).
//
// Uso típico:
//   test.beforeAll(async () => {
//       const supabase = await getSupabaseAsProveedor();
//       servicio = await asegurarProveedorConServicioReservable(supabase);
//   });
//   test.afterAll(async () => {
//       if (!servicio) return;
//       const admin = await getSupabaseAdmin();
//       await borrarServicioResiliente(admin, servicio.servicioId);
//   });
// ---------------------------------------------------------------------------
import { SupabaseClient } from '@supabase/supabase-js';
import {
    crearServicioCuidadoConF2,
    cleanupHuerfanosF23,
    E2E_F2_3_TITULO_PREFIX,
} from './servicio-cuidado-listo';
import { getProveedorId } from './supabase';

const STAGING_PROJECT_REF = 'jmtadvdkicyylcwjcmcl';

export type ServicioReservable = {
    servicioId: string;
    titulo: string;
    proveedorId: string;
};

function assertStagingOnly(): void {
    const url = process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
    if (!url.includes(STAGING_PROJECT_REF)) {
        throw new Error(
            `[servicio-cuidado-reservable] URL de Supabase "${url}" no contiene el ref staging ` +
            `'${STAGING_PROJECT_REF}'. Este fixture es EXCLUSIVAMENTE staging — rechazo para ` +
            `prevenir creación de servicios reales en prod.`,
        );
    }
}

/**
 * Garantiza que el proveedor autenticado tenga al menos un servicio reservable
 * (F2, activo, agendamiento_habilitado, non-ejemplo). Idempotente — reutiliza
 * el primer servicio F2 del proveedor si ya existe uno válido; si no, crea uno
 * nuevo con el prefijo `E2E_F2_3_TITULO_PREFIX`.
 *
 * Guard: throw si la URL de Supabase no apunta a staging.
 *
 * Retorna `{ servicioId, titulo, proveedorId }` — el caller puede usar
 * `servicioId` para navegar a `/servicio/${id}` directo.
 */
export async function asegurarProveedorConServicioReservable(
    supabase: SupabaseClient,
): Promise<ServicioReservable> {
    assertStagingOnly();

    const proveedorId = await getProveedorId();

    // Barre huérfanos F2-3 viejos antes de decidir si crear — reduce el
    // ruido en staging + evita acumular residuos de corridas anteriores.
    const cleanup = await cleanupHuerfanosF23(supabase, proveedorId);
    if (cleanup.borrados > 0) {
        console.log(
            `[servicio-cuidado-reservable] Limpié ${cleanup.borrados} huérfano(s) F2-3: ` +
            `${cleanup.titulos.join(', ')}`,
        );
    }

    // Idempotencia: reutilizar si el proveedor ya tiene un servicio F2
    // reservable fresco (creado hace menos de 30 min — fuera del filtro
    // del cleanup). Evita crear uno por cada beforeAll cuando varios
    // specs del mismo describe ya lo exigieron en la misma corrida.
    const cutoffIso = new Date(Date.now() - 30 * 60_000).toISOString();
    const { data: existentes, error: selErr } = await supabase
        .from('servicios_publicados')
        .select('id, titulo, proveedor_id')
        .eq('proveedor_id', proveedorId)
        .like('titulo', `${E2E_F2_3_TITULO_PREFIX}%`)
        .eq('activo', true)
        .eq('agendamiento_habilitado', true)
        .gte('created_at', cutoffIso)
        .limit(1);
    if (selErr) {
        console.warn(
            `[servicio-cuidado-reservable] SELECT idempotencia falló (se procede a crear): ${selErr.message}`,
        );
    } else if (existentes && existentes.length > 0) {
        const s = existentes[0] as { id: string; titulo: string; proveedor_id: string };
        console.log(
            `[servicio-cuidado-reservable] Reutilizo servicio existente id=${s.id} titulo="${s.titulo}"`,
        );
        return {
            servicioId: s.id,
            titulo: s.titulo,
            proveedorId: s.proveedor_id,
        };
    }

    // Crear servicio fresh con configuración F2 permisiva (1-30 noches,
    // cancelación 48h). Hereda todos los defaults del helper padre — foto
    // Unsplash whitelisteada, descripción legible en staging, comuna
    // Providencia, acepta perros pequeños/medianos.
    const creado = await crearServicioCuidadoConF2(supabase, {
        proveedorId,
        minNoches: 1,
        maxNoches: 30,
    });
    console.log(
        `[servicio-cuidado-reservable] Servicio creado id=${creado.id} titulo="${creado.titulo}"`,
    );
    return {
        servicioId: creado.id,
        titulo: creado.titulo,
        proveedorId: creado.proveedorId,
    };
}
