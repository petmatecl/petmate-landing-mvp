// lib/unidadesPrecio.ts
// ---------------------------------------------------------------------------
// Fuente única de las unidades de precio aceptadas por
// `servicios_publicados.unidad_precio` (CHECK constraint en BD).
//
// Sprint prim-serv-b fix bloqueante PO (2026-12-04): el wizard corto y el
// ServiceFormModal legacy tenían cada uno su propia lista hardcoded. Al
// divergir, el wizard permitía `'por servicio'` que la BD rechazaba
// (23514 check_violation). Esta constante única + el spec e2e
// `unidades-coinciden-bd.spec.ts` previenen la regresión.
//
// MANTENIMIENTO: si la BD CHECK se extiende (ej. agregar `'por servicio'`
// tras SQL del PO en prod), actualizar `UNIDADES_PRECIO` + el spec de
// bijection romperá loud hasta que esté sincronizado. Orden al agregar:
//   1. El PO aplica el SQL en prod.
//   2. Un PR siguiente actualiza esta constante + los call sites del
//      wizard y del ServiceFormModal.
//   3. El spec `unidades-coinciden-bd.spec.ts` verifica bijection.
// ---------------------------------------------------------------------------

/**
 * Valores aceptados por el CHECK `servicios_publicados_unidad_precio_check`.
 * Confirmado contra prod + staging 2026-12-04 PM (11 valores, incluye
 * `'por servicio'` aplicado por el PO en prod ~17:20 UTC via migration
 * `20261204_servicios_publicados_unidad_precio_add_por_servicio.sql`).
 */
export const UNIDADES_PRECIO = [
    'por hora',
    'por sesión',
    'por consulta',
    'por paseo',
    'por día',
    'por noche',
    'por mes',
    'por visita',
    'por viaje',
    'por obra',
    'por servicio',
] as const;

export type UnidadPrecio = typeof UNIDADES_PRECIO[number];

/**
 * Unidad default sugerida por categoría. Cada valor pertenece a `UNIDADES_PRECIO`
 * (si alguna cambia, TypeScript rompe el build hasta que se alinee).
 */
export function unidadDefaultPorCategoria(slug: string): UnidadPrecio {
    switch (slug) {
        case 'cuidado':
            return 'por noche';
        case 'paseos':
            return 'por paseo';
        case 'peluqueria':
        case 'retratos':
        case 'fotografia':
            return 'por sesión';
        case 'guarderia':
            return 'por día';
        case 'veterinario':
        case 'etologia':
            return 'por consulta';
        case 'adiestramiento':
            return 'por sesión';
        case 'traslado':
            return 'por viaje';
        case 'servicios-funerarios':
            // SQL aplicado en prod 2026-12-04 ~17:20 UTC → 'por servicio' aceptado.
            return 'por servicio';
        default:
            return 'por servicio';
    }
}
