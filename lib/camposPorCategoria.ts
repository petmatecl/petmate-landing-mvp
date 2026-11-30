// lib/camposPorCategoria.ts
// ----------------------------------------------------------------------------
// FUENTE UNICA de los campos categoria-especificos a nivel servicio. Sprint 4
// Fase 1: unifica la antigua definicion inline de ServiceFormModal con la de
// este archivo. Antes existian dos definiciones paralelas con keys distintas
// (`campo.tipo` aqui vs `campo.type` alla, `opciones` vs `options`, set de
// campos disjunto). Se conserva el shape de este archivo (`tipo`,
// `opciones: {value,label}[]`, soporte `condicionalDe`) y se mergea el
// contenido de ambas.
//
// Consumers:
//   - components/Proveedor/ServiceFormModal.tsx     (edicion completa de un servicio)
//   - pages/register.tsx                            (Step 3 del wizard)
//   - components/Servicio/ServiceDetailView.tsx     (ficha publica del servicio)
//   - pages/proveedor/[id].tsx                      (ficha publica del proveedor)
//
// Reconciliacion de keys (las que diferian entre las dos definiciones legacy):
//
//   Categoria       lib legacy → SFM legacy → CANONICA (Fase 1)
//   hospedaje       tipo_vivienda         tipo_espacio        → tipo_espacio  (3 vals: casa/departamento/campo)
//                   capacidad_maxima      capacidad           → capacidad
//                   otras_mascotas_hogar  mascotas_propias    → mascotas_propias
//                   tiene_ninos           ninos_en_hogar      → ninos_en_hogar
//   domicilio       servicios_incluidos   que_incluye         → que_incluye (textarea)
//                   incluye_medicamentos  administra_medicamentos → administra_medicamentos
//                   incluye_foto_reporte  envia_foto_reporte  → envia_foto_reporte
//   paseos          max_perros_simultaneos max_perros         → max_perros
//                   acepta_razas_grandes  razas_fuerza        → razas_fuerza
//                   usa_gps               lleva_gps           → usa_gps
//                   envia_reporte_fotos   envia_fotos         → envia_fotos
//   guarderia       capacidad_maxima      capacidad           → capacidad
//                   tiene_camara          camara_vigilancia   → camara_vigilancia
//                   envia_fotos           fotos_durante       → fotos_durante
//   peluqueria      atiende_en            modalidad           → modalidad (vals lowercase canonicos)
//                   tiene_mesa_hidraulica mesa_hidraulica     → mesa_hidraulica
//                   razas_especiales(text) razas_especiales(bool) → razas_especiales TEXT (mas informativo;
//                                                                    candidato a multiselect en Fase 2)
//   veterinario     hace_urgencias        atiende_urgencias   → atiende_urgencias
//                   especialidad(singular) especialidades(plural) → especialidades
//   traslado        tipo_vehiculo(select 3) tipo_vehiculo(text) → tipo_vehiculo select 4 (+ "otro")
//                   acepta_mascotas_grandes mascotas_grandes  → acepta_mascotas_grandes
//   adiestramiento  modalidad(individual/grupal) modalidad(domicilio/online) → DOS EJES:
//                     formato (individual/grupal/ambas) + modalidad (domicilio/online/academia)
//                   certificacion         certificaciones     → certificaciones
//                   metodo (3 vals)       metodo (4 vals)     → metodo union (5 vals)
//                   va_domicilio          —                   → ELIMINADO (modalidad=domicilio lo cubre)
//   fotografia      edicion_profesional   incluye_edicion     → edicion_profesional
//
// Valores de `select`: siempre lowercase canonico en BD, label de display en
// `opciones[].label`. No mezclar UI labels en BD.
//
// NO se elimina ningun campo de los sets legacy — todo se mergea para que el
// dato existente en `servicios_publicados.detalles` siga renderizando con su
// nuevo label canonico (la migracion de keys legacy → canonicas para data
// existente es un paso separado, decision pendiente).
//
// BACKLOG Sprint 4 Fase 2+ (pendiente, no implementar aqui):
// Cuando un proveedor con `proveedores.datos_especificos` legacy (poblado
// pre-deprecacion del Sprint 4 Fase 1 Commit 3) crea su PRIMER servicio
// desde ServiceFormModal, ofrecer prefill del `detalles` del servicio
// nuevo a partir de ese blob. El blob legacy permanece en BD intacto
// (no se hizo migracion ni drop), asi que esta disponible para read en
// el momento del prefill. Mapeo de keys: usar el mismo set canonico que
// vive arriba (CAMPOS_POR_CATEGORIA[categoria]). Si la categoria del
// servicio nuevo difiere de la inferida del registro, solo se prefillen
// las keys que coinciden con el set de la nueva categoria; el resto se
// descarta. UX: mostrar un banner del estilo "Recuperamos campos que
// llenaste en tu registro" con boton "Usar"/"Empezar en blanco".
// ----------------------------------------------------------------------------

export type TipoCampoDinamico = 'text' | 'number' | 'boolean' | 'select' | 'multiselect' | 'textarea' | 'info';

export interface CampoDinamico {
    key: string;
    label: string;
    tipo: TipoCampoDinamico;
    placeholder?: string;
    requerido?: boolean;
    opciones?: { value: string; label: string }[];
    /** Sufijo de display para tipo `number` (ej. "mascotas", "km", "minutos"). Hoy las unidades viven dentro del `label` entre parentesis; este campo queda como hook para moverlas a data en Fase 2. */
    unit?: string;
    /**
     * Si esta seteado, el campo solo se renderiza cuando `datos[condicionalDe]`
     * matchea `condicionalValor`. El match acepta:
     *   - escalar (string | boolean | number): igualdad estricta.
     *   - array de strings: el valor actual tiene que estar incluido.
     * El soporte array sirve a campos que aplican a >1 valor de modalidad
     * (ej. `capacidad` aplica a `casa_cuidador` Y `recinto`) sin duplicar
     * la entrada en este record.
     */
    condicionalDe?: string;
    condicionalValor?: string | boolean | number | string[];
}

// Sprint 4 Fase 2 / Commit B — inclusiones (multiselect) + notas (textarea)
// como reemplazo de booleans atomicos + textareas libres por categoria.
//
// Booleans absorbidos en `inclusiones` (eliminados del set):
//   hospedaje    : incluye_alimentacion, incluye_paseos, fotos_durante_estadia
//   guarderia    : fotos_durante                          (y `actividades` text → notas)
//   paseos       : usa_gps, envia_fotos
//   domicilio    : administra_medicamentos, envia_foto_reporte (y `que_incluye` textarea → notas)
//   peluqueria   : (sin booleans absorbidos; `que_incluye` textarea → notas)
//   veterinario  : atiende_urgencias                      (y `servicios_ofrecidos` textarea y `examenes_disponibles` text → notas / absorbido)
//   traslado     : tiene_jaula, acepta_mascotas_grandes   (y `equipamiento` text → notas)
//   adiestramiento: (sin booleans absorbidos)              (y `problemas_que_resuelve` textarea → notas)
//   fotografia   : edicion_profesional, entrega_digitales, acepta_multiples_mascotas
//
// La columna `servicios_publicados.detalles` jsonb queda intacta a nivel BD —
// las keys legacy de los servicios existentes se preservan; el render
// simplemente deja de mostrarlas (cae al `?? key` fallback si quedan en BD).
// Decision de migracion: opcion (a) deprecar; el unico mapping SQL aprobado es
// que_incluye → notas (entregado aparte para correr una vez).
export const CAMPOS_POR_CATEGORIA: Record<string, CampoDinamico[]> = {
    // Sprint Categorias: merge `hospedaje` + `domicilio` → `cuidado`.
    // Es el mismo tipo de proveedor (sitter) haciendo lo mismo en distinto
    // lugar — modalidad lo diferencia. La fila de BD `hospedaje` (id
    // ce7090fb-...) se rebautiza a slug `cuidado` in-place; los servicios
    // de `domicilio` se re-apuntan via SQL standalone.
    //
    // Campos estructurales (tipo_espacio, capacidad, visitas_por_dia, etc.)
    // son condicionados por modalidad para que cada proveedor vea un form
    // focalizado. Inclusiones es la union dedupe de las dos listas
    // legacy — sin condicionar por modalidad (decision MVP: el proveedor
    // marca lo que aplica).
    cuidado: [
        // Sprint voice-neutral: modalidad pasa a multiselect. Un proveedor
        // puede ofrecer >1 modalidad; el tutor en /explorar puede filtrar
        // por una o varias y matchear por interseccion. Labels neutros
        // (descriptores de ubicacion, no primera/segunda persona).
        { key: 'modalidad', label: 'Modalidad', tipo: 'multiselect', requerido: true, opciones: [
            { value: 'casa_tutor',    label: 'En la casa del tutor' },
            { value: 'casa_cuidador', label: 'En la casa del cuidador' },
            { value: 'recinto',       label: 'En recinto o local especializado' },
        ] },

        // ── modalidad: casa_cuidador (tu propio espacio) ─────────────
        { key: 'tipo_espacio', label: 'Tipo de espacio de cuidado', tipo: 'select', opciones: [
            { value: 'casa', label: 'Casa' },
            { value: 'departamento', label: 'Departamento' },
            { value: 'campo', label: 'Campo / parcela' },
        ], requerido: true, condicionalDe: 'modalidad', condicionalValor: 'casa_cuidador' },
        { key: 'metros_espacio', label: 'Metros cuadrados disponibles para la mascota', tipo: 'number', placeholder: 'Ej: 30', condicionalDe: 'modalidad', condicionalValor: 'casa_cuidador' },
        { key: 'tiene_patio', label: 'Patio o jardín con acceso directo', tipo: 'boolean', condicionalDe: 'modalidad', condicionalValor: 'casa_cuidador' },
        { key: 'piso_departamento', label: 'Piso del departamento', tipo: 'number', placeholder: 'Ej: 5', condicionalDe: 'tipo_espacio', condicionalValor: 'departamento' },
        { key: 'tiene_mallas_seguridad', label: 'Mallas de seguridad en ventanas y balcones', tipo: 'boolean', condicionalDe: 'tipo_espacio', condicionalValor: 'departamento' },
        { key: 'mascotas_propias', label: 'Mascotas propias en el hogar', tipo: 'boolean', condicionalDe: 'modalidad', condicionalValor: 'casa_cuidador' },
        { key: 'tipo_mascotas_propias', label: 'Mascotas en el hogar', tipo: 'text', placeholder: 'Ej: 1 gato castrado tranquilo', condicionalDe: 'mascotas_propias', condicionalValor: true },
        { key: 'ninos_en_hogar', label: 'Hay niños menores de 12 años en el hogar', tipo: 'boolean', condicionalDe: 'modalidad', condicionalValor: 'casa_cuidador' },
        { key: 'acepta_separacion', label: 'Posibilidad de mantener mascotas separadas', tipo: 'boolean', condicionalDe: 'modalidad', condicionalValor: 'casa_cuidador' },

        // ── modalidad: casa_tutor (vas a la casa del cliente) ────────
        { key: 'info_domicilio', label: 'Vas a la casa del tutor. No necesitas espacio propio para mascotas.', tipo: 'info', condicionalDe: 'modalidad', condicionalValor: 'casa_tutor' },
        { key: 'visitas_por_dia', label: 'Visitas por día disponibles', tipo: 'number', placeholder: 'Ej: 2', requerido: true, condicionalDe: 'modalidad', condicionalValor: 'casa_tutor' },
        { key: 'duracion_visita', label: 'Duración de cada visita (minutos)', tipo: 'number', placeholder: 'Ej: 45', requerido: true, condicionalDe: 'modalidad', condicionalValor: 'casa_tutor' },
        { key: 'radio_cobertura_km', label: 'Radio máximo de cobertura desde la comuna base (km)', tipo: 'number', placeholder: 'Ej: 5', condicionalDe: 'modalidad', condicionalValor: 'casa_tutor' },

        // ── modalidad: casa_cuidador o recinto ───────────────────────
        // Capacidad y camara aplican a las dos modalidades en que el
        // cuidado se hace en un ESPACIO PROPIO del proveedor. En
        // `casa_tutor` no tienen sentido (es el espacio del tutor).
        // Aprovechamos el `condicionalValor` array para no duplicar.
        { key: 'capacidad', label: 'Capacidad máxima (mascotas simultáneas)', tipo: 'number', placeholder: 'Ej: 2', condicionalDe: 'modalidad', condicionalValor: ['casa_cuidador', 'recinto'] },
        { key: 'camara_vigilancia', label: 'Cámara de vigilancia accesible para el tutor', tipo: 'boolean', condicionalDe: 'modalidad', condicionalValor: ['casa_cuidador', 'recinto'] },

        // ── inclusiones unificadas (14 opciones, union dedupe) ───────
        // Set MVP: se ofrecen todas; el proveedor marca las que aplican
        // a su modalidad. Condicionar por modalidad queda como
        // refinamiento futuro (riego_plantas solo casa_tutor, etc.).
        { key: 'inclusiones', label: 'Qué incluye el servicio', tipo: 'multiselect', opciones: [
            { value: 'alimentacion',                 label: 'Alimentación' },
            { value: 'agua_fresca',                  label: 'Cambio de agua fresca' },
            { value: 'paseo_corto',                  label: 'Paseo corto' },
            { value: 'paseos_diarios',               label: 'Paseos diarios' },
            { value: 'limpieza_arenero',             label: 'Limpieza de arenero' },
            { value: 'juego',                        label: 'Juego / estimulación' },
            { value: 'fotos_diarias',                label: 'Fotos diarias al dueño' },
            { value: 'foto_reporte',                 label: 'Foto y reporte por visita' },
            { value: 'medicamentos',                 label: 'Administración de medicamentos' },
            { value: 'videollamada',                 label: 'Videollamada con el tutor' },
            { value: 'socializacion_otras_mascotas', label: 'Socialización con otras mascotas' },
            { value: 'riego_plantas',                label: 'Riego de plantas' },
            { value: 'recoger_correspondencia',      label: 'Recoger correspondencia' },
            { value: 'espacio_separado',             label: 'Espacio separado para la mascota' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Particularidades del espacio, rutina diaria, condiciones especiales...' },
    ],
    paseos: [
        { key: 'max_perros', label: 'Máximo de perros simultáneos', tipo: 'number', placeholder: 'Ej: 3', requerido: true },
        { key: 'duracion_minutos', label: 'Duración estándar del paseo (minutos)', tipo: 'number', placeholder: 'Ej: 45' },
        { key: 'radio_cobertura_km', label: 'Radio de cobertura desde la comuna base (km)', tipo: 'number', placeholder: 'Ej: 3' },
        { key: 'zona_paseo', label: 'Zona o parque habitual de paseo', tipo: 'text', placeholder: "Ej: Parque O'Higgins, Parque Forestal" },
        { key: 'comunas_adicionales', label: 'Otras comunas de paseo (opcional)', tipo: 'text', placeholder: 'Ej: Ñuñoa, Macul' },
        { key: 'razas_fuerza', label: 'Razas grandes o de fuerza aceptadas (rottweiler, pitbull, etc.)', tipo: 'boolean' },
        { key: 'inclusiones', label: '¿Qué incluye el paseo?', tipo: 'multiselect', opciones: [
            { value: 'alimentacion', label: 'Snack / premio durante el paseo' },
            { value: 'agua_fresca', label: 'Agua fresca' },
            { value: 'juego', label: 'Juego / socialización' },
            { value: 'foto_reporte', label: 'Foto y reporte tras el paseo' },
            { value: 'gps_tracking', label: 'GPS / app de seguimiento' },
            { value: 'recogida_domicilio', label: 'Recogida en domicilio' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Detalles de la ruta, horarios preferidos, equipo que uso...' },
    ],
    veterinario: [
        { key: 'universidad', label: 'Universidad de titulación', tipo: 'text', placeholder: 'Ej: Universidad de Chile', requerido: true },
        { key: 'anio_titulacion', label: 'Año de titulación', tipo: 'number', placeholder: 'Ej: 2018' },
        { key: 'numero_registro', label: 'N.° de registro profesional', tipo: 'text', placeholder: 'Ej: 12345' },
        { key: 'especialidades', label: 'Especialidades', tipo: 'text', placeholder: 'Ej: Dermatología, Cirugía...' },
        { key: 'radio_cobertura_km', label: 'Radio máximo de cobertura a domicilio (km)', tipo: 'number', placeholder: 'Ej: 10' },
        // Sprint E DUP-CAMPOS-CATEGORIA (2026-09-15) — removido el campo
        // text libre `comunas_cobertura`. La cobertura estructurada vive en
        // la columna `servicios_publicados.comunas_cobertura` (text[])
        // editable como chips en ServiceFormModal L2472. El texto libre en
        // `detalles.comunas_cobertura` era duplicado + ruido. Migración
        // aplicada 2026-09-15: valores existentes reubicados a
        // `detalles.notas` con prefijo "Cobertura declarada: ...".
        { key: 'emite_boleta', label: 'Emisión de boleta o factura', tipo: 'boolean' },
        { key: 'inclusiones', label: 'Servicios ofrecidos', tipo: 'multiselect', opciones: [
            { value: 'consulta_general', label: 'Consulta general' },
            { value: 'vacunas', label: 'Vacunas' },
            { value: 'desparasitacion', label: 'Desparasitación' },
            { value: 'examenes_basicos', label: 'Exámenes básicos (hemograma, ecografía, etc.)' },
            { value: 'atencion_urgencias', label: 'Atención de urgencias' },
            { value: 'cirugia_menor', label: 'Cirugía menor' },
            { value: 'certificados_salud', label: 'Certificados de salud' },
            { value: 'microchip', label: 'Implantación de microchip' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Equipos disponibles, marcas de medicamentos, condiciones especiales de atención...' },
    ],
    traslado: [
        { key: 'tipo_vehiculo', label: 'Tipo de vehículo', tipo: 'select', opciones: [
            { value: 'auto', label: 'Auto' },
            { value: 'van', label: 'Van' },
            { value: 'furgon', label: 'Furgón' },
            { value: 'otro', label: 'Otro' },
        ], requerido: true },
        { key: 'capacidad_mascotas', label: 'Capacidad máxima de mascotas por viaje', tipo: 'number', placeholder: 'Ej: 2' },
        { key: 'radio_cobertura_km', label: 'Radio máximo de cobertura (km)', tipo: 'number', placeholder: 'Ej: 20' },
        // Sprint E DUP-CAMPOS-CATEGORIA (2026-09-15) — removido el campo
        // text libre `comunas_cobertura`. Mismo motivo que veterinario: la
        // cobertura estructurada vive en la columna
        // `servicios_publicados.comunas_cobertura` (text[]) editable como
        // chips. Migración aplicada 2026-09-15.
        { key: 'tiene_empresa', label: 'Empresa formal o emisión de boleta', tipo: 'boolean' },
        { key: 'inclusiones', label: 'Qué incluye el servicio', tipo: 'multiselect', opciones: [
            { value: 'jaula_propia', label: 'Jaula / transportín propio' },
            { value: 'mascotas_grandes', label: 'Mascotas grandes aceptadas (más de 30 kg)' },
            { value: 'climatizacion', label: 'Climatización (aire / calefacción)' },
            { value: 'multiples_pasajeros', label: 'Múltiples mascotas por viaje' },
            { value: 'seguro_traslado', label: 'Seguro de traslado' },
            { value: 'transporte_nacional', label: 'Transporte interregional / nacional' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Equipamiento de seguridad, restricciones de horario, condiciones especiales...' },
    ],
    peluqueria: [
        { key: 'anios_experiencia', label: 'Años de experiencia', tipo: 'number', placeholder: 'Ej: 5', requerido: true },
        // Sprint voice-neutral: modalidad pasa a multiselect, sin valor
        // 'ambos' (redundante por construccion). Slug renombrado:
        // 'local_propio' -> 'local' (acompana al label).
        { key: 'modalidad', label: 'Modalidad', tipo: 'multiselect', opciones: [
            { value: 'local',     label: 'En local' },
            { value: 'domicilio', label: 'A domicilio' },
        ], requerido: true },
        { key: 'duracion_estimada', label: 'Duración estimada por sesión', tipo: 'text', placeholder: 'Ej: 1-2 horas según tamaño' },
        { key: 'mesa_hidraulica', label: 'Mesa hidráulica profesional', tipo: 'boolean' },
        { key: 'certificaciones', label: 'Cursos o certificaciones', tipo: 'text', placeholder: 'Ej: Curso Groomex 2022, Especialidad Nordic' },
        // razas_especiales: texto libre por decision de Sprint 4 Fase 1. Aun
        // candidato a migrar a multiselect en una Fase 2b si se quiere
        // filtrabilidad — por ahora se queda como texto.
        { key: 'razas_especiales', label: 'Razas especiales atendidas (opcional)', tipo: 'text', placeholder: 'Ej: Poodle, Cocker, Schnauzer' },
        { key: 'radio_cobertura_km', label: 'Radio de cobertura a domicilio (km)', tipo: 'number', placeholder: 'Ej: 5', condicionalDe: 'modalidad', condicionalValor: 'domicilio' },
        { key: 'inclusiones', label: '¿Qué incluye el servicio?', tipo: 'multiselect', opciones: [
            { value: 'bano', label: 'Baño' },
            { value: 'corte_pelo', label: 'Corte de pelo' },
            { value: 'corte_unas', label: 'Corte de uñas' },
            { value: 'limpieza_oidos', label: 'Limpieza de oídos' },
            { value: 'cepillado_dental', label: 'Cepillado dental' },
            { value: 'perfume', label: 'Perfume / finalización' },
            { value: 'desenredado', label: 'Desenredado / cepillado profundo' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Productos que uso, condiciones para razas difíciles, recomendaciones...' },
    ],
    adiestramiento: [
        { key: 'metodo', label: 'Método de adiestramiento', tipo: 'select', opciones: [
            { value: 'positivo', label: 'Refuerzo positivo' },
            { value: 'mixto', label: 'Mixto' },
            { value: 'clicker', label: 'Clicker training' },
            { value: 'tradicional', label: 'Tradicional' },
            { value: 'otro', label: 'Otro' },
        ], requerido: true },
        { key: 'anios_experiencia', label: 'Años de experiencia', tipo: 'number', placeholder: 'Ej: 3' },
        // formato y modalidad son ejes ortogonales — formato describe tamaño
        // del grupo, modalidad describe lugar. Sprint 4 dejo ambos como
        // select separados (decision explicita del usuario, no se absorben
        // en inclusiones).
        // Sprint voice-neutral: formato pasa a multiselect, sin 'ambas'.
        // Un proveedor puede ofrecer individual + grupal — marca las dos.
        { key: 'formato', label: 'Formato', tipo: 'multiselect', opciones: [
            { value: 'individual', label: 'Individual' },
            { value: 'grupal',     label: 'Grupal' },
        ], requerido: true },
        // Sprint voice-neutral: modalidad pasa a multiselect. Label de
        // 'academia' sin "propio" (lectura neutral).
        { key: 'modalidad', label: 'Modalidad', tipo: 'multiselect', opciones: [
            { value: 'domicilio', label: 'A domicilio' },
            { value: 'online',    label: 'Online' },
            { value: 'academia',  label: 'En academia o local' },
        ], requerido: true },
        { key: 'duracion_sesion', label: 'Duración de la sesión (minutos)', tipo: 'number', placeholder: 'Ej: 60' },
        { key: 'certificaciones', label: 'Certificación profesional', tipo: 'text', placeholder: 'Ej: CPDT-KA, IAA' },
        { key: 'radio_cobertura_km', label: 'Radio de cobertura a domicilio (km)', tipo: 'number', condicionalDe: 'modalidad', condicionalValor: 'domicilio' },
        { key: 'inclusiones', label: 'Qué incluye el servicio', tipo: 'multiselect', opciones: [
            { value: 'evaluacion_inicial', label: 'Evaluación inicial' },
            { value: 'sesion_individual', label: 'Sesión individual' },
            { value: 'sesion_grupal', label: 'Sesión grupal' },
            { value: 'plan_personalizado', label: 'Plan personalizado' },
            { value: 'seguimiento_post_sesion', label: 'Seguimiento post-sesión' },
            { value: 'material_didactico', label: 'Material didáctico para el tutor' },
            { value: 'clases_socializacion', label: 'Clases de socialización' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Problemas conductuales que trabajas, edad recomendada, enfoque pedagógico...' },
    ],
    // PR2 sprint PRODUCTO-1 (2026-07-31): Etología y Conducta. Servicio
    // distinto de Adiestramiento — foco en DIAGNÓSTICO y modificación de
    // problemas conductuales (agresividad, ansiedad, miedos, conductas
    // compulsivas), no en enseñar obediencia y hábitos. Los cross-links en
    // /explorar redirigen entre ambas categorías según el síntoma que el
    // tutor busca (chip discreto, no banner).
    //
    // Campos propuestos (fundamento):
    //  - `especialidades_conductuales` multiselect requerido: el motivo real
    //    de la consulta según la clasificación clínica de etología. Filtro
    //    principal para el tutor: "busco alguien que atienda X".
    //  - `modalidad` multiselect requerido (mismo shape que adiestramiento):
    //    dónde se presta el servicio. `domicilio` es crítico para ansiedad
    //    de separación (hay que evaluar el ambiente real).
    //  - `enfoque_metodologico` select: corriente teórica del profesional.
    //    Señal de rigor formativo — distingue de "adiestrador auto-titulado".
    //  - `trabaja_con_veterinario` boolean: coordina con derivación
    //    veterinaria. Los problemas conductuales pueden tener causa médica;
    //    saber descartar/derivar es señal de profesionalismo (indispensable
    //    en etología clínica).
    //  - `duracion_sesion` number (min): típicamente 60-90 min para
    //    evaluación inicial (más largo que adiestramiento).
    //  - `especies_atendidas` multiselect: muchos etólogos son especialistas
    //    en perros o gatos — no es universal.
    //  - `formacion`, `anios_experiencia`, `radio_cobertura_km`,
    //    `inclusiones`, `notas`: análogos a otras categorías profesionales.
    etologia: [
        { key: 'especialidades_conductuales', label: '¿Qué problemas conductuales atiendes?', tipo: 'multiselect', opciones: [
            { value: 'agresividad',             label: 'Agresividad' },
            { value: 'ansiedad_separacion',     label: 'Ansiedad por separación' },
            { value: 'miedos_fobias',           label: 'Miedos y fobias (ruidos, personas, otros animales)' },
            { value: 'estres_hiperactividad',   label: 'Estrés / hiperactividad' },
            { value: 'conductas_compulsivas',   label: 'Conductas compulsivas (lameteo, pica, giros)' },
            { value: 'problemas_convivencia',   label: 'Problemas de convivencia con otras mascotas o personas' },
            { value: 'conductas_indeseadas',    label: 'Conductas indeseadas (marcaje, destructividad)' },
            { value: 'adopcion_reciente',       label: 'Evaluación de adopción reciente' },
            { value: 'senior_conductual',       label: 'Cambios en mascotas adultas mayores' },
        ], requerido: true },
        { key: 'modalidad', label: 'Modalidad', tipo: 'multiselect', opciones: [
            { value: 'domicilio', label: 'A domicilio' },
            { value: 'online',    label: 'Online / videoconsulta' },
            { value: 'centro',    label: 'En centro o consulta del profesional' },
        ], requerido: true },
        { key: 'enfoque_metodologico', label: 'Enfoque metodológico', tipo: 'select', opciones: [
            { value: 'cognitivo_conductual', label: 'Cognitivo-conductual' },
            { value: 'positivista_moderno',  label: 'Positivista moderno' },
            { value: 'sistemico_familiar',   label: 'Sistémico familiar' },
            { value: 'integrador',           label: 'Integrador' },
            { value: 'otro',                 label: 'Otro' },
        ] },
        { key: 'anios_experiencia', label: 'Años de experiencia', tipo: 'number', placeholder: 'Ej: 5' },
        { key: 'formacion', label: 'Formación profesional', tipo: 'text', placeholder: 'Ej: Postgrado en etología clínica UDLA, certificación IAABC' },
        { key: 'duracion_sesion', label: 'Duración de la sesión de evaluación (minutos)', tipo: 'number', placeholder: 'Ej: 90' },
        { key: 'trabaja_con_veterinario', label: 'Coordino con derivación veterinaria cuando corresponde', tipo: 'boolean' },
        // Sprint panel-prov-fixes (2026-08-27) — REMOVIDO `especies_atendidas`.
        // Bug detectado en smoke email-landing 2026-08-25 y decisión PO
        // 2026-08-27: el campo base "Mascotas aceptadas" del ServiceFormModal
        // (columnas escalares `acepta_perros`/`gatos`/`otras`, únicas que
        // lee el RPC `buscar_servicios`) ya cubre la respuesta binaria. Este
        // preset creaba un segundo campo idéntico que guardaba en
        // `detalles.especies_atendidas` (JSONB), sin lector funcional, con
        // riesgo de datos contradictorios si el user marcaba distinto en
        // los 2 campos. Un etólogo que atienda especies exóticas puede
        // decirlo en la descripción del servicio. Icon map con la entry
        // `especies_atendidas: Stethoscope` fue ELIMINADO en sprint
        // c-higiene ICO-HUER (2026-09-15) — ver comentario en el icon
        // map cerca del final del archivo. Data huérfana en staging (1
        // servicio con `detalles.especies_atendidas = "[]"`) se deja
        // también — sin lector.
        { key: 'radio_cobertura_km', label: 'Radio de cobertura a domicilio (km)', tipo: 'number', condicionalDe: 'modalidad', condicionalValor: 'domicilio' },
        { key: 'inclusiones', label: '¿Qué incluye el servicio?', tipo: 'multiselect', opciones: [
            { value: 'evaluacion_inicial',      label: 'Evaluación inicial' },
            { value: 'plan_tratamiento',        label: 'Plan de tratamiento personalizado' },
            { value: 'sesiones_seguimiento',    label: 'Sesiones de seguimiento' },
            { value: 'manual_pautas_escrito',   label: 'Manual de pautas escrito' },
            { value: 'videollamadas_intermedias', label: 'Videollamadas intermedias entre sesiones' },
            { value: 'reporte_veterinario',     label: 'Reporte para el veterinario tratante' },
            { value: 'evaluacion_ambiental',    label: 'Evaluación del ambiente del hogar' },
            { value: 'sesiones_para_familia',   label: 'Sesiones con toda la familia' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Casos que trabajas con más éxito, coordinación con veterinarios de referencia, tarifas especiales de seguimiento...' },
    ],
    guarderia: [
        { key: 'capacidad', label: 'Capacidad máxima de mascotas simultáneas', tipo: 'number', placeholder: 'Ej: 5', requerido: true },
        { key: 'horario', label: 'Horario de atención', tipo: 'text', placeholder: 'Ej: Lunes a viernes 8:00-18:00', requerido: true },
        { key: 'tiene_patio', label: 'Patio o área al aire libre', tipo: 'boolean' },
        { key: 'camara_vigilancia', label: 'Cámara de vigilancia accesible para el tutor', tipo: 'boolean' },
        { key: 'inclusiones', label: '¿Qué incluye la guardería?', tipo: 'multiselect', opciones: [
            { value: 'alimentacion', label: 'Alimentación' },
            { value: 'paseos', label: 'Paseos' },
            { value: 'fotos_durante_dia', label: 'Fotos durante el día' },
            { value: 'socializacion', label: 'Socialización con otras mascotas' },
            { value: 'juego', label: 'Juego / estimulación' },
            { value: 'siesta_supervisada', label: 'Siesta supervisada' },
            { value: 'videollamada', label: 'Videollamada con el tutor' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Rutina del día, actividades especiales, equipo del local...' },
    ],
    fotografia: [
        // Sprint voice-neutral: pasa a multiselect, sin 'todas'. 'estudio'
        // se renomeza visualmente a "En estudio" (paralelismo con
        // "Exterior" y "A domicilio").
        { key: 'tipo_sesion', label: 'Tipo de sesión', tipo: 'multiselect', opciones: [
            { value: 'exterior',  label: 'Exterior' },
            { value: 'estudio',   label: 'En estudio' },
            { value: 'domicilio', label: 'A domicilio' },
        ], requerido: true },
        { key: 'anios_experiencia', label: 'Años de experiencia en fotografía', tipo: 'number', placeholder: 'Ej: 3' },
        { key: 'duracion_sesion', label: 'Duración estimada de la sesión', tipo: 'text', placeholder: 'Ej: 1 a 2 horas' },
        { key: 'fotos_entregadas', label: 'Cantidad de fotos entregadas', tipo: 'text', placeholder: 'Ej: 20 fotos editadas' },
        { key: 'equipo', label: 'Equipo fotográfico', tipo: 'text', placeholder: 'Ej: Canon R6, lentes 50mm y 85mm, flash' },
        { key: 'portfolio_url', label: 'Link al portfolio (opcional)', tipo: 'text', placeholder: 'Ej: www.miportfolio.com' },
        { key: 'inclusiones', label: 'Qué incluye el servicio', tipo: 'multiselect', opciones: [
            { value: 'edicion_profesional', label: 'Edición profesional' },
            { value: 'entrega_digital', label: 'Entrega en digital alta resolución' },
            { value: 'multiples_mascotas', label: 'Sesiones con múltiples mascotas' },
            { value: 'props_decoracion', label: 'Props / decoración temática' },
            { value: 'sesion_outdoor', label: 'Sesión outdoor' },
            { value: 'retoque_avanzado', label: 'Retoque avanzado' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Estilo fotográfico, locaciones disponibles, paquetes especiales...' },
    ],
    // Retratos y obras por encargo. Hermana estructural de `fotografia` — mismo
    // patrón (multiselect requerido primero, resto plano, portfolio_url opcional,
    // notas al final). Diferencia clave: producto físico/digital estático con
    // plazo de entrega, no sesión con duración. Precio típico "por obra".
    retratos: [
        { key: 'tecnica', label: 'Técnica', tipo: 'multiselect', opciones: [
            { value: 'digital',       label: 'Digital / ilustración digital' },
            { value: 'oleo',          label: 'Óleo' },
            { value: 'acuarela',      label: 'Acuarela' },
            { value: 'lapiz_grafito', label: 'Lápiz / grafito' },
            { value: 'otro',          label: 'Otra técnica' },
        ], requerido: true },
        { key: 'anios_experiencia', label: 'Años de experiencia', tipo: 'number', placeholder: 'Ej: 5' },
        { key: 'plazo_entrega', label: 'Plazo de entrega', tipo: 'text', placeholder: 'Ej: 2 a 3 semanas' },
        { key: 'formatos', label: 'Formatos y tamaños ofrecidos', tipo: 'text', placeholder: 'Ej: A4, 30x40 cm, archivo digital alta resolución' },
        { key: 'desde_foto', label: 'Trabaja desde fotografías enviadas por el tutor', tipo: 'boolean' },
        { key: 'modalidad_entrega', label: 'Modalidad de entrega', tipo: 'multiselect', opciones: [
            { value: 'archivo_digital', label: 'Archivo digital' },
            { value: 'envio_fisico',    label: 'Envío físico' },
            { value: 'retiro',          label: 'Retiro en dirección del artista' },
        ], requerido: true },
        { key: 'portfolio_url', label: 'Link al portfolio (opcional)', tipo: 'text', placeholder: 'Ej: www.miportfolio.com' },
        { key: 'inclusiones', label: 'Qué incluye el encargo', tipo: 'multiselect', opciones: [
            { value: 'obra_terminada',     label: 'Obra terminada lista para colgar / archivo final' },
            { value: 'bosquejo_previo',    label: 'Bosquejo previo para aprobación' },
            { value: 'revisiones',         label: 'Revisiones / ajustes durante el proceso' },
            { value: 'archivo_digital',    label: 'Archivo digital de la obra (además del físico)' },
            { value: 'multiples_mascotas', label: 'Retratos con varias mascotas en una misma obra' },
            { value: 'enmarcado',          label: 'Enmarcado incluido' },
            { value: 'certificado',        label: 'Certificado de autenticidad firmado' },
            { value: 'envio_gratis',       label: 'Envío gratis dentro de Chile' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Estilo artístico, materiales, tipos de encargo especiales...' },
    ],
    // Sprint SERVICIOS-FUNERARIOS (2026-11-30) — plan docs/sprints/servicios-funerarios-plan-20261127.md.
    // Recomendación conservadora §1: 3 modalidades (multiselect) + 2 booleanos
    // (retiro, eutanasia a domicilio) + campos operativos (cobertura, experiencia,
    // urgencias, notas). Copy sobrio, tuteo, cero lenguaje comercial.
    'servicios-funerarios': [
        { key: 'modalidades', label: 'Modalidades que ofreces', tipo: 'multiselect', opciones: [
            { value: 'cremacion_individual', label: 'Cremación individual' },
            { value: 'cremacion_colectiva',  label: 'Cremación colectiva' },
            { value: 'velorio',              label: 'Velorio / acompañamiento' },
            { value: 'entierro',             label: 'Entierro' },
        ], requerido: true },
        { key: 'incluye_retiro', label: 'Incluye retiro del cuerpo a domicilio', tipo: 'boolean' },
        { key: 'incluye_eutanasia_domicilio', label: 'Incluye eutanasia a domicilio (con veterinario titulado)', tipo: 'boolean' },
        { key: 'radio_cobertura_km', label: 'Radio de cobertura (km)', tipo: 'number', placeholder: 'Ej: 30' },
        { key: 'anios_experiencia', label: 'Años de experiencia', tipo: 'number', placeholder: 'Ej: 8' },
        { key: 'horario_urgencias', label: 'Atención de urgencias', tipo: 'select', opciones: [
            { value: '24_7',              label: '24 horas, todos los días' },
            { value: 'horario_extendido', label: 'Horario extendido (hasta 22:00)' },
            { value: 'horario_habil',     label: 'Solo horario hábil' },
        ] },
        { key: 'notas', label: 'Detalles adicionales (opcional)', tipo: 'textarea', placeholder: 'Ej: Zonas que cubres, tipos de urna disponibles, procesos de duelo que acompañas...' },
    ],
};

/**
 * Filtra los campos visibles segun las condicionales activas. Util para
 * iterar y renderizar solo los campos relevantes en cada momento.
 */
export function camposVisibles(categoria: string, datos: Record<string, any>): CampoDinamico[] {
    const campos = CAMPOS_POR_CATEGORIA[categoria];
    if (!campos) return [];
    return campos.filter((campo) => {
        if (!campo.condicionalDe) return true;
        const valorActual = datos[campo.condicionalDe];
        // Tabla de verdad (4 combinaciones):
        //   valorActual escalar + condicionalValor escalar → igualdad.
        //   valorActual escalar + condicionalValor array   → includes (valor en lista permitida).
        //   valorActual array   + condicionalValor escalar → array contiene el valor.
        //   valorActual array   + condicionalValor array   → interseccion no vacia.
        //
        // El caso array<->array cubre el modelo multivalor: el campo
        // dependencia es multiselect (ej. `modalidad: ['casa_tutor',
        // 'casa_cuidador']`) y el campo dependiente aplica a >1 valor
        // (ej. `capacidad` aplica a ['casa_cuidador', 'recinto']) — se
        // muestra si el proveedor marca al menos uno de esos.
        const valoresEsperados: any[] = Array.isArray(campo.condicionalValor)
            ? campo.condicionalValor
            : [campo.condicionalValor];
        if (Array.isArray(valorActual)) {
            return valorActual.some(v => valoresEsperados.includes(v));
        }
        return valoresEsperados.includes(valorActual);
    });
}

/**
 * Resuelve un campo por (categoria, key) para que los consumers (renders de
 * ficha publica, listing admin, etc.) puedan obtener el label y tipo canonico
 * sin duplicar el mapping. Retorna undefined si la categoria o la key no
 * existen — el caller puede caer a `key.replace(/_/g, ' ')` o similar.
 */
export function getCampoMeta(categoria: string, key: string): CampoDinamico | undefined {
    return CAMPOS_POR_CATEGORIA[categoria]?.find(c => c.key === key);
}

// ────────────────────────────────────────────────────────────────────────────
// Rediseno ficha Commit 3 — TOP CAMPOS POR CATEGORIA
//
// Sub-seleccion de los campos "descarte rapido" que se muestran en el grid
// principal "Informacion del servicio" de la ficha. El resto de campos
// (visibles con la misma logica de filtrado que antes) va al bloque
// colapsable "Informacion completa" mas abajo. Cero campos perdidos —
// solo pierden jerarquia.
//
// Excluidos por design: multiselect ya tienen sus bloques dedicados
// (`inclusiones` → "Que incluye", `modalidad` → "Modalidades"); credenciales
// puras (`universidad`, `numero_registro`, `portfolio_url`) van a la
// tarjeta resumen del proveedor (Zona B, Commit 4). `notas` tiene bloque
// propio "Detalles adicionales".
//
// Para `cuidado`: el config es un mapa por modalidad porque el set de
// campos aplicables cambia segun donde se presta el servicio. Si el
// servicio ofrece >1 modalidad, el render agrupa por subtitulo; si solo
// 1, va directo sin subtitulo.
//
// Fallback defensivo: categoria sin entrada aca → el render cae al grid
// completo como estaba antes. Cero regresion.
// ────────────────────────────────────────────────────────────────────────────

export const TOP_CAMPOS_POR_CATEGORIA: Record<string, string[] | Record<string, string[]>> = {
    cuidado: {
        casa_cuidador: ['tipo_espacio', 'capacidad', 'tiene_patio', 'camara_vigilancia', 'mascotas_propias'],
        casa_tutor:    ['visitas_por_dia', 'duracion_visita', 'radio_cobertura_km'],
        recinto:       ['capacidad', 'camara_vigilancia'],
    },
    guarderia:     ['capacidad', 'horario', 'tiene_patio', 'camara_vigilancia'],
    paseos:        ['max_perros', 'duracion_minutos', 'radio_cobertura_km', 'zona_paseo', 'razas_fuerza'],
    peluqueria:    ['anios_experiencia', 'duracion_estimada', 'mesa_hidraulica', 'radio_cobertura_km', 'razas_especiales'],
    veterinario:   ['radio_cobertura_km', 'especialidades', 'anio_titulacion', 'emite_boleta'],
    adiestramiento:['metodo', 'anios_experiencia', 'duracion_sesion', 'radio_cobertura_km'],
    etologia:      ['enfoque_metodologico', 'anios_experiencia', 'duracion_sesion', 'trabaja_con_veterinario'],
    traslado:      ['tipo_vehiculo', 'capacidad_mascotas', 'radio_cobertura_km'],
    fotografia:    ['anios_experiencia', 'duracion_sesion', 'fotos_entregadas'],
    retratos:      ['anios_experiencia', 'plazo_entrega', 'formatos'],
    'servicios-funerarios': ['modalidades', 'radio_cobertura_km', 'anios_experiencia', 'horario_urgencias'],
};

/** Discriminated union para el resultado del helper. */
export type TopCamposResult =
    | { tipo: 'flat'; keys: string[] }
    | { tipo: 'agrupado'; grupos: Array<{ modalidadSlug: string; keys: string[] }> }
    | null;

/**
 * Devuelve los top campos "descarte rapido" para una categoria + modalidades
 * elegidas por el servicio. Formas de retorno:
 *
 *   - `null` → categoria no tiene entrada en TOP_CAMPOS_POR_CATEGORIA. El
 *     caller debe caer al grid completo (fallback defensivo).
 *   - `{ tipo: 'flat', keys }` → una lista plana. Aplica a categorias con
 *     config lineal (guarderia, paseos, etc.) Y al caso `cuidado` con 1 sola
 *     modalidad (colapsamos para no mostrar subtitulo redundante).
 *   - `{ tipo: 'agrupado', grupos }` → cuidado con >1 modalidad. Cada grupo
 *     lleva su slug de modalidad (para resolver el label via MODALIDAD_LABELS
 *     en categoriaTemporal.ts) y sus keys.
 *
 * Si `cuidado` no tiene modalidades poblado (data legacy o edge), retorna
 * null → fallback a grid completo.
 */
export function getTopCamposPorCategoria(
    categoriaSlug: string,
    modalidadesElegidas?: string[]
): TopCamposResult {
    const config = TOP_CAMPOS_POR_CATEGORIA[categoriaSlug];
    if (!config) return null;

    // Config plano (guarderia, paseos, etc): retornar tal cual.
    if (Array.isArray(config)) {
        return { tipo: 'flat', keys: config };
    }

    // Config por modalidad (cuidado): filtrar por las modalidades del servicio.
    const mods = Array.isArray(modalidadesElegidas) ? modalidadesElegidas : [];
    if (mods.length === 0) return null;

    const configPorMod = config as Record<string, string[]>;
    const grupos = mods
        .filter(m => Array.isArray(configPorMod[m]))
        .map(m => ({ modalidadSlug: m, keys: configPorMod[m] }));

    if (grupos.length === 0) return null;

    // 1 sola modalidad: sin subtitulo redundante — colapsar a flat.
    if (grupos.length === 1) {
        return { tipo: 'flat', keys: grupos[0].keys };
    }

    return { tipo: 'agrupado', grupos };
}


/**
 * Formatea un valor de `detalles[key]` para mostrar en la UI segun el tipo
 * del campo. Centraliza la logica que antes vivia duplicada en
 * pages/proveedor/[id].tsx (formatValor) y components/Servicio/ServiceDetailView.tsx.
 *
 * - boolean → "Sí" / "No"  (caller usualmente filtra `false` antes)
 * - select  → busca el `label` correspondiente en `opciones`
 * - resto   → String(value)
 *
 * Si `campo` es undefined (porque la categoria es desconocida o la key cayo
 * fuera del set canonico) cae a String(value), garantizando que un dato
 * legacy nunca rompa el render.
 */
export function formatValorCampo(campo: CampoDinamico | undefined, value: any): string {
    if (value === null || value === undefined || value === '') return '';
    if (Array.isArray(value) && value.length === 0) return '';
    if (!campo) return typeof value === 'boolean' ? (value ? 'Sí' : 'No') : String(value);
    if (campo.tipo === 'boolean') return value ? 'Sí' : 'No';
    if (campo.tipo === 'multiselect' && Array.isArray(value)) {
        // Resuelve cada slug a su label canonico (igual que select). Slugs
        // desconocidos en BD (data legacy o categorias divergentes) pasan tal
        // cual como fallback.
        return value
            .map((slug: string) => campo.opciones?.find(o => String(o.value) === String(slug))?.label ?? String(slug))
            .join(', ');
    }
    if (campo.tipo === 'select') {
        const opt = campo.opciones?.find(o => String(o.value) === String(value));
        return opt?.label ?? String(value);
    }
    return String(value);
}

// ----------------------------------------------------------------------------
// Sweep #2 Ítem 0 (2026-08-07) — Íconos por campo (pedido PO 2026-07-31).
// Mapa key → LucideIcon consumido por `renderCampoCard` en
// components/Servicio/ServiceDetailView.tsx. Reemplaza el SVG genérico `···`
// (3 círculos) que renderizaba para todos los no-boolean.
//
// Criterio operativo (cierre del pedido): CERO `···` visibles en fichas de las
// 10 categorías actuales (hospedaje/cuidado, guardería, paseos, peluquería,
// adiestramiento, veterinario, traslado, cuidado, etología, retratos).
//
// Cada key mapeado tiene un ícono Lucide semánticamente coherente. Campos
// nuevos que se agreguen a CAMPOS_POR_CATEGORIA sin entry aquí caen al
// fallback `MoreHorizontal` — sigue siendo Lucide monocromático, coherente
// con el resto del set (cero SVG inline placeholder).
//
// Import ligero: los componentes de Lucide son tree-shakeable; solo los
// referenciados aquí + los ya usados en ServiceDetailView terminan en el
// bundle client de la ficha. Cero costo extra si el user no ve la ficha.
// ----------------------------------------------------------------------------
import type { LucideIcon } from 'lucide-react';
import {
    Clock, PawPrint, MapPin, Trees, Users, Video, Camera, Car, Award,
    Stethoscope, Home, Monitor, Building, FileText, Palette, Wrench,
    Sparkles, Shield, Maximize2, Repeat, Info, Receipt, Briefcase,
    Package, Layers, Target, MoreHorizontal, Image as ImageIcon,
} from 'lucide-react';

export const FALLBACK_ICONO_CAMPO: LucideIcon = MoreHorizontal;

export const ICONO_POR_CAMPO_KEY: Record<string, LucideIcon> = {
    // Duración / tiempo / plazos.
    duracion_estimada: Clock,
    duracion_minutos: Clock,
    duracion_sesion: Clock,
    duracion_visita: Clock,
    plazo_entrega: Clock,
    horario: Clock,

    // Frecuencia / repetición.
    visitas_por_dia: Repeat,

    // Ubicación / cobertura geográfica.
    radio_cobertura_km: MapPin,
    comunas_cobertura: MapPin,
    comunas_adicionales: MapPin,
    zona_paseo: MapPin,

    // Espacio físico.
    tipo_espacio: Home,
    metros_espacio: Maximize2,
    tiene_patio: Trees,
    piso_departamento: Layers,
    info_domicilio: Info,
    tiene_mallas_seguridad: Shield,

    // Capacidad / personas / mascotas.
    capacidad: Users,
    capacidad_mascotas: Users,
    max_perros: Users,
    equipo: Users,
    ninos_en_hogar: Users,

    // Mascotas / razas.
    mascotas_propias: PawPrint,
    tipo_mascotas_propias: PawPrint,
    razas_especiales: PawPrint,
    razas_fuerza: PawPrint,
    acepta_separacion: PawPrint,

    // Cámara / vigilancia.
    camara_vigilancia: Video,

    // Fotos / entregables visuales.
    fotos_entregadas: Camera,
    desde_foto: Camera,
    portfolio_url: ImageIcon,

    // Vehículo.
    tipo_vehiculo: Car,

    // Certificaciones / formación.
    certificaciones: Award,
    numero_registro: Award,
    anio_titulacion: Award,
    universidad: Award,
    formacion: Award,
    anios_experiencia: Award,

    // Especialidad médica / veterinaria.
    especialidades: Stethoscope,
    especialidades_conductuales: Stethoscope,
    // Sprint c-higiene ICO-HUER (2026-09-15) — `especies_atendidas` fue
    // removido del preset Etología en sprint panel-prov-fixes (`83d9312`,
    // 2026-08-27). Su icon map lookup quedó residual sin caller (cero
    // usos de la key post-remove). Eliminado ahora que se toca el archivo.
    trabaja_con_veterinario: Stethoscope,

    // Modalidad (dónde se hace el servicio).
    modalidad: Home,
    modalidad_entrega: Package,

    // Sesión / tipo / método (adiestramiento, etología).
    tipo_sesion: Sparkles,
    formato: Layers,
    formatos: Palette,
    tecnica: Palette,
    enfoque_metodologico: Target,
    metodo: Target,

    // Producción / servicios profesionales.
    mesa_hidraulica: Wrench,

    // Empresa / boletas / facturación.
    tiene_empresa: Briefcase,
    emite_boleta: Receipt,

    // Notas / texto libre.
    notas: FileText,

    // (Monitor/Building quedan disponibles para modalidades específicas si el
    // valor lo justifica en un futuro switch por valor. Actualmente modalidad
    // usa Home como default para no proliferar switches.)
};

/**
 * Retorna el ícono Lucide para un `key` de campo dinámico. Sweep #2 Ítem 0.
 * Cae al fallback `MoreHorizontal` si el key no está mapeado — coherente con
 * el set Lucide del proyecto (cero SVG inline placeholder).
 */
export function getIconoParaCampoKey(key: string): LucideIcon {
    return ICONO_POR_CAMPO_KEY[key] ?? FALLBACK_ICONO_CAMPO;
}
