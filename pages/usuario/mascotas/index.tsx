import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { supabase } from '../../../lib/supabaseClient';
import { useUser } from '../../../contexts/UserContext';
import RoleGuard from '../../../components/Shared/RoleGuard';
import ClientLayout from '../../../components/Client/ClientLayout';
import ConfirmDialog from '../../../components/Shared/ConfirmDialog';
import { toast } from 'sonner';
import imageCompression from 'browser-image-compression';
import {
    PawPrint, Plus, Edit, Trash2, X, Loader2,
    ChevronLeft, Dog, Cat, Camera, ImagePlus, Eye,
} from 'lucide-react';
import FichaMascota from '../../../components/Mascota/FichaMascota';

// ────────────────────────────────────────────────────────────────────────────
// Storage helpers para fotos de mascotas
//
// Reusamos el bucket vivo `servicios-fotos` (mismo que usan la galeria del
// proveedor y las fotos de servicios) con el prefix `mascotas/{user_id}/` que
// las policies de storage validan (creadas via SQL fuera de codigo).
//
// Pipeline: compresion client-side (browser-image-compression) -> upload
// al bucket. El input se acepta hasta 20 MB (fotos de celular hasta HEIC/RAW
// entran) y el output final al bucket queda en ~500 KB con lado mayor 1600px,
// normalizado a JPEG. Ver COMPRESS_OPTIONS abajo.
//
// Limites: galeria hasta 6 fotos (menor que las 8 del servicio — la mascota
// es contexto para el proveedor, no portfolio profesional).
//
// Cleanup del bucket: se difiere a save-success (borrar iniciales que
// desaparecieron del state + intermedios subidos que fueron reemplazados) o
// cancel (borrar todos los huerfanos subidos que nunca se persistieron). Ver
// state uploadedThisSession + handleSubmit + handleCancel.
// ────────────────────────────────────────────────────────────────────────────

const FOTOS_BUCKET = 'servicios-fotos';
// Cap del archivo INPUT antes de comprimir. Con compresion client-side el
// tamano real de subida siempre sera <= COMPRESS_MAX_SIZE_MB. El cap de
// input existe solo para rechazar archivos absurdos (RAW, videos mal
// nombrados) antes de gastar CPU. Fotos de celular tipicas: 4-12 MB.
const MAX_INPUT_SIZE_MB = 20;
const MAX_GALERIA_MASCOTA = 6;

// Config de browser-image-compression:
//   - maxWidthOrHeight: 1600px sobra para display en la ficha del proveedor
//     y card del listado (max render ~500px @ 3x DPR = 1500px real).
//   - maxSizeMB: 0.5 (~500 KB) es el target final tras iteraciones binarias
//     de calidad JPEG que hace la lib internamente. En la practica alcanza
//     con quality ~80% para fotos de mascota tipicas.
//   - useWebWorker: true -> no bloquea el main thread, la UI no se congela
//     con archivos grandes.
//   - fileType 'image/jpeg': normalizamos SIEMPRE a JPEG. Las fotos de
//     mascota no necesitan alpha (PNG no aporta), JPEG comprime mejor las
//     fotos, y tener un unico formato en el bucket simplifica el path/ext.
const COMPRESS_OPTIONS = {
    maxWidthOrHeight: 1600,
    maxSizeMB: 0.5,
    useWebWorker: true,
    fileType: 'image/jpeg',
};

function fotoPathFromUrl(url: string): string | null {
    const marker = `/${FOTOS_BUCKET}/`;
    const idx = url.indexOf(marker);
    return idx === -1 ? null : url.substring(idx + marker.length);
}

// Timeout defensivo: si el fetch al backend de storage cuelga por red,
// CORS raro o TLS lento, resolvemos con error explicito en vez de dejar
// la promise pendiente eternamente (que dejaria el spinner girando).
const UPLOAD_TIMEOUT_MS = 30_000;

async function subirFotoAStorage(file: File, userId: string): Promise<{ url?: string; error?: string }> {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    try {
        // Compresion + upload viajan en la MISMA race contra el timeout de 30s.
        // Rationale: el usuario percibe todo el proceso como "subir la foto",
        // no como dos pasos. Si la compresion sola tarda 25s (raro pero
        // posible con archivos enormes en dispositivos lentos), no queremos
        // dar otro margen de 30s adicional al upload; el UX ya se rompio.
        const compressAndUpload = (async () => {
            let compressed: File;
            try {
                compressed = await imageCompression(file, COMPRESS_OPTIONS);
            } catch (compErr: any) {
                // Errores posibles: formato no soportado por canvas (HEIC en
                // Safari iOS < 17 sin decoder), archivo corrupto, memoria
                // insuficiente en dispositivos muy chicos. NO fallback a
                // subir el original sin comprimir — si no podemos procesarla,
                // no la subimos.
                throw new Error(
                    `No pudimos procesar la imagen. Prueba con un JPG o PNG. (${compErr?.message ?? 'error desconocido'})`
                );
            }
            // Extension fija .jpg porque normalizamos a image/jpeg via
            // fileType. El browser puede devolver el File con el nombre
            // original (foo.png) pero el content-type es jpeg.
            const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.jpg`;
            const filePath = `mascotas/${userId}/${fileName}`;
            const uploadRes = await supabase.storage
                .from(FOTOS_BUCKET)
                .upload(filePath, compressed, { contentType: 'image/jpeg' });
            return { uploadRes, filePath };
        })();

        const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(
                () => reject(new Error('La subida tardó más de 30 segundos. Verifica tu conexión.')),
                UPLOAD_TIMEOUT_MS
            );
        });

        const { uploadRes, filePath } = await Promise.race([compressAndUpload, timeoutPromise]);

        if (uploadRes.error) {
            console.error('[Mascotas] upload error:', uploadRes.error);
            return { error: uploadRes.error.message || 'No pudimos subir la foto.' };
        }
        const { data } = supabase.storage.from(FOTOS_BUCKET).getPublicUrl(filePath);
        return { url: data.publicUrl };
    } catch (err: any) {
        console.error('[Mascotas] upload exception:', err);
        return { error: err?.message || 'Error inesperado subiendo la foto.' };
    } finally {
        // Siempre limpiar el timeout gane quien gane la race. Sin esto el
        // setTimeout queda vivo hasta cumplir los 30s y despues arroja una
        // rejection que nadie captura -> unhandled promise rejection. N uploads
        // exitosos -> N rejections orfanas acumuladas -> el estado del SDK de
        // supabase-js puede envenenarse (mecanismo del bug "spinner eterno en
        // Nueva mascota tras Editar exitoso" reportado por Aldo).
        if (timeoutId !== null) clearTimeout(timeoutId);
    }
}

async function borrarFotoDeStorage(url: string): Promise<void> {
    const path = fotoPathFromUrl(url);
    if (!path) return;
    const { error } = await supabase.storage.from(FOTOS_BUCKET).remove([path]);
    if (error) console.warn('[Mascotas] delete storage error:', error);
}

// ────────────────────────────────────────────────────────────────────────────
// Tipos y helpers
// ────────────────────────────────────────────────────────────────────────────

type Tipo = 'perro' | 'gato';
type Sexo = 'macho' | 'hembra' | '';
type Tamano = 'pequeño' | 'mediano' | 'grande' | '';

interface Mascota {
    id: string;
    user_id: string;
    nombre: string;
    tipo: Tipo;
    raza: string | null;
    sexo: Sexo | null;
    fecha_nacimiento: string | null; // ISO date
    tamano: Tamano | null;
    descripcion: string | null;
    tiene_chip: boolean;
    chip_id: string | null;
    vacunas_al_dia: boolean;
    enfermedades: string | null;
    trato_especial: boolean;
    trato_especial_desc: string | null;
    foto_mascota: string | null;
    fotos_galeria: string[] | null;
    created_at: string;
}

function calcularEdad(fechaNacimiento: string | null): string | null {
    if (!fechaNacimiento) return null;
    const nac = new Date(fechaNacimiento);
    if (Number.isNaN(nac.getTime())) return null;
    const ahora = new Date();
    const anos = ahora.getFullYear() - nac.getFullYear();
    const mesDiff = ahora.getMonth() - nac.getMonth();
    const total = mesDiff < 0 || (mesDiff === 0 && ahora.getDate() < nac.getDate()) ? anos - 1 : anos;
    if (total < 0) return null;
    if (total === 0) {
        const meses = Math.max(0, (ahora.getFullYear() - nac.getFullYear()) * 12 + mesDiff);
        return `${meses} ${meses === 1 ? 'mes' : 'meses'}`;
    }
    return `${total} ${total === 1 ? 'año' : 'años'}`;
}

// ────────────────────────────────────────────────────────────────────────────
// Página
// ────────────────────────────────────────────────────────────────────────────

function MascotasPageContent() {
    const router = useRouter();
    const { user } = useUser();
    const [userId, setUserId] = useState<string | null>(null);
    const [mascotas, setMascotas] = useState<Mascota[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<Mascota | 'new' | null>(null);
    const [viewing, setViewing] = useState<Mascota | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [deletingLoading, setDeletingLoading] = useState(false);

    // returnTo opcional: si el tutor viene desde SolicitarAgendamientoModal
    // le mostramos un link para volver al servicio y no perder el flujo.
    const returnTo = typeof router.query.returnTo === 'string' ? router.query.returnTo : null;

    // Sprint pan-1 PR-3b (2026-09-11) — Fix del patrón buggy que
    // NotificationBell tenía. Antes: `useEffect(() => getSession()..., [])`
    // con race del auth resolution. Race lleva `userId=null` → fetchMascotas
    // no corre → tabla vacía indefinida aunque el user autenticado sí tenga
    // mascotas. Reemplazado por `useUser()` del contexto (fuente de verdad).
    // Deps `[user?.id]` re-corre cuando cambia (login post-guest, logout).
    useEffect(() => {
        if (user?.id) setUserId(user.id);
    }, [user?.id]);

    const fetchMascotas = useCallback(async (uid: string) => {
        setLoading(true);
        const { data, error } = await supabase
            .from('mascotas')
            .select('*')
            .eq('user_id', uid)
            .order('created_at', { ascending: true });
        if (error) {
            console.error('[Mascotas] fetch error:', error);
            toast.error('No pudimos cargar tus mascotas. Recarga la página.');
            setLoading(false);
            return;
        }
        setMascotas((data as Mascota[]) || []);
        setLoading(false);
    }, []);

    useEffect(() => {
        if (userId) fetchMascotas(userId);
    }, [userId, fetchMascotas]);

    const handleDelete = async () => {
        if (!deletingId) return;
        setDeletingLoading(true);
        try {
            const { error } = await supabase
                .from('mascotas')
                .delete()
                .eq('id', deletingId);
            if (error) throw error;
            setMascotas(prev => prev.filter(m => m.id !== deletingId));
            toast.success('Ficha eliminada');
            setDeletingId(null);
        } catch (err) {
            console.error('[Mascotas] delete error:', err);
            toast.error('No pudimos eliminar la ficha. Intenta de nuevo.');
        } finally {
            setDeletingLoading(false);
        }
    };

    const handleSaved = (mascota: Mascota, isNew: boolean) => {
        setMascotas(prev => isNew
            ? [...prev, mascota]
            : prev.map(m => (m.id === mascota.id ? mascota : m)));
        setEditing(null);
    };

    return (
        <>
            <Head>
                <title>Mis mascotas — Pawnecta</title>
            </Head>

            <div className="space-y-6">
                {returnTo && (
                    <Link
                        href={returnTo}
                        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-accent-600 transition-colors"
                    >
                        <ChevronLeft size={16} /> Volver al servicio
                    </Link>
                )}

                <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                            <PawPrint size={22} className="text-accent-600" />
                            Mis mascotas
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Estas fichas se muestran al proveedor cuando solicitas un servicio, para que tenga contexto sin preguntar.
                        </p>
                    </div>
                    {mascotas.length > 0 && (
                        <button
                            onClick={() => setEditing('new')}
                            className="inline-flex items-center gap-1.5 bg-accent-600 hover:bg-accent-700 text-white text-sm font-medium tracking-wide px-4 py-2 rounded-xl transition-colors"
                        >
                            <Plus size={16} /> Agregar mascota
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
                        <Loader2 size={32} className="animate-spin text-accent-600 mx-auto mb-3" />
                        <p className="text-sm text-slate-500">Cargando tus fichas…</p>
                    </div>
                ) : mascotas.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
                        <div className="w-16 h-16 bg-accent-50 text-accent-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <PawPrint size={32} />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">Todavía no tienes fichas creadas</h3>
                        <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                            Crea la ficha de tu mascota para que el proveedor tenga toda la info importante al recibir tu solicitud.
                        </p>
                        <button
                            onClick={() => setEditing('new')}
                            className="inline-flex items-center gap-1.5 bg-accent-600 hover:bg-accent-700 text-white text-sm font-medium tracking-wide px-5 py-2.5 rounded-xl transition-colors"
                        >
                            <Plus size={16} /> Agregar tu primera mascota
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {mascotas.map(m => (
                            <MascotaCard
                                key={m.id}
                                mascota={m}
                                onView={() => setViewing(m)}
                                onEdit={() => setEditing(m)}
                                onDelete={() => setDeletingId(m.id)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {viewing && (
                <MascotaViewModal
                    mascota={viewing}
                    onClose={() => setViewing(null)}
                    onEdit={() => {
                        // Handoff: cerrar view, abrir form. Un solo tick de React
                        // basta — el form monta con la mascota completa como prop.
                        setEditing(viewing);
                        setViewing(null);
                    }}
                />
            )}

            {editing && userId && (
                <MascotaFormModal
                    userId={userId}
                    mascota={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                    onSaved={handleSaved}
                />
            )}

            <ConfirmDialog
                open={deletingId !== null}
                title="Eliminar ficha"
                message="¿Estás seguro? Esta acción no se puede deshacer. Las solicitudes anteriores que tenían asociada esta ficha se conservan pero se desvinculan."
                confirmLabel={deletingLoading ? 'Eliminando…' : 'Eliminar'}
                cancelLabel="Cancelar"
                variant="danger"
                loading={deletingLoading}
                onConfirm={handleDelete}
                onCancel={() => setDeletingId(null)}
            />
        </>
    );
}

// ────────────────────────────────────────────────────────────────────────────
// Card de mascota
// ────────────────────────────────────────────────────────────────────────────

function MascotaCard({ mascota, onView, onEdit, onDelete }: {
    mascota: Mascota;
    onView: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const edad = calcularEdad(mascota.fecha_nacimiento);
    const Icon = mascota.tipo === 'gato' ? Cat : Dog;
    return (
        // Card completa clickeable -> abre la ficha read-only (misma vista que
        // ve el proveedor). Editar/eliminar cortan la propagacion para
        // preservar su accion original.
        <div
            role="button"
            tabIndex={0}
            onClick={onView}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onView(); } }}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col cursor-pointer hover:shadow-md hover:border-slate-300 transition-all focus:outline-none focus:ring-2 focus:ring-accent-600 focus:ring-offset-2"
        >
            {/* aspect-square: en grid de 3 columnas anchas el 4/5 daba imagenes
                ~540px y hacia caer la ficha (nombre + botones) fuera del
                viewport. El square es mas compacto y deja siempre visible el
                cuerpo de la card sin necesidad de scroll. object-cover center
                recorta al centro para mostrar el sujeto. Placeholder hereda el
                mismo contenedor -> grilla pareja con o sin foto.
                Img va `absolute inset-0` (fuera del flujo) para que su tamano
                intrinseco NO pueda estirar el wrapper. aspect-ratio en CSS es
                tamano PREFERIDO, no hard constraint — con img `w-full h-full`
                en el flujo y foto portrait, el wrapper se estiraba al ratio
                natural de la imagen (2:3, 3:4) y el square se rompia. Con
                position absolute, la img queda escalada al wrapper sin poder
                empujarlo. */}
            <div className="aspect-square bg-slate-100 relative">
                {mascota.foto_mascota ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                        src={mascota.foto_mascota}
                        alt={mascota.nombre}
                        className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                        <Icon size={64} />
                    </div>
                )}
            </div>
            <div className="p-4 flex-1 flex flex-col gap-2">
                <div>
                    <h3 className="font-semibold text-slate-900 text-base leading-tight">{mascota.nombre}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 capitalize">
                        {mascota.tipo}
                        {mascota.raza ? ` · ${mascota.raza}` : ''}
                        {edad ? ` · ${edad}` : ''}
                    </p>
                </div>
                {(mascota.enfermedades || mascota.trato_especial) && (
                    <p className="text-[11px] text-warning-700 bg-warning-50 border border-warning-100 rounded-lg px-2 py-1 leading-snug">
                        {mascota.trato_especial ? 'Trato especial' : ''}
                        {mascota.trato_especial && mascota.enfermedades ? ' · ' : ''}
                        {mascota.enfermedades ? 'Condiciones médicas' : ''}
                    </p>
                )}
                <div className="flex items-center gap-2 mt-auto pt-2">
                    <button
                        onClick={(e) => { e.stopPropagation(); onEdit(); }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-accent-700 bg-accent-50 hover:bg-accent-100 rounded-xl py-1.5 transition-colors"
                    >
                        <Edit size={14} /> Editar
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onDelete(); }}
                        aria-label="Eliminar ficha"
                        className="inline-flex items-center justify-center text-sm text-slate-500 hover:text-danger-600 hover:bg-danger-50 rounded-xl w-9 h-9 transition-colors"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>
        </div>
    );
}

// ────────────────────────────────────────────────────────────────────────────
// Modal read-only — muestra la ficha completa como la ve el proveedor.
// ────────────────────────────────────────────────────────────────────────────

function MascotaViewModal({ mascota, onClose, onEdit }: {
    mascota: Mascota;
    onClose: () => void;
    onEdit: () => void;
}) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label={`Ficha de ${mascota.nombre}`}
            style={{ paddingBottom: 'calc(1rem + var(--cookie-banner-h, 0px))' }}
        >
            {/* Sprint cb-mob-3 fix (2026-12-03) — respeta --cookie-banner-h. */}
            <div
                className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
                style={{ maxHeight: 'calc(90vh - var(--cookie-banner-h, 0px))' }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-5 border-b border-slate-200">
                    <h2 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                        <Eye size={18} className="text-accent-600" />
                        Ficha de {mascota.nombre}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar"
                        className="text-slate-500 hover:text-slate-600 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto">
                    {/* Hint: transparencia con el tutor. Esta es LITERALMENTE la
                        misma vista que ve el proveedor al recibir la solicitud. */}
                    <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-start gap-2">
                        <Eye size={14} className="text-slate-500 shrink-0 mt-0.5" />
                        <span>Esta es la ficha que ve el proveedor cuando solicitas un servicio.</span>
                    </div>

                    <FichaMascota mascota={mascota} showHeader={false} />
                </div>

                <div className="flex justify-end gap-2 p-5 border-t border-slate-200 bg-slate-50">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-white transition-colors"
                    >
                        Cerrar
                    </button>
                    <button
                        type="button"
                        onClick={onEdit}
                        className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-accent-600 hover:bg-accent-700 rounded-xl transition-colors"
                    >
                        <Edit size={14} /> Editar
                    </button>
                </div>
            </div>
        </div>
    );
}

// ────────────────────────────────────────────────────────────────────────────
// Form modal (crear/editar)
// ────────────────────────────────────────────────────────────────────────────

function MascotaFormModal({ userId, mascota, onClose, onSaved }: {
    userId: string;
    mascota: Mascota | null;
    onClose: () => void;
    onSaved: (m: Mascota, isNew: boolean) => void;
}) {
    const isNew = !mascota;
    const [nombre, setNombre] = useState(mascota?.nombre || '');
    const [tipo, setTipo] = useState<Tipo>(mascota?.tipo || 'perro');
    const [raza, setRaza] = useState(mascota?.raza || '');
    const [sexo, setSexo] = useState<Sexo>((mascota?.sexo as Sexo) || '');
    const [fechaNacimiento, setFechaNacimiento] = useState(mascota?.fecha_nacimiento || '');
    const [tamano, setTamano] = useState<Tamano>((mascota?.tamano as Tamano) || '');
    const [descripcion, setDescripcion] = useState(mascota?.descripcion || '');
    const [tieneChip, setTieneChip] = useState(mascota?.tiene_chip || false);
    const [chipId, setChipId] = useState(mascota?.chip_id || '');
    const [vacunasAlDia, setVacunasAlDia] = useState(mascota?.vacunas_al_dia || false);
    const [enfermedades, setEnfermedades] = useState(mascota?.enfermedades || '');
    const [tratoEspecial, setTratoEspecial] = useState(mascota?.trato_especial || false);
    const [tratoEspecialDesc, setTratoEspecialDesc] = useState(mascota?.trato_especial_desc || '');
    const [fotoMascota, setFotoMascota] = useState<string>(mascota?.foto_mascota || '');
    const [galeria, setGaleria] = useState<string[]>(mascota?.fotos_galeria || []);
    const [uploadingPrincipal, setUploadingPrincipal] = useState(false);
    const [uploadingGaleria, setUploadingGaleria] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    // Fix Abba: TODAS las eliminaciones de objetos del bucket se difieren a
    // save-success o cancel — no borramos eager on replace/remove porque si el
    // usuario cancela (o el save falla), la DB sigue apuntando a un objeto ya
    // borrado (imagen rota). Trackeamos:
    //   - initialFoto / initialGaleria: lo que habia en DB al abrir el modal.
    //   - uploadedThisSession: cada URL que subimos durante la sesion del modal.
    //     Todo lo que este aca y no aparezca en el state final al momento de
    //     save es orfano y hay que limpiarlo. Al cancel, todo lo de aca es
    //     orfano (nada se persistio).
    const initialFoto = mascota?.foto_mascota || '';
    const initialGaleria = mascota?.fotos_galeria || [];
    const [uploadedThisSession, setUploadedThisSession] = useState<string[]>([]);

    const handleUploadPrincipal = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        if (file.size > MAX_INPUT_SIZE_MB * 1024 * 1024) {
            toast.error(`La imagen supera ${MAX_INPUT_SIZE_MB} MB. Es un archivo inusualmente grande — prueba con una versión más chica.`);
            return;
        }
        setUploadingPrincipal(true);
        try {
            const res = await subirFotoAStorage(file, userId);
            if (res.error) {
                toast.error(res.error);
                return;
            }
            // Fix Abba: NO borramos la foto anterior aca. La limpieza va al
            // save-success (borrar initialFoto si no esta en el state final) o
            // al cancel (borrar todo uploadedThisSession, que son orfanos).
            setUploadedThisSession(prev => [...prev, res.url!]);
            setFotoMascota(res.url!);
        } catch (err: any) {
            console.error('[Mascotas] handleUploadPrincipal error:', err);
            toast.error(err?.message || 'Error inesperado al subir la foto.');
        } finally {
            setUploadingPrincipal(false);
        }
    };

    const handleRemovePrincipal = () => {
        // Solo limpia el state — el objeto del bucket lo borra el flow de
        // save/cancel segun corresponda (ver comentario en el state).
        setFotoMascota('');
    };

    const handleUploadGaleria = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (files.length === 0) return;
        if (galeria.length + files.length > MAX_GALERIA_MASCOTA) {
            toast.error(`Puedes tener máximo ${MAX_GALERIA_MASCOTA} fotos en la galería.`);
            return;
        }
        setUploadingGaleria(true);
        try {
            const nuevas: string[] = [];
            for (const file of files) {
                if (file.size > MAX_INPUT_SIZE_MB * 1024 * 1024) {
                    toast.error(`${file.name} supera ${MAX_INPUT_SIZE_MB} MB (archivo inusualmente grande).`);
                    continue;
                }
                const res = await subirFotoAStorage(file, userId);
                if (res.error) {
                    toast.error(`${file.name}: ${res.error}`);
                    continue;
                }
                nuevas.push(res.url!);
            }
            if (nuevas.length > 0) {
                setUploadedThisSession(prev => [...prev, ...nuevas]);
                setGaleria(prev => [...prev, ...nuevas]);
            }
        } catch (err: any) {
            console.error('[Mascotas] handleUploadGaleria error:', err);
            toast.error(err?.message || 'Error inesperado al subir las fotos.');
        } finally {
            setUploadingGaleria(false);
        }
    };

    const handleRemoveGaleria = (idx: number) => {
        // Solo limpia el state — el objeto del bucket lo borra el flow de
        // save/cancel segun corresponda.
        setGaleria(prev => prev.filter((_, i) => i !== idx));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');

        if (!nombre.trim()) {
            setErrorMsg('El nombre es obligatorio.');
            return;
        }
        if (tratoEspecial && !tratoEspecialDesc.trim()) {
            setErrorMsg('Cuéntanos en qué consiste el trato especial.');
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                user_id: userId,
                nombre: nombre.trim(),
                tipo,
                raza: raza.trim() || null,
                sexo: sexo || null,
                fecha_nacimiento: fechaNacimiento || null,
                tamano: tamano || null,
                descripcion: descripcion.trim() || null,
                tiene_chip: tieneChip,
                chip_id: tieneChip ? (chipId.trim() || null) : null,
                vacunas_al_dia: vacunasAlDia,
                enfermedades: enfermedades.trim() || null,
                trato_especial: tratoEspecial,
                trato_especial_desc: tratoEspecial ? (tratoEspecialDesc.trim() || null) : null,
                foto_mascota: fotoMascota || null,
                fotos_galeria: galeria.length > 0 ? galeria : null,
            };

            let saved: Mascota | null = null;
            if (isNew) {
                const { data, error } = await supabase
                    .from('mascotas')
                    .insert(payload)
                    .select()
                    .single();
                if (error) throw error;
                saved = data as Mascota;
            } else if (mascota) {
                const { data, error } = await supabase
                    .from('mascotas')
                    .update(payload)
                    .eq('id', mascota.id)
                    .select()
                    .single();
                if (error) throw error;
                saved = data as Mascota;
            }

            // Cleanup del bucket POST-SAVE (DB ya persistio los URLs finales):
            //   - initialFoto que no quedo como final -> orfano en bucket, borrar.
            //   - urls de initialGaleria que no quedaron en la galeria final -> borrar.
            //   - urls subidas durante la sesion que no quedaron en el state final
            //     (reemplazos intermedios) -> borrar.
            // Fire-and-forget: si algun delete falla no bloqueamos el guardado.
            const finalUrls = new Set<string>([fotoMascota, ...galeria].filter(Boolean));
            const toDelete: string[] = [];
            if (initialFoto && !finalUrls.has(initialFoto)) toDelete.push(initialFoto);
            for (const url of initialGaleria) {
                if (url && !finalUrls.has(url)) toDelete.push(url);
            }
            for (const url of uploadedThisSession) {
                if (!finalUrls.has(url)) toDelete.push(url);
            }
            for (const url of toDelete) {
                borrarFotoDeStorage(url).catch(err => console.warn('[Mascotas] post-save cleanup falló:', err));
            }

            if (saved) {
                onSaved(saved, isNew);
                toast.success(`${nombre.trim()} ${isNew ? 'guardado' : 'actualizado'}`);
            }
        } catch (err: any) {
            console.error('[Mascotas] save error:', err);
            setErrorMsg(err.message || 'No pudimos guardar la ficha. Intenta de nuevo.');
        } finally {
            setSubmitting(false);
        }
    };

    // Cancel/close: todos los URLs subidos en esta sesion son orfanos (nada se
    // persistio en DB), asi que los limpiamos del bucket. initialFoto y
    // initialGaleria se preservan intactos — la DB sigue apuntando a ellos.
    const handleCancel = () => {
        for (const url of uploadedThisSession) {
            borrarFotoDeStorage(url).catch(err => console.warn('[Mascotas] cancel cleanup falló:', err));
        }
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200"
            style={{ paddingBottom: 'calc(1rem + var(--cookie-banner-h, 0px))' }}
        >
            {/* Sprint cb-mob-3 fix (2026-12-03) — respeta --cookie-banner-h. */}
            <div
                className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
                style={{ maxHeight: 'calc(90vh - var(--cookie-banner-h, 0px))' }}
            >
                <div className="flex items-center justify-between p-5 border-b border-slate-200">
                    <h2 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                        <PawPrint size={18} className="text-accent-600" />
                        {isNew ? 'Nueva mascota' : `Editar ${mascota?.nombre}`}
                    </h2>
                    <button
                        type="button"
                        onClick={handleCancel}
                        disabled={submitting}
                        aria-label="Cerrar"
                        className="text-slate-500 hover:text-slate-600 transition-colors disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form id="mascota-form" onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
                    {/* Fotos: principal + galeria (hasta 6). Upload al bucket
                        `servicios-fotos` bajo `mascotas/{user_id}/…`, con
                        preview inmediato y cleanup del bucket al remover. */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Foto principal</label>
                        <div className="flex items-start gap-3">
                            {fotoMascota ? (
                                <div className="relative w-24 h-24">
                                    {/* Con foto: el label envuelve la imagen -> click en la
                                        imagen abre el picker (reemplazo). La X captura su
                                        propio click con stopPropagation para no gatillar el
                                        picker al querer solo quitar la foto. */}
                                    <label
                                        className="block w-full h-full cursor-pointer group"
                                        aria-label="Reemplazar foto principal"
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={fotoMascota}
                                            alt={nombre || 'Foto mascota'}
                                            className="w-full h-full rounded-xl object-cover border border-slate-200 group-hover:opacity-90 transition-opacity"
                                        />
                                        <div className="absolute inset-0 rounded-xl bg-slate-900/0 group-hover:bg-slate-900/25 flex items-center justify-center transition-colors">
                                            <span className="opacity-0 group-hover:opacity-100 text-white text-xs font-medium bg-slate-900/60 px-2 py-1 rounded-md transition-opacity">
                                                {uploadingPrincipal ? 'Subiendo…' : 'Cambiar'}
                                            </span>
                                        </div>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleUploadPrincipal}
                                            disabled={uploadingPrincipal}
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRemovePrincipal(); }}
                                        aria-label="Quitar foto principal"
                                        className="absolute -top-2 -right-2 bg-white border border-slate-200 rounded-full w-6 h-6 flex items-center justify-center text-slate-500 hover:text-danger-600 hover:border-danger-200 transition-colors shadow-sm z-10"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            ) : (
                                /* Sin foto: el slot punteado ES el boton (mismo patron que
                                    el slot "+" de galeria). Click en cualquier parte abre
                                    el file picker. */
                                <label className="w-24 h-24 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-accent-400 flex items-center justify-center cursor-pointer transition-colors text-slate-500 hover:text-accent-600 shrink-0">
                                    {uploadingPrincipal ? <Loader2 size={24} className="animate-spin" /> : <Camera size={24} />}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={handleUploadPrincipal}
                                        disabled={uploadingPrincipal}
                                    />
                                </label>
                            )}
                            <div className="flex-1 min-w-0 pt-1">
                                <p className="text-xs text-slate-500">
                                    {fotoMascota ? 'Toca la imagen para reemplazarla, o la X para quitarla.' : 'Toca el recuadro para subir una foto.'}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">JPG o PNG. Se comprime automáticamente al subir.</p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-sm font-medium text-slate-700">Galería (opcional)</label>
                            <span className="text-xs text-slate-500">{galeria.length}/{MAX_GALERIA_MASCOTA}</span>
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                            {galeria.map((url, i) => (
                                <div key={url} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 group">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={url} alt={`Galería ${i + 1}`} className="absolute inset-0 w-full h-full object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveGaleria(i)}
                                        aria-label={`Quitar foto ${i + 1}`}
                                        className="absolute top-1 right-1 bg-white/90 hover:bg-white border border-slate-200 rounded-full w-5 h-5 flex items-center justify-center text-slate-500 hover:text-danger-600 transition-colors opacity-80 group-hover:opacity-100"
                                    >
                                        <X size={10} />
                                    </button>
                                </div>
                            ))}
                            {galeria.length < MAX_GALERIA_MASCOTA && (
                                <label className="aspect-square rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-accent-400 flex items-center justify-center cursor-pointer transition-colors text-slate-500 hover:text-accent-600">
                                    {uploadingGaleria ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="hidden"
                                        onChange={handleUploadGaleria}
                                        disabled={uploadingGaleria}
                                    />
                                </label>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1.5">Fotos extra para que el proveedor conozca a tu mascota. Se comprimen automáticamente al subir.</p>
                    </div>
                    <div className="border-t border-slate-100 pt-4" />


                    {/* Nombre + Tipo */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="m-nombre" className="block text-sm font-medium text-slate-700 mb-1.5">Nombre <span className="text-danger-500">*</span></label>
                            <input
                                id="m-nombre"
                                type="text"
                                value={nombre}
                                onChange={e => setNombre(e.target.value.slice(0, 60))}
                                maxLength={60}
                                required
                                className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors"
                            />
                        </div>
                        <div>
                            <label htmlFor="m-tipo" className="block text-sm font-medium text-slate-700 mb-1.5">Tipo <span className="text-danger-500">*</span></label>
                            <select
                                id="m-tipo"
                                value={tipo}
                                onChange={e => setTipo(e.target.value as Tipo)}
                                className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors"
                            >
                                <option value="perro">Perro</option>
                                <option value="gato">Gato</option>
                            </select>
                        </div>
                    </div>

                    {/* Raza + Sexo */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="m-raza" className="block text-sm font-medium text-slate-700 mb-1.5">Raza (opcional)</label>
                            <input
                                id="m-raza"
                                type="text"
                                value={raza}
                                onChange={e => setRaza(e.target.value.slice(0, 60))}
                                maxLength={60}
                                placeholder="Ej: Beagle, Mestizo"
                                className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors"
                            />
                        </div>
                        <div>
                            <label htmlFor="m-sexo" className="block text-sm font-medium text-slate-700 mb-1.5">Sexo (opcional)</label>
                            <select
                                id="m-sexo"
                                value={sexo}
                                onChange={e => setSexo(e.target.value as Sexo)}
                                className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors"
                            >
                                <option value="">Sin especificar</option>
                                <option value="macho">Macho</option>
                                <option value="hembra">Hembra</option>
                            </select>
                        </div>
                    </div>

                    {/* Fecha nacimiento + Tamaño */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="m-fecha" className="block text-sm font-medium text-slate-700 mb-1.5">Fecha de nacimiento (opcional)</label>
                            <input
                                id="m-fecha"
                                type="date"
                                value={fechaNacimiento}
                                onChange={e => setFechaNacimiento(e.target.value)}
                                max={new Date().toISOString().slice(0, 10)}
                                className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors"
                            />
                            <p className="text-xs text-slate-500 mt-1">La edad se calcula automáticamente.</p>
                        </div>
                        <div>
                            <label htmlFor="m-tamano" className="block text-sm font-medium text-slate-700 mb-1.5">Tamaño (opcional)</label>
                            <select
                                id="m-tamano"
                                value={tamano}
                                onChange={e => setTamano(e.target.value as Tamano)}
                                className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors"
                            >
                                <option value="">Sin especificar</option>
                                <option value="pequeño">Pequeño</option>
                                <option value="mediano">Mediano</option>
                                <option value="grande">Grande</option>
                            </select>
                        </div>
                    </div>

                    {/* Descripción */}
                    <div>
                        <label htmlFor="m-descripcion" className="block text-sm font-medium text-slate-700 mb-1.5">Descripción (opcional)</label>
                        <textarea
                            id="m-descripcion"
                            value={descripcion}
                            onChange={e => setDescripcion(e.target.value.slice(0, 300))}
                            maxLength={300}
                            rows={2}
                            placeholder="Personalidad, gustos, cómo se comporta con extraños."
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors resize-none"
                        />
                        <p className="text-xs text-slate-500 mt-1 text-right">{descripcion.length} / 300</p>
                    </div>

                    {/* Salud: chip + vacunas */}
                    <div className="grid grid-cols-2 gap-3">
                        <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 cursor-pointer hover:bg-white transition-colors">
                            <input
                                type="checkbox"
                                checked={tieneChip}
                                onChange={e => setTieneChip(e.target.checked)}
                                className="accent-[#16A34A]"
                            />
                            <span className="text-sm text-slate-700">Tiene chip</span>
                        </label>
                        <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 cursor-pointer hover:bg-white transition-colors">
                            <input
                                type="checkbox"
                                checked={vacunasAlDia}
                                onChange={e => setVacunasAlDia(e.target.checked)}
                                className="accent-[#16A34A]"
                            />
                            <span className="text-sm text-slate-700">Vacunas al día</span>
                        </label>
                    </div>

                    {tieneChip && (
                        <div>
                            <label htmlFor="m-chip" className="block text-sm font-medium text-slate-700 mb-1.5">Número de chip (opcional)</label>
                            <input
                                id="m-chip"
                                type="text"
                                value={chipId}
                                onChange={e => setChipId(e.target.value.slice(0, 30))}
                                maxLength={30}
                                placeholder="Ej: 981020001234567"
                                className="w-full h-11 px-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors font-mono"
                            />
                        </div>
                    )}

                    {/* Condiciones médicas */}
                    <div>
                        <label htmlFor="m-enfermedades" className="block text-sm font-medium text-slate-700 mb-1.5">Condiciones médicas (opcional)</label>
                        <textarea
                            id="m-enfermedades"
                            value={enfermedades}
                            onChange={e => setEnfermedades(e.target.value.slice(0, 300))}
                            maxLength={300}
                            rows={2}
                            placeholder="Alergias, medicación, condiciones crónicas."
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors resize-none"
                        />
                        <p className="text-xs text-slate-500 mt-1 text-right">{enfermedades.length} / 300</p>
                    </div>

                    {/* Trato especial */}
                    <div>
                        <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 cursor-pointer hover:bg-white transition-colors">
                            <input
                                type="checkbox"
                                checked={tratoEspecial}
                                onChange={e => setTratoEspecial(e.target.checked)}
                                className="accent-[#16A34A]"
                            />
                            <span className="text-sm text-slate-700">Requiere trato especial</span>
                        </label>
                        {tratoEspecial && (
                            <textarea
                                value={tratoEspecialDesc}
                                onChange={e => setTratoEspecialDesc(e.target.value.slice(0, 300))}
                                maxLength={300}
                                rows={2}
                                placeholder="¿En qué consiste el trato especial? (ansiedad, miedo a ruidos, etc.)"
                                className="mt-2 w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors resize-none"
                            />
                        )}
                    </div>

                    {errorMsg && (
                        <div role="alert" aria-live="polite" className="p-3 bg-danger-50 border border-danger-100 rounded-lg text-sm text-danger-700">
                            {errorMsg}
                        </div>
                    )}
                </form>

                <div className="flex justify-end gap-2 p-5 border-t border-slate-200 bg-slate-50">
                    <button
                        type="button"
                        onClick={handleCancel}
                        disabled={submitting}
                        className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-white transition-colors disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        form="mascota-form"
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-accent-600 hover:bg-accent-700 rounded-xl transition-colors disabled:opacity-50"
                    >
                        {submitting && <Loader2 size={14} className="animate-spin" />}
                        {isNew ? 'Crear ficha' : 'Guardar cambios'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ────────────────────────────────────────────────────────────────────────────
// Export con RoleGuard + ClientLayout (mismo patrón que pages/usuario.tsx)
// ────────────────────────────────────────────────────────────────────────────

export default function MisMascotasPage() {
    // Sprint pan-1 PR-3b (2026-09-11) — Fix del mismo patrón buggy que
    // NotificationBell tenía: `useEffect(() => supabase.auth.getSession()...,
    // [])` con race del auth resolution. Antes: si el mount ocurría con
    // sesión aún cargando, `session === null` → `router.push('/login')`
    // → user autenticado redirigido incorrectamente al login. Ahora
    // consumimos el user del UserContext (fuente de verdad global,
    // reactivo). RoleGuard con `requiredRole="usuario"` ya maneja el
    // redirect si el user NO está autenticado tras hidratación —
    // eliminamos el redirect propio para no duplicar lógica ni causar
    // race con el guard.
    const { user } = useUser();

    return (
        <RoleGuard requiredRole="usuario">
            {/* NO pasamos `title` al ClientLayout: el default "Panel Usuario — Pawnecta"
                dispara el ternario del layout (title !== default ? title : null) y
                oculta el h1 duplicado. El h1 visual + document title los maneja el
                page content (Head con "Mis mascotas — Pawnecta" gana por deepest Head
                merge de Next.js). */}
            <ClientLayout userId={user?.id ?? null}>
                <MascotasPageContent />
            </ClientLayout>
        </RoleGuard>
    );
}
