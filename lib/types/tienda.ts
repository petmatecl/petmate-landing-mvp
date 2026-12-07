// Sprint TIENDAS opción A (2026-12-01). Types base del modelo tienda —
// declarativo puro, sin dependencia de BD.
//
// Rediseño PO 2026-12-01 PM: `tipo_perfil` separado de `tipo_entidad`.
// - tipo_entidad (text CHECK persona_natural|empresa) → describe la figura
//   legal. Sigue intacto.
// - tipo_perfil (text CHECK servicios|tienda|ambos, DEFAULT 'servicios') →
//   describe el modo de uso del proveedor. Nuevo del sprint Tiendas.
// Esta separación permite "negocio que es tienda y además ofrece servicios"
// via `tipo_perfil='ambos'`.
//
// Fuente del schema: migrations/20261201_tiendas_directorio_opcion_a.sql.

export type TipoPerfil = 'servicios' | 'tienda' | 'ambos';
export type TiendaTipo = 'fisica' | 'virtual' | 'ambas';

export interface TiendaCategoria {
    slug: string;
    nombre: string;
}

export interface TiendaHorario {
    // Claves típicas (schema flexible jsonb):
    //   lun_vie: "09-19"   — rango lunes a viernes
    //   sab:     "10-14"   — sábado (opcional)
    //   dom:     "cerrado" — domingo cerrado (string literal)
    // El form admin + edit proveedor componen las claves según el horario
    // que el dueño declare — Record<string, string> es más fiel que un
    // union cerrado.
    [dia: string]: string;
}

export interface TiendaData {
    id: string;
    nombre_publico: string | null;
    logo?: string | null;
    bio?: string | null;
    comuna?: string | null;
    tipo_perfil: TipoPerfil;
    tienda_tipo: TiendaTipo;
    tienda_direccion?: string | null;
    tienda_horario?: TiendaHorario | null;
    tienda_sitio_web?: string | null;
    tienda_zona_despacho?: string[] | null;
    tienda_lat?: number | null;
    tienda_lng?: number | null;
    categorias_tienda?: TiendaCategoria[];
    // Sprint hf-tiendas-ver (2026-12-07) — reemplazo de
    // `verificacion_estado` (eje semi-interno del proceso de moderación,
    // no expuesto en la vista `proveedores_publicos`) por un booleano
    // derivado que indica si el badge "Identidad verificada" debe
    // renderizarse. Se calcula en el mapper desde `rut_verificado`.
    verificado?: boolean;
}

/**
 * Type-guard — un proveedor es "tienda" (al menos en parte) si su
 * `tipo_perfil` ∈ {'tienda','ambos'}. Los proveedores 'servicios' (default)
 * NO son tiendas y no deben renderizarse con TiendaCard/FichaView.
 */
export function esTienda(tipoPerfil: string | null | undefined): boolean {
    return tipoPerfil === 'tienda' || tipoPerfil === 'ambos';
}

/**
 * Type-guard — ofrece servicios (todos los que NO son 'tienda' puro). Útil
 * para filtrar en /explorar entre servicios y tiendas puras.
 */
export function ofreceServicios(tipoPerfil: string | null | undefined): boolean {
    return tipoPerfil === 'servicios' || tipoPerfil === 'ambos';
}
