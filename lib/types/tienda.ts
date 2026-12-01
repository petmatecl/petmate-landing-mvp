// Sprint TIENDAS opción A (2026-12-01). Types base del modelo tienda —
// declarativo puro, sin dependencia de BD. Usable por mocks + componentes
// (TiendaCard, TiendaFichaView, ...) antes del apply SQL prod.
//
// Fuente del schema: migrations/20261201_tiendas_directorio_opcion_a.sql.
// Plan completo: docs/planes/tiendas-directorio-opcion-a-20261201-plan.md.

export type TiendaTipo = 'fisica' | 'virtual' | 'ambas';

export interface TiendaCategoria {
    slug: string;
    nombre: string;
}

export interface TiendaHorario {
    // Claves típicas (schema flexible jsonb):
    //   lun_vie: "09-19"   — rango de horario lunes a viernes
    //   sab:     "10-14"   — horario sábado (opcional)
    //   dom:     "cerrado" — domingo cerrado (string literal)
    // El form admin + edit proveedor componen las claves según el horario
    // que el dueño declare — por eso Record<string, string> es más fiel
    // que un union cerrado.
    [dia: string]: string;
}

export interface TiendaData {
    id: string;
    nombre_publico: string | null;
    logo?: string | null;
    bio?: string | null;
    comuna?: string | null;
    tienda_tipo: TiendaTipo;
    tienda_direccion?: string | null;
    tienda_horario?: TiendaHorario | null;
    tienda_sitio_web?: string | null;
    tienda_zona_despacho?: string[] | null;
    tienda_lat?: number | null;
    tienda_lng?: number | null;
    categorias_tienda?: TiendaCategoria[];
    verificacion_estado?: 'sin_enviar' | 'pendiente' | 'aprobado' | 'rechazado';
}

/**
 * Helper type-guard — una fila de `proveedores` es una tienda si
 * `tipo_entidad='tienda'`. Los flows legacy de proveedor-de-servicio
 * tienen `tipo_entidad` ∈ {'natural','empresa','estudiante',NULL}.
 */
export function esTienda(tipoEntidad: string | null | undefined): boolean {
    return tipoEntidad === 'tienda';
}
