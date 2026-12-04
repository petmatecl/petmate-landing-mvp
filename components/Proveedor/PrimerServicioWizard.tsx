// components/Proveedor/PrimerServicioWizard.tsx
// ---------------------------------------------------------------------------
// Sprint prim-serv-b (2026-12-04) — formulario corto de publicación del primer
// servicio. Reemplaza al ServiceFormModal gigante en el flow "nuevo servicio".
//
// Scope por punto del plan docs/sprints/prim-serv-b.md:
//   (1) Categoría sin preselección — botones grandes de un toque.
//   (2) Descripción opcional, sin mínimo — NO aparece en el wizard; vive en
//       el modal completo "Agregar más detalles".
//   (3) Fotos opcionales — NO aparecen en el wizard.
//   (4) Mascotas aceptadas default por categoría.
//   (5) Comuna por defecto desde `proveedores.comuna`.
//   (7) Resumen final antes de publicar.
//
// NO incluye (defer iter 2, documentado en PR body + bitácora):
//   (3) Fallback render foto + SQL buscar_servicios sort.
//   (6) MejoraTuFichaChecklist.
//   (9) E2E spec + capturas + GA4 eventos nuevos.
//
// Target mobile 360×640. Al publicar: insert servicios_publicados con solo
// las columnas mínimas → redirect a /proveedor con toast success. Edición
// completa (fotos, descripción, agenda F1/F2, campos categoría) vía
// ServiceFormModal reebrandeado a "Agregar más detalles".
// ---------------------------------------------------------------------------

import { useState, useMemo, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Check, Loader2 } from 'lucide-react';
import {
    LayoutGrid, Home, Sun, PawPrint, Scissors, Truck, Stethoscope,
    Dumbbell, Camera, Palette, Flower2, BrainCircuit, MapPin,
    type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabaseClient';
import * as Sentry from '@sentry/nextjs';
import { COMUNAS_CHILE } from '../../lib/comunas';

// Mismo mapa que CategorySlider.tsx / SidebarFiltros.tsx — simetría visual.
const SLUG_ICONS: Record<string, LucideIcon> = {
    cuidado: Home,
    guarderia: Sun,
    paseos: PawPrint,
    peluqueria: Scissors,
    traslado: Truck,
    veterinario: Stethoscope,
    adiestramiento: Dumbbell,
    etologia: BrainCircuit,
    fotografia: Camera,
    retratos: Palette,
    'servicios-funerarios': Flower2,
};

// Mapa de colores por slug — mismos tonos que CategorySlider del slider-stl
// (opción 1: círculos de color). Cuando la rama `slider-stl` mergee a main,
// este mapa se reemplaza por `import { SLUG_COLORS } from '../Explore/CategorySlider'`.
// Shape mínimo necesario acá: color del círculo del ícono + ring para el
// tile seleccionado.
const SLUG_CIRCLE_COLORS: Record<string, { circle: string; ring: string }> = {
    cuidado: { circle: 'bg-accent-600', ring: 'ring-accent-600' },
    paseos: { circle: 'bg-pink-600', ring: 'ring-pink-600' },
    peluqueria: { circle: 'bg-purple-600', ring: 'ring-purple-600' },
    adiestramiento: { circle: 'bg-amber-600', ring: 'ring-amber-600' },
    veterinario: { circle: 'bg-blue-600', ring: 'ring-blue-600' },
    guarderia: { circle: 'bg-orange-600', ring: 'ring-orange-600' },
    etologia: { circle: 'bg-indigo-600', ring: 'ring-indigo-600' },
    fotografia: { circle: 'bg-rose-600', ring: 'ring-rose-600' },
    retratos: { circle: 'bg-fuchsia-600', ring: 'ring-fuchsia-600' },
    traslado: { circle: 'bg-teal-600', ring: 'ring-teal-600' },
    'servicios-funerarios': { circle: 'bg-slate-700', ring: 'ring-slate-700' },
};
const SLUG_CIRCLE_FALLBACK = { circle: 'bg-slate-500', ring: 'ring-slate-500' };

// Mapa de mascotas default por categoría (plan punto 4).
// Resto (cuidado, guarderia, veterinario, etologia, fotografia, retratos,
// traslado, servicios-funerarios) → perros, gatos, aves.
function mascotasDefaultPorCategoria(slug: string): { perros: boolean; gatos: boolean; otras: boolean } {
    if (slug === 'paseos' || slug === 'adiestramiento') {
        return { perros: true, gatos: false, otras: false };
    }
    if (slug === 'peluqueria') {
        return { perros: true, gatos: true, otras: false };
    }
    // Resto: las 3.
    return { perros: true, gatos: true, otras: true };
}

// Unidades de precio sugeridas según categoría (preselección; el user la
// puede cambiar). La BD `servicios_publicados_unidad_precio_check` acepta
// solo 10 valores literales — ver UNIDADES_PRECIO abajo. `'por servicio'`
// NO está en la lista BD → el wizard debe elegir default que SÍ esté
// (sprint prim-serv-b bloqueante PO 2026-12-04: funerarios reventaba
// con CHECK violation 23514 porque `por servicio` no es aceptada).
function unidadDefaultPorCategoria(slug: string): string {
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
            return 'por consulta';
        case 'etologia':
            return 'por consulta';
        case 'adiestramiento':
            return 'por sesión';
        case 'traslado':
            return 'por viaje';
        case 'servicios-funerarios':
            return 'por obra';
        default:
            return 'por obra';
    }
}

// Valores aceptados por `servicios_publicados_unidad_precio_check` en BD.
// Verificado prod + staging 2026-12-04. Si el PO quiere agregar `'por
// servicio'`, requiere migration (relajación del CHECK).
const UNIDADES_PRECIO = [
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
];

export interface Categoria {
    id: string;
    slug: string;
    nombre: string;
}

export interface ProveedorMinimo {
    id: string;
    auth_user_id: string;
    comuna: string | null;
    foto_perfil: string | null;
    nombre_publico: string | null;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    proveedor: ProveedorMinimo;
    onSuccess: (servicioId: string) => void;
}

export default function PrimerServicioWizard({ isOpen, onClose, proveedor, onSuccess }: Props) {
    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [loadingCategorias, setLoadingCategorias] = useState(false);
    // Sprint prim-serv-b iter 1 ajuste PO (2026-12-04) — 3 pasos en vez de 4:
    // categoría → título/precio → revisar/publicar. Comuna y mascotas viven
    // como filas editables en el resumen (defaults visibles, click "cambiar"
    // expande el editor inline).
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [editandoComuna, setEditandoComuna] = useState(false);
    const [editandoMascotas, setEditandoMascotas] = useState(false);
    const [categoriaId, setCategoriaId] = useState<string | null>(null);
    const [titulo, setTitulo] = useState('');
    const [precio, setPrecio] = useState<string>('');
    const [unidad, setUnidad] = useState<string>('por servicio');
    const [comuna, setComuna] = useState<string>(proveedor.comuna ?? '');
    const [perros, setPerros] = useState(true);
    const [gatos, setGatos] = useState(true);
    const [otras, setOtras] = useState(true);
    const [mascotasTouched, setMascotasTouched] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    // Reset estado al abrir el wizard (si se cierra y reabre).
    useEffect(() => {
        if (!isOpen) return;
        setStep(1);
        setCategoriaId(null);
        setTitulo('');
        setPrecio('');
        setUnidad('por servicio');
        setComuna(proveedor.comuna ?? '');
        setPerros(true);
        setGatos(true);
        setOtras(true);
        setMascotasTouched(false);
        setSubmitting(false);
        setSubmitError(null);
        setEditandoComuna(false);
        setEditandoMascotas(false);
    }, [isOpen, proveedor.comuna]);

    // Cargar categorías activas al abrir.
    useEffect(() => {
        if (!isOpen || categorias.length > 0) return;
        let cancelled = false;
        setLoadingCategorias(true);
        supabase
            .from('categorias_servicio')
            .select('id, slug, nombre')
            .eq('activa', true)
            .order('orden', { ascending: true, nullsFirst: false })
            .then(({ data, error }) => {
                if (cancelled) return;
                if (error) {
                    Sentry.captureException(error, {
                        tags: { subsystem: 'primer-servicio-wizard', action: 'load-categorias' },
                    });
                    toast.error('No pudimos cargar las categorías. Reintenta en unos segundos.');
                } else {
                    setCategorias(data ?? []);
                }
                setLoadingCategorias(false);
            });
        return () => { cancelled = true; };
    }, [isOpen, categorias.length]);

    const catSeleccionada = useMemo(
        () => categorias.find(c => c.id === categoriaId) ?? null,
        [categorias, categoriaId],
    );

    // Auto-set de unidad + mascotas default cuando se elige categoría —
    // solo si el user NO tocó los checks manualmente (plan punto 4).
    function elegirCategoria(cat: Categoria) {
        setCategoriaId(cat.id);
        setUnidad(unidadDefaultPorCategoria(cat.slug));
        if (!mascotasTouched) {
            const defaults = mascotasDefaultPorCategoria(cat.slug);
            setPerros(defaults.perros);
            setGatos(defaults.gatos);
            setOtras(defaults.otras);
        }
        setStep(2);
    }

    function toggleMascota(key: 'perros' | 'gatos' | 'otras') {
        setMascotasTouched(true);
        if (key === 'perros') setPerros(v => !v);
        if (key === 'gatos') setGatos(v => !v);
        if (key === 'otras') setOtras(v => !v);
    }

    const precioNumero = useMemo(() => {
        const n = parseInt(precio.replace(/\D/g, ''), 10);
        return Number.isFinite(n) && n > 0 ? n : 0;
    }, [precio]);

    const puedeAvanzarPaso2 = titulo.trim().length >= 3 && precioNumero > 0;
    const puedePublicar = comuna.trim().length > 0 && (perros || gatos || otras);

    async function handlePublicar() {
        if (!catSeleccionada || !puedeAvanzarPaso2 || !puedePublicar) return;
        setSubmitting(true);
        setSubmitError(null);
        try {
            const payload = {
                proveedor_id: proveedor.id,
                categoria_id: catSeleccionada.id,
                titulo: titulo.trim(),
                precio_desde: precioNumero,
                unidad_precio: unidad,
                comunas_cobertura: [comuna.trim()],
                acepta_perros: perros,
                acepta_gatos: gatos,
                acepta_otras: otras,
                tamanos_aceptados: perros ? ['pequeño', 'mediano', 'grande'] : [],
                fotos: [] as string[],
                detalles: {},
                activo: true,
                agendamiento_habilitado: false,
            };
            const { data, error } = await supabase
                .from('servicios_publicados')
                .insert(payload)
                .select('id')
                .single();
            if (error) {
                Sentry.captureException(error, {
                    tags: { subsystem: 'primer-servicio-wizard', action: 'insert' },
                    extra: { errorCode: error.code, errorMessage: error.message },
                });
                // Mensaje accionable según el tipo de error:
                // 23514 check_violation / 23502 not_null_violation / 23503 fkey violation
                // → probable config BD; otros → genérico reintentar.
                let msg = 'No pudimos publicar el servicio. Reintenta en unos segundos.';
                if (error.code === '23514') {
                    msg = 'Alguno de los datos no cumple con los valores aceptados. Revisa precio o unidad y vuelve a intentar.';
                } else if (error.code === '23502') {
                    msg = 'Falta un dato obligatorio. Revisa que título y precio estén completos.';
                } else if (error.message?.toLowerCase().includes('rls') || error.code === '42501') {
                    msg = 'No tienes permiso para publicar en este momento. Cierra sesión e inicia de nuevo.';
                }
                setSubmitError(msg);
                setSubmitting(false);
                return;
            }
            toast.success('¡Servicio publicado! Ahora puedes completar más detalles.');
            onSuccess(data.id);
        } catch (err) {
            Sentry.captureException(err, {
                tags: { subsystem: 'primer-servicio-wizard', action: 'insert-catch' },
            });
            setSubmitError('No pudimos conectar con el servidor. Verifica tu conexión e intenta de nuevo.');
            setSubmitting(false);
        }
    }

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center sm:items-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Publicar primer servicio">
            <div className="w-full max-w-lg bg-white sm:rounded-2xl shadow-xl flex flex-col max-h-screen sm:max-h-[90vh] min-h-screen sm:min-h-0">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">Publicar primer servicio</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Paso {step} de 3</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar"
                        className="text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg p-2 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Progress bar */}
                <div className="h-1 bg-slate-100 shrink-0">
                    <div
                        className="h-full bg-accent-600 transition-all"
                        style={{ width: `${(step / 3) * 100}%` }}
                    />
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-5 py-5">
                    {step === 1 && (
                        <div>
                            <h3 className="text-base font-semibold text-slate-900 mb-1">¿Qué servicio ofreces?</h3>
                            <p className="text-sm text-slate-600 mb-4">Elige una categoría.</p>
                            {loadingCategorias && (
                                <div className="flex items-center gap-2 text-sm text-slate-500 py-4">
                                    <Loader2 size={16} className="animate-spin" /> Cargando categorías…
                                </div>
                            )}
                            {/* 2 cols mobile (scroll natural de página), 3 cols desktop
                                para que las 11 categorías entren sin scroll interno. */}
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                                {categorias.map(cat => {
                                    const Icon = SLUG_ICONS[cat.slug] ?? LayoutGrid;
                                    const colors = SLUG_CIRCLE_COLORS[cat.slug] ?? SLUG_CIRCLE_FALLBACK;
                                    const active = cat.id === categoriaId;
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() => elegirCategoria(cat)}
                                            className={`flex flex-col items-center gap-2 py-3 px-2 rounded-xl border bg-white transition-all ${
                                                active
                                                    ? `${colors.ring} ring-2 border-transparent shadow-sm`
                                                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            <span className={`inline-flex items-center justify-center w-11 h-11 rounded-full ${colors.circle}`}>
                                                <Icon size={22} className="text-white" />
                                            </span>
                                            <span className="text-xs font-medium text-center leading-tight text-slate-800 line-clamp-2">
                                                {cat.nombre}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {step === 2 && catSeleccionada && (
                        <div>
                            <h3 className="text-base font-semibold text-slate-900 mb-1">Título y precio</h3>
                            <p className="text-sm text-slate-600 mb-4">Lo mínimo para publicar. Las fotos y la descripción puedes agregarlas después.</p>

                            <div className="space-y-4">
                                <div>
                                    <label htmlFor="prim-titulo" className="block text-sm font-medium text-slate-700 mb-1.5">Título del servicio</label>
                                    <input
                                        id="prim-titulo"
                                        type="text"
                                        value={titulo}
                                        onChange={e => setTitulo(e.target.value)}
                                        placeholder={`Ej.: ${catSeleccionada.nombre} en ${comuna || 'tu comuna'}`}
                                        maxLength={120}
                                        className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white placeholder:text-slate-400 transition-colors"
                                    />
                                    <p className="mt-1 text-xs text-slate-500">{titulo.length}/120</p>
                                </div>

                                <div className="grid grid-cols-5 gap-3">
                                    <div className="col-span-2">
                                        <label htmlFor="prim-precio" className="block text-sm font-medium text-slate-700 mb-1.5">Precio</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span>
                                            <input
                                                id="prim-precio"
                                                type="text"
                                                inputMode="numeric"
                                                value={precio ? precioNumero.toLocaleString('es-CL') : ''}
                                                onChange={e => setPrecio(e.target.value)}
                                                placeholder="0"
                                                className="w-full h-11 pl-7 pr-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white placeholder:text-slate-400 transition-colors"
                                            />
                                        </div>
                                    </div>
                                    <div className="col-span-3">
                                        <label htmlFor="prim-unidad" className="block text-sm font-medium text-slate-700 mb-1.5">Unidad</label>
                                        <select
                                            id="prim-unidad"
                                            value={unidad}
                                            onChange={e => setUnidad(e.target.value)}
                                            className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors"
                                        >
                                            {UNIDADES_PRECIO.map(u => (
                                                <option key={u} value={u}>{u}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 3 && catSeleccionada && (
                        <div>
                            <h3 className="text-base font-semibold text-slate-900 mb-1">Revisa y publica</h3>
                            <p className="text-sm text-slate-600 mb-4">Completamos la comuna y las mascotas por ti. Cámbialas si no corresponde.</p>

                            <div className="space-y-3 bg-slate-50 rounded-xl p-4 border border-slate-200">
                                <SummaryRow label="Categoría" value={catSeleccionada.nombre} icon={SLUG_ICONS[catSeleccionada.slug] ?? LayoutGrid} />
                                <SummaryRow label="Título" value={titulo} />
                                <SummaryRow label="Precio" value={`$${precioNumero.toLocaleString('es-CL')} ${unidad}`} />

                                {/* Fila Comuna editable inline */}
                                <div className="flex items-start gap-3">
                                    <MapPin size={16} className="text-slate-500 shrink-0 mt-0.5" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-baseline justify-between gap-2">
                                            <p className="text-xs text-slate-500 uppercase tracking-wide">Comuna</p>
                                            <button
                                                type="button"
                                                onClick={() => setEditandoComuna(v => !v)}
                                                className="text-xs font-medium text-accent-700 hover:text-accent-800 underline-offset-2 hover:underline"
                                                aria-label={editandoComuna ? 'Listo con la comuna' : 'Cambiar comuna'}
                                            >
                                                {editandoComuna ? 'Listo' : 'Cambiar'}
                                            </button>
                                        </div>
                                        {!editandoComuna ? (
                                            <p className="text-sm text-slate-900 font-medium break-words">
                                                {comuna || <span className="text-red-600">Selecciona una comuna</span>}
                                            </p>
                                        ) : (
                                            <select
                                                id="prim-comuna"
                                                value={comuna}
                                                onChange={e => setComuna(e.target.value)}
                                                className="mt-1 w-full h-11 px-3 border border-slate-200 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 transition-colors"
                                            >
                                                <option value="">Selecciona una comuna</option>
                                                {COMUNAS_CHILE.map(c => (
                                                    <option key={c} value={c}>{c}</option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                </div>

                                {/* Fila Mascotas editable inline */}
                                <div className="flex items-start gap-3">
                                    <PawPrint size={16} className="text-slate-500 shrink-0 mt-0.5" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-baseline justify-between gap-2">
                                            <p className="text-xs text-slate-500 uppercase tracking-wide">Mascotas</p>
                                            <button
                                                type="button"
                                                onClick={() => setEditandoMascotas(v => !v)}
                                                className="text-xs font-medium text-accent-700 hover:text-accent-800 underline-offset-2 hover:underline"
                                                aria-label={editandoMascotas ? 'Listo con las mascotas' : 'Cambiar mascotas'}
                                            >
                                                {editandoMascotas ? 'Listo' : 'Cambiar'}
                                            </button>
                                        </div>
                                        {!editandoMascotas ? (
                                            <p className="text-sm text-slate-900 font-medium break-words">
                                                {[perros && 'Perros', gatos && 'Gatos', otras && 'Otras'].filter(Boolean).join(', ') || <span className="text-red-600">Selecciona al menos una</span>}
                                            </p>
                                        ) : (
                                            <div className="mt-1 flex flex-wrap gap-2">
                                                {[
                                                    { key: 'perros' as const, label: 'Perros', checked: perros },
                                                    { key: 'gatos' as const, label: 'Gatos', checked: gatos },
                                                    { key: 'otras' as const, label: 'Otras (aves, roedores, reptiles)', checked: otras },
                                                ].map(m => (
                                                    <button
                                                        key={m.key}
                                                        type="button"
                                                        onClick={() => toggleMascota(m.key)}
                                                        className={`px-3 py-1.5 rounded-full border-2 text-xs font-medium transition-colors ${
                                                            m.checked
                                                                ? 'border-accent-600 bg-accent-50 text-accent-900'
                                                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                                        }`}
                                                    >
                                                        {m.checked && <Check size={12} className="inline mr-1 -mt-0.5" />}
                                                        {m.label}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <p className="mt-4 text-xs text-slate-500">
                                Después puedes agregar fotos, descripción, horarios y más detalles desde &ldquo;Agregar más detalles&rdquo; en tu servicio publicado.
                            </p>

                            {submitError && (
                                <div
                                    role="alert"
                                    aria-live="polite"
                                    className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800"
                                >
                                    {submitError}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-5 py-4 border-t border-slate-200 shrink-0 flex items-center gap-3">
                    {step > 1 && (
                        <button
                            type="button"
                            onClick={() => setStep(s => (Math.max(1, s - 1) as 1 | 2 | 3))}
                            disabled={submitting}
                            className="flex items-center gap-1 px-3 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-sm font-medium disabled:opacity-50"
                        >
                            <ChevronLeft size={16} /> Volver
                        </button>
                    )}
                    <div className="flex-1" />
                    {step === 2 && (
                        <button
                            type="button"
                            onClick={() => setStep(3)}
                            disabled={!puedeAvanzarPaso2}
                            className="flex items-center gap-1 px-5 py-2.5 bg-accent-600 hover:bg-accent-700 text-white rounded-xl transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Continuar <ChevronRight size={16} />
                        </button>
                    )}
                    {step === 3 && (
                        <button
                            type="button"
                            onClick={handlePublicar}
                            disabled={submitting || !puedePublicar}
                            className="flex items-center gap-2 px-5 py-2.5 bg-accent-600 hover:bg-accent-700 text-white rounded-xl transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" /> Publicando…
                                </>
                            ) : (
                                <>Publicar servicio <Check size={16} /></>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

function SummaryRow({ label, value, icon: Icon }: { label: string; value: string; icon?: LucideIcon }) {
    return (
        <div className="flex items-start gap-3">
            {Icon && <Icon size={16} className="text-slate-500 shrink-0 mt-0.5" />}
            <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-500 uppercase tracking-wide">{label}</p>
                <p className="text-sm text-slate-900 font-medium break-words">{value}</p>
            </div>
        </div>
    );
}
