import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import * as Sentry from '@sentry/nextjs';
import { supabase } from '../../lib/supabaseClient';
import { useUser } from '../../contexts/UserContext';
import { getProxyImageUrl } from '../../lib/utils';
import { useScrollToTopOnTabChange } from '../../lib/hooks/useScrollToTopOnTabChange';
import { trackEvent } from '../../lib/gtag';
import { useProveedorStats } from '../../lib/useProveedorStats';
import { runReadQuery } from '../../lib/supabaseReadQuery';
import RoleGuard from '../../components/Shared/RoleGuard';
import ServiceFormModal from '../../components/Proveedor/ServiceFormModal';
import PrimerServicioWizard from '../../components/Proveedor/PrimerServicioWizard';
import PrimerServicioCTA from '../../components/Proveedor/PrimerServicioCTA';
// Sprint prim-serv-b B2 (2026-12-05) — FotoRecordatorioBanner removido:
// su CTA se integró como ítem clicable dentro del checklist "Mejora tu
// ficha" (upload inline via fotoPerfilInputRef). Archivo del componente
// queda sin usos; puede eliminarse en limpieza posterior.
// import FotoRecordatorioBanner from '../../components/Proveedor/FotoRecordatorioBanner';
import ShareButtons from '../../components/Share/ShareButtons';
import { getCanonicalUrl } from '../../lib/shareUrl';
import { prefetchCategorias } from '../../lib/catalogoCategorias';
import VerificationGateModal from '../../components/Proveedor/VerificationGateModal';
import ConversationList from '../../components/Chat/ConversationList';
import MessageThread from '../../components/Chat/MessageThread';
import ReviewSummary from '../../components/Service/ReviewSummary';
import EvaluacionesTab from '../../components/Proveedor/EvaluacionesTab';
import CertificacionesSection from '../../components/Proveedor/CertificacionesSection';
import { EstadoError, EstadoErrorCompacto } from '../../components/Shared/EstadoError';
import ConfirmDialog from '../../components/Shared/ConfirmDialog';
import UserInitialsAvatar from '../../components/Shared/UserInitialsAvatar';
import dynamic from 'next/dynamic';
// LocationPicker carga Leaflet, que rompe en SSR — next/dynamic({ ssr: false })
// sigue el mismo patron de CaregiverMap en /explorar.
const LocationPicker = dynamic(() => import('../../components/Shared/LocationPicker'), {
    ssr: false,
    loading: () => (
        <div className="h-[280px] w-full rounded-xl bg-slate-100 flex items-center justify-center">
            <p className="text-slate-500 text-sm">Cargando mapa...</p>
        </div>
    ),
});
import { formatFechaPreferida, formatFechaCorta, formatRangoNoches, formatPuntualConDuracion } from '../../lib/formatFecha';
import FichaMascota from '../../components/Mascota/FichaMascota';
import { MODALIDAD_LABELS, type ModalidadCuidado } from '../../lib/categoriaTemporal';
import { formatDireccionLinea } from '../../lib/formatDireccion';
import { revalidateServicio, revalidateProveedor } from '../../lib/revalidate';
import { toast } from 'sonner';
import { validateRut, formatRut } from '../../lib/rutValidation';
import { normalizeUrl, normalizeChileanPhone, normalizeInstagram, normalizeFacebook, normalizeTiktok, normalizeYoutube } from '../../lib/validators';
import { COMUNAS_CHILE, filtrarComunasPorTermino } from '../../lib/comunas';
import { IDIOMAS_DISPONIBLES } from '../../lib/idiomas';
import type { PoliticaCancelacion } from '../../types';
import Link from 'next/link';
import {
    Clock, AlertTriangle, Briefcase, User as UserIcon, Shield, ShieldCheck, ShieldX,
    Star, MessageSquare, BarChart, Edit, Trash2, Eye, Camera,
    Image as ImageIcon, Loader2, CheckCircle, XCircle, CheckCircle2, Circle, Upload, ExternalLink, X,
    Home, Sun, PawPrint, Scissors, Truck, Stethoscope, Dumbbell, MapPin, Calendar,
    Palette, Flower2, BrainCircuit,
    ChevronDown,
    type LucideIcon
} from 'lucide-react';

// Map slug → componente Lucide. Misma estetica que SidebarFiltros y
// ServiceDetailView. Reemplaza el render anterior `{servicio.categoria?.icono}`
// que leakeaba el nombre del icono guardado en BD ("camera", "scissors")
// como texto literal en la badge de la card.
// Sprint fix-cat-reg (2026-12-04) — agregado etologia + retratos +
// servicios-funerarios para que el icono en la badge de la card refleje
// la categoría real cuando el proveedor tiene uno de los 3 slugs nuevos.
// Fallback `Briefcase` en el call site cubre categorías no mapeadas.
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
    // Aliases backwards-compat para servicios legacy con slug viejo.
    hospedaje: Home,
    domicilio: MapPin,
};

type TabType = 'servicios' | 'perfil' | 'evaluaciones' | 'mensajes' | 'estadisticas' | 'solicitudes';

// Sub-tabs dentro de Mi Perfil. Refactor a 5 pestanas — el form sigue
// siendo uno solo con un unico saveProfile; las tabs solo dividen UI.
type PerfilTabType = 'identidad' | 'informacion' | 'credenciales' | 'galeria' | 'operacion';

const PERFIL_TABS: { id: PerfilTabType; label: string }[] = [
    { id: 'identidad', label: 'Identidad' },
    { id: 'informacion', label: 'Información' },
    { id: 'credenciales', label: 'Credenciales' },
    { id: 'galeria', label: 'Galería y presencia' },
    { id: 'operacion', label: 'Operación' },
];

const PERFIL_TAB_IDS: PerfilTabType[] = ['identidad', 'informacion', 'credenciales', 'galeria', 'operacion'];

// URL param para el sub-tab. Usamos `seccion` (no `tab`) para no chocar
// con el `?tab=` ya existente del top-level (servicios/perfil/...).
// Deep-link al sub-tab requiere `?tab=perfil&seccion=identidad`.
const PERFIL_QUERY_PARAM = 'seccion';

/** Convert a relative storage path to a full public URL */
function toServicePhotoUrl(path: string | null | undefined): string | null {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
    if (!base) return null;
    const KNOWN_BUCKETS = ['avatars', 'servicios-fotos', 'documents'];
    const bucket = KNOWN_BUCKETS.find(b => path.startsWith(b + '/'));
    if (bucket) {
        return `${base}/storage/v1/object/public/${path}`;
    }
    return `${base}/storage/v1/object/public/servicios-fotos/${path}`;
}

export default function ProveedorDashboard() {
    const router = useRouter();
    const { user, isLoading: userLoading, softReset, proveedorRow, refreshProveedorRow } = useUser();
    const [proveedor, setProveedor] = useState<any>(null);
    const [statusLoading, setStatusLoading] = useState(true);

    const [activeTab, setActiveTab] = useState<TabType>('servicios');
    // Sprint d-ui-paneles SCROLL-TAB (2026-09-15) — scroll al top al cambiar
    // de tab (mismo patrón que /admin).
    useScrollToTopOnTabChange(activeTab);

    // Sub-tab activo dentro de Mi Perfil. Default 'identidad' segun spec.
    const [perfilTab, setPerfilTab] = useState<PerfilTabType>('identidad');
    // Set de tabs con errores de validacion tras intentar guardar. Se
    // recalcula cada saveProfile — vacio = sin errores, no bloquea
    // navegacion entre tabs (spec).
    const [perfilTabErrors, setPerfilTabErrors] = useState<Set<PerfilTabType>>(new Set());
    // Dirty = hay cambios sin guardar. Disparada por effect que compara
    // snapshot actual del payload contra baseline post-hidratacion.
    const [perfilDirty, setPerfilDirty] = useState(false);

    // Modals
    const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
    // Sprint prim-serv-b (2026-12-04) — wizard corto para servicio NUEVO.
    // ServiceFormModal queda para edición ("Agregar más detalles").
    const [isPrimerServicioOpen, setIsPrimerServicioOpen] = useState(false);
    const [editingServiceId, setEditingServiceId] = useState<string | null>(null);

    // Indicador de completitud del perfil: colapsado por default, descartable
    // via X. La preferencia de descarte se persiste en localStorage por user
    // (mismo patron que el welcome banner de DashboardContent). Reaparece si
    // el user llega a 100% y luego baja (edge: borra un campo) — comparamos
    // el score guardado al descartar vs el score actual.
    //
    // Sprint prim-serv-b B2 (2026-12-05) — tras publicar el primer servicio,
    // el checklist se despliega automáticamente una vez. Después queda
    // controlado por el user (click al header colapsa/expande).
    const [completitudExpanded, setCompletitudExpanded] = useState(false);
    const [completitudAutoExpandedOnce, setCompletitudAutoExpandedOnce] = useState(false);
    const [completitudDismissedAtScore, setCompletitudDismissedAtScore] = useState<number | null>(null);
    useEffect(() => {
        if (!user?.id || typeof window === 'undefined') return;
        const raw = window.localStorage.getItem(`pawnecta_completitud_dismissed_${user.id}`);
        if (raw) {
            const parsed = Number.parseInt(raw, 10);
            if (Number.isFinite(parsed)) setCompletitudDismissedAtScore(parsed);
        }
        // Flag per-user de "ya se auto-desplegó una vez" — persistente
        // cross-session para evitar que al refrescar la página vuelva a
        // abrirse solo.
        const autoRaw = window.localStorage.getItem(`pawnecta_completitud_autoexpand_${user.id}`);
        if (autoRaw === '1') setCompletitudAutoExpandedOnce(true);
    }, [user?.id]);

    // Sprint prim-serv-b B2 (2026-12-05) — input hidden + handler inline para
    // "Agregar foto de perfil" directamente desde el ítem del checklist
    // (reemplaza al FotoRecordatorioBanner suelto, evita dos llamados a la
    // acción compitiendo). Replica la lógica del banner viejo.
    const fotoPerfilInputRef = useRef<HTMLInputElement>(null);
    const [fotoPerfilSubiendo, setFotoPerfilSubiendo] = useState(false);
    const [fotoPerfilError, setFotoPerfilError] = useState<string | null>(null);
    const FOTO_MAX_BYTES = 10 * 1024 * 1024;
    const FOTO_FORMATOS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
    const handleFotoPerfilChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user?.id) return;
        if (file.size > FOTO_MAX_BYTES) {
            trackEvent('foto_error_subida', { reason: 'tamano_excedido' });
            setFotoPerfilError('La imagen pesa más de 10 MB. Elige una más liviana o toma una nueva.');
            return;
        }
        if (!FOTO_FORMATOS.includes(file.type.toLowerCase())) {
            trackEvent('foto_error_subida', { reason: 'formato_invalido' });
            setFotoPerfilError('Formato no aceptado. Usa JPG, PNG, WEBP o HEIC.');
            return;
        }
        setFotoPerfilSubiendo(true);
        setFotoPerfilError(null);
        try {
            const fileExt = file.name.split('.').pop() || 'jpg';
            const filePath = `${user.id}/avatar.${fileExt}`;
            const { error: uploadError } = await supabase.storage
                .from('avatars').upload(filePath, file, { upsert: true });
            if (uploadError) throw uploadError;
            const { data: publicData } = supabase.storage.from('avatars').getPublicUrl(filePath);
            const url = `${publicData.publicUrl}?t=${Date.now()}`;
            const { error: updateError } = await supabase
                .from('proveedores').update({ foto_perfil: url }).eq('auth_user_id', user.id);
            if (updateError) throw updateError;
            trackEvent('foto_subida', { tamano_bytes: file.size, formato: file.type });
            setFotoPerfil(url);
            setFotoPerfilSubiendo(false);
        } catch (err) {
            const msg = String((err as Error)?.message || err || '').toLowerCase();
            const reason = (msg.includes('network') || msg.includes('fetch') || msg.includes('econnreset')) ? 'network' : 'other';
            trackEvent('foto_error_subida', { reason });
            setFotoPerfilError(reason === 'network'
                ? 'No pudimos subir la imagen. Revisa tu conexión e inténtalo de nuevo.'
                : 'No pudimos subir la imagen. Intenta con otra foto.');
            setFotoPerfilSubiendo(false);
        }
    };

    // Tab Data
    const [servicios, setServicios] = useState<any[]>([]);
    const [evaluaciones, setEvaluaciones] = useState<any[]>([]);

    // Sprint prim-serv-b B2 (2026-12-05) — tras publicar el primer servicio,
    // abrir el checklist "Mejora tu ficha" automáticamente UNA SOLA vez.
    // Se persiste el flag en localStorage por user para que al refrescar
    // la página no se vuelva a auto-abrir. El user puede colapsarlo manual
    // haciendo clic en el header.
    useEffect(() => {
        if (!user?.id || typeof window === 'undefined') return;
        if (completitudAutoExpandedOnce) return;
        if (servicios.length < 1) return;
        setCompletitudExpanded(true);
        setCompletitudAutoExpandedOnce(true);
        window.localStorage.setItem(`pawnecta_completitud_autoexpand_${user.id}`, '1');
    }, [user?.id, servicios.length, completitudAutoExpandedOnce]);

    // Sprint tipo-b lote 1 (2026-09-09) — error state por tab para distinguir
    // "0 items" real de "no pude cargar". Cada loadTabData branch setea su
    // error correspondiente antes de setServicios/setEvaluaciones([]).
    const [serviciosError, setServiciosError] = useState<string | null>(null);
    const [evaluacionesError, setEvaluacionesError] = useState<string | null>(null);
    // Sprint 3 agendamiento — solicitudes recibidas por el proveedor.
    // Joins inline: usuario_buscador (tutor) y servicio publicado (titulo).
    // Se carga al hidratar el proveedor (no diferido al click del tab) para
    // poder mostrar el badge de pendientes en el label del tab sin esperar.
    const [solicitudes, setSolicitudes] = useState<any[]>([]);
    const [solicitudActionId, setSolicitudActionId] = useState<string | null>(null);
    const [solicitudNotas, setSolicitudNotas] = useState<Record<string, string>>({});
    // F1 agenda — cancelacion de confirmadas por el proveedor. cancelandoId
    // marca cual reserva tiene el mini-form de "motivo de cancelacion" abierto
    // (uno a la vez). motivoCancelacion holds el texto por reserva mientras
    // se tipea. Nota obligatoria — el CHECK de BD la exige y el submit
    // client-side la valida antes de mandar.
    const [cancelandoId, setCancelandoId] = useState<string | null>(null);
    const [motivoCancelacion, setMotivoCancelacion] = useState<Record<string, string>>({});

    // Stats via shared hook — uses proveedor.id once loaded
    const { stats, error: statsError, refetch: fetchStats } = useProveedorStats(
        proveedor?.id || '',
        proveedor?.auth_user_id || ''
    );

    // Chat Data
    const [selectedChatId, setSelectedChatId] = useState<string | null>(null);

    // Profile Edit State
    const [bio, setBio] = useState('');
    const [galeria, setGaleria] = useState<string[]>([]);
    const [uploadingGaleria, setUploadingGaleria] = useState(false);
    const [comuna, setComuna] = useState('');
    const [comunaOpen, setComunaOpen] = useState(false);
    // Pin de ubicacion (Sprint 3B). null/null = sin pin → ficha publica cae al
    // centroide de la comuna. Al guardar se redondea a 3 decimales (~111m) en
    // saveProfile para no exponer precision de calle.
    const [lat, setLat] = useState<number | null>(null);
    const [lng, setLng] = useState<number | null>(null);
    const [whatsapp, setWhatsapp] = useState('');
    const [telefono, setTelefono] = useState('');
    const [emailPublico, setEmailPublico] = useState('');
    const [mostrarWhatsapp, setMostrarWhatsapp] = useState(true);
    const [mostrarTelefono, setMostrarTelefono] = useState(false);
    const [mostrarEmail, setMostrarEmail] = useState(false);
    const [fotoPerfil, setFotoPerfil] = useState('');
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);

    // Nuevos campos Perfil-01 (Empresa)
    const [tipoEntidad, setTipoEntidad] = useState<'persona_natural' | 'empresa'>('persona_natural');
    const [razonSocial, setRazonSocial] = useState('');
    const [rutEmpresa, setRutEmpresa] = useState('');
    const [nombreFantasia, setNombreFantasia] = useState('');
    const [giro, setGiro] = useState('');

    // Persona natural
    const [genero, setGenero] = useState('');
    const [ocupacion, setOcupacion] = useState('');
    const [nombrePublico, setNombrePublico] = useState('');

    // Nuevos campos Perfil-02 (Credenciales)
    const [aniosExperiencia, setAniosExperiencia] = useState<string>('');
    const [certificaciones, setCertificaciones] = useState('');
    const [sitioWeb, setSitioWeb] = useState('');
    const [instagram, setInstagram] = useState('');
    const [primeraAyuda, setPrimeraAyuda] = useState(false);

    // Eje B — perfil completo (columnas ya existen en BD).
    const [facebook, setFacebook] = useState('');
    const [tiktok, setTiktok] = useState('');
    const [youtube, setYoutube] = useState('');
    const [idiomas, setIdiomas] = useState<string[]>([]);
    const [politicaCancelacion, setPoliticaCancelacion] = useState<PoliticaCancelacion | ''>('');
    const [politicaCancelacionNota, setPoliticaCancelacionNota] = useState('');

    // P12 - Verificación de identidad
    const [verificacionEstado, setVerificacionEstado] = useState<'sin_enviar' | 'pendiente' | 'aprobado' | 'rechazado'>('sin_enviar');
    const [verificacionNota, setVerificacionNota] = useState<string | null>(null);
    const [rutInput, setRutInput] = useState('');
    const [rutInputError, setRutInputError] = useState('');
    const [carnetFile, setCarnetFile] = useState<File | null>(null);
    const [carnetPreview, setCarnetPreview] = useState<string | null>(null);
    const [carnetDorsoFile, setCarnetDorsoFile] = useState<File | null>(null);
    const [carnetDorsoPreview, setCarnetDorsoPreview] = useState<string | null>(null);
    const [uploadingCarnet, setUploadingCarnet] = useState(false);
    const [showVerificationGate, setShowVerificationGate] = useState(false);
    // Sprint email-landing hotfix (2026-08-25) — Marker sync que dice
    // "esta sesión de página ya sirvió el CTA ?abrirServicio=1 del
    // email-landing". Sobrevive re-renders pero no remount. Consumido
    // por el useEffect consolidado que orquesta abrirServicio vs
    // VerificationGateModal auto-abrir. Ver comentario ampliado en el
    // useEffect L~251.
    const servedAbrirServicioRef = useRef(false);

    // Sprint panel-prov-fixes (2026-08-27) — prefetch fire-and-forget del
    // catálogo de categorías al mount del panel. Puebla el cache
    // module-level de `lib/catalogoCategorias.ts` antes de que el
    // proveedor abra el ServiceFormModal por primera vez → dropdown de
    // Categoría pobla instantáneo, cero race del primer render con
    // categorias=[]. Combinado con el loading/error state del propio
    // select (fallback si el prefetch falló o no resolvió a tiempo),
    // cubre los dos casos: mayoría de aperturas via cache warm + edge
    // case del user que abre el modal en el mismo tick del mount.
    useEffect(() => {
        prefetchCategorias();
    }, []);

    // Sprint badge-f1 (2026-08-18) — verificación pasa de bloqueante a
    // opcional con badge. `handlePublishClick` ya no gatea por
    // verificacion_estado; el badge es puro incentivo (Q7 diseño).
    // El modal sigue disponible como invitación descartable, disparado
    // desde el botón "Verificar identidad" del sidebar (ver
    // sidebarVerificacionBadge más abajo) y auto-abierto una sola vez
    // por sesión-nueva vía localStorage marker cuando 'sin_enviar'.
    // Ver CLAUDE.md > "Ejes independientes: estado vs verificacion_estado".
    const handlePublishClick = () => {
        // Sprint prim-serv-b (2026-12-04) — click en "Publicar primer servicio"
        // o "Publicar nuevo servicio" abre el wizard corto. ServiceFormModal
        // queda reservado para edición ("Agregar más detalles").
        setEditingServiceId(null);
        setIsPrimerServicioOpen(true);
        trackEvent('publicar_modal_abierto');
    };

    // Sprint email-landing hotfix (2026-08-25) — CONSOLIDACIÓN de dos
    // useEffect que competían por el mount post-hidratación de proveedor:
    //   (1) auto-abrir ServiceFormModal cuando viene `?abrirServicio=1`
    //       del CTA "Publicar mi primer servicio" de /email-confirmado.
    //   (2) auto-abrir VerificationGateModal una vez por proveedor con
    //       verificacion_estado='sin_enviar' (sprint badge-f1).
    //
    // Antes eran 2 useEffect separados (este + L489). Ambos observaban
    // `proveedor?.id` cambiando de null a hidratado y disparaban en el
    // mismo tick. Race: el gate ganaba visualmente (declarado después
    // en el JSX tree) y el ServiceFormModal no llegaba a persistir su
    // state. Aldo reportó empíricamente: click en el CTA → aterriza
    // en el modal invitación en vez del formulario.
    //
    // Fix (2026-08-25):
    //  - Un solo useEffect con prioridad explícita + `return` que corta
    //    antes de considerar el gate. Cero race.
    //  - useRef `servedAbrirServicioRef`: sobrevive re-renders pero NO
    //    remount. Cuando `router.replace` limpia `?abrirServicio=1`,
    //    el effect se re-ejecuta con param undefined; sin el ref, el
    //    gate dispararía en esa re-corrida.
    //  - Flag localStorage `verifPromptShown` NO se marca en la rama
    //    de abrirServicio. Regla PO: si el modal no llegó a mostrarse,
    //    el proveedor debe verlo en su próxima visita. Preserva la
    //    reaparición cuando el mismo proveedor navega a /explorar y
    //    vuelve a /proveedor SIN query param.
    //  - Preserva smoke (b) de F1: en visita normal (sin query param
    //    y sin ref seteado), el gate se auto-abre una vez, marca el
    //    flag, y no reaparece tras descartar / reload / re-login.
    useEffect(() => {
        if (!router.isReady || !proveedor?.id || typeof window === 'undefined') return;

        // Prioridad 1: intención explícita de publicar del CTA landing.
        if (router.query.abrirServicio === '1' && !servedAbrirServicioRef.current) {
            servedAbrirServicioRef.current = true;
            handlePublishClick();
            const { abrirServicio: _drop, ...rest } = router.query;
            router.replace({ pathname: router.pathname, query: rest }, undefined, { shallow: true });
            return;
        }

        // Guard: si esta sesión de página ya sirvió abrirServicio, no
        // re-disparar gate al limpiar el query param (React re-corre
        // el effect).
        if (servedAbrirServicioRef.current) return;

        // Prioridad 2: auto-abrir gate de verificación una vez por proveedor.
        if (verificacionEstado !== 'sin_enviar') return;
        const key = `pawnecta.proveedor.verifPromptShown.${proveedor.id}`;
        if (localStorage.getItem(key)) return;
        setShowVerificationGate(true);
        localStorage.setItem(key, String(Date.now()));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, proveedor?.id, verificacionEstado, router.query.abrirServicio]);

    const handleGoToVerification = () => {
        setShowVerificationGate(false);
        setActiveTab('perfil');
        // Refactor de tabs: verificacion vive dentro del sub-tab Identidad.
        // Si no forzamos el sub-tab, el #verificacion-section no esta en el
        // DOM cuando intentamos scrollIntoView (renderiza solo si perfilTab
        // === 'identidad') y el scroll falla silente.
        setPerfilTab('identidad');
        router.replace(
            { query: { ...router.query, tab: 'perfil', [PERFIL_QUERY_PARAM]: 'identidad' } },
            undefined,
            { shallow: true }
        );
        setTimeout(() => {
            document.getElementById('verificacion-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    useEffect(() => {
        if (userLoading) return;
        if (!user) {
            // No user after loading = session expired, redirect to login.
            // Keep statusLoading=true so spinner persists during redirect
            // (avoids JSX render with proveedor=null between redirect call and unmount)
            router.push(`/login?redirect=${encodeURIComponent(router.asPath)}`);
            return;
        }
        // Path comun: UserContext ya hidrato proveedorRow en el mismo
        // round-trip que el resto del perfil. Lo hidratamos local sin un
        // segundo fetch a `proveedores`. Si proveedorRow es null (caso raro:
        // tutor sin perfil proveedor que llega aqui por URL directa), caemos
        // al fetch legacy para preservar el manejo de error original.
        if (proveedorRow) {
            hydrateLocalFromRow(proveedorRow);
        } else {
            checkProviderStatus();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, userLoading, proveedorRow]);

    // Hidrata todo el form state local desde el row de `proveedores`. Se usa
    // desde el effect de mount (via proveedorRow del context) y desde
    // checkProviderStatus (fallback con fetch). Centralizado para que ambos
    // paths compartan la misma logica de mapeo.
    const hydrateLocalFromRow = (data: any) => {
        setProveedor(data);
        setBio(data.bio || '');
        setComuna(data.comuna || '');
        setWhatsapp(data.whatsapp || '');
        setTelefono(data.telefono || '');
        setEmailPublico(data.email_publico || '');
        setMostrarWhatsapp(data.mostrar_whatsapp ?? true);
        setMostrarTelefono(data.mostrar_telefono ?? false);
        setMostrarEmail(data.mostrar_email ?? false);
        setFotoPerfil(getProxyImageUrl(data.foto_perfil) || data.foto_perfil || '');
        setGaleria((data.galeria || []).map((url: string) => getProxyImageUrl(url) || url));

        setTipoEntidad(data.tipo_entidad || 'persona_natural');
        setRazonSocial(data.razon_social || '');
        setRutEmpresa(data.rut_empresa || '');
        setNombreFantasia(data.nombre_fantasia || '');
        setGiro(data.giro || '');

        setGenero(data.genero || '');
        setOcupacion(data.ocupacion || '');
        setNombrePublico(data.nombre_publico || '');
        setAniosExperiencia(data.anios_experiencia?.toString() || '');
        setCertificaciones(data.certificaciones || '');
        setSitioWeb(data.sitio_web || '');
        setInstagram(data.instagram || '');
        setPrimeraAyuda(data.primera_ayuda ?? false);

        setFacebook(data.facebook || '');
        setTiktok(data.tiktok || '');
        setYoutube(data.youtube || '');
        setIdiomas(Array.isArray(data.idiomas) ? data.idiomas : []);
        setPoliticaCancelacion(data.politica_cancelacion || '');
        setPoliticaCancelacionNota(data.politica_cancelacion_nota || '');

        setLat(typeof data.lat === 'number' ? data.lat : null);
        setLng(typeof data.lng === 'number' ? data.lng : null);

        setVerificacionEstado(data.verificacion_estado || 'sin_enviar');
        setVerificacionNota(data.verificacion_nota || null);
        setRutInput(data.rut ? formatRut(data.rut) : '');

        if (data.estado === 'aprobado') {
            loadTabData('servicios', data.id, data.auth_user_id);
            // Sprint 3 — precargar solicitudes para alimentar el badge del
            // tab desde el mount (sin esperar al click). Fire-and-forget.
            //
            // Guard: solo disparar si estamos efectivamente en /proveedor.
            // hydrateLocalFromRow tambien se ejecuta por transiciones de
            // contexto (proveedorRow cambia en UserContext) durante nav a
            // otras rutas; el fetch de solicitudes es especifico del panel
            // proveedor y no debe correr fuera de el.
            if (router.pathname.startsWith('/proveedor')) {
                fetchSolicitudes(data.id);
            }
        }
        // Reset baseline de dirty tracking. Cualquier re-hidratacion (mount
        // o post-save refresh) re-toma el snapshot post-hydrate como
        // baseline. Sin esto, la normalizacion server-side de campos (ej.
        // whatsapp '912345678' -> '+56912345678') marcaria dirty=true
        // inmediatamente despues de guardar.
        perfilBaselineRef.current = null;
        setPerfilDirty(false);
        setStatusLoading(false);
    };

    // Fallback path: si proveedorRow no esta en el context (caso raro o
    // sesion sin perfil proveedor), fetch directo + reuso de hydrateLocalFromRow.
    // hydrateLocalFromRow ya hace setStatusLoading(false), asi que aqui solo
    // garantizamos el finally para el caso de error.
    const checkProviderStatus = async () => {
        setStatusLoading(true);
        try {
            const { data, error } = await supabase
                .from('proveedores')
                .select('*')
                .eq('auth_user_id', user.id)
                .single();

            if (error) throw error;
            hydrateLocalFromRow(data);
        } catch (e) {
            console.error(e);
            setStatusLoading(false);
        }
    };

    const loadTabData = async (tab: TabType, provId: string, authId: string) => {
        if (tab === 'servicios') {
            // Sprint tipo-b lote 1 — distinguir "sin servicios" real de fallo.
            setServiciosError(null);
            const result = await runReadQuery<any[]>(
                () => supabase
                    .from('servicios_publicados')
                    .select(`*, categoria:categorias_servicio(nombre, icono, slug)`)
                    .eq('proveedor_id', provId)
                    .order('created_at', { ascending: false }),
                { subsystem: 'proveedor_dashboard', table: 'servicios_publicados', route: '/proveedor' },
            );
            if (result.error) {
                setServiciosError('No pudimos cargar tus servicios');
                return;
            }
            setServicios(result.data || []);
        } else if (tab === 'evaluaciones') {
            setEvaluacionesError(null);
            const result = await runReadQuery<any[]>(
                () => supabase
                    .from('evaluaciones')
                    .select(`*, servicio:servicios_publicados(titulo)`)
                    .eq('proveedor_id', provId)
                    .order('created_at', { ascending: false }),
                { subsystem: 'proveedor_dashboard', table: 'evaluaciones', route: '/proveedor' },
            );
            if (result.error) {
                setEvaluacionesError('No pudimos cargar tus evaluaciones');
                return;
            }
            setEvaluaciones(result.data || []);
        } else if (tab === 'estadisticas') {
            await fetchStats();
        } else if (tab === 'solicitudes') {
            // Refetch del listado al abrir el tab (por si cambio algo
            // desde otra ventana). Tambien lo cargamos en mount via effect
            // dedicado para tener el badge listo.
            await fetchSolicitudes(provId);
        }
    };

    // Sprint 3 agendamiento — fetcher de solicitudes. Joins por foreign keys
    // declaradas en la BD (usuarios_buscadores via tutor_id, servicios_
    // publicados via servicio_id). Si la BD no tiene las FK declaradas
    // explicitas, supabase-js cae a null en los joins — el render maneja
    // eso (titulo: 'servicio sin titulo', etc.).
    //
    // Feature mascotas: join opcional con mascotas via mascota_id (nullable).
    // Los campos son los de la ficha rica (tipo, raza, sexo, fecha_nacimiento,
    // enfermedades, trato_especial, foto). Si mascota_id es null (fallback
    // texto libre o solicitud vieja sin mascota), el join retorna null y el
    // render lee tipo_mascota_texto como fallback.
    const fetchSolicitudes = useCallback(async (provId: string) => {
        const { data, error } = await supabase
            .from('agendamientos')
            .select(`
                id, servicio_id, proveedor_id, tutor_id,
                fecha_preferida, fecha_fin, modalidad_elegida, modo_tarifa,
                duracion_horas, direccion_servicio,
                region, comuna, calle, numero, direccion_info,
                mensaje, estado, nota_proveedor, tutor_nombre,
                respondido_at, created_at, updated_at,
                mascota_id, tipo_mascota_texto,
                tutor:usuarios_buscadores!agendamientos_tutor_id_fkey(id, nombre),
                servicio:servicios_publicados!agendamientos_servicio_id_fkey(id, titulo),
                mascota:mascotas!agendamientos_mascota_id_fkey(id, nombre, tipo, raza, sexo, fecha_nacimiento, tamano, descripcion, enfermedades, trato_especial, trato_especial_desc, foto_mascota, fotos_galeria)
            `)
            .eq('proveedor_id', provId)
            .order('created_at', { ascending: false });
        if (error) {
            console.error('[Solicitudes] fetch error:', error);
            return;
        }
        // Ordenar pendientes primero, luego por created_at desc (la BD
        // ya devuelve por created_at desc; partition local por estado).
        const pendientes = (data || []).filter(s => s.estado === 'pendiente');
        const otras = (data || []).filter(s => s.estado !== 'pendiente');
        setSolicitudes([...pendientes, ...otras]);
    }, []);

    // F1 agenda — badge del sidebar de Solicitudes. Con la reserva auto-
    // confirmada, ya no basta contar pendientes (una reserva del picker no
    // requiere accion pero el proveedor necesita enterarse). El count
    // incluye:
    //   - Pendientes: siempre (requieren respuesta).
    //   - Confirmadas cuyo created_at > lastSeenAt (nueva reserva no vista).
    // El lastSeenAt se persiste por proveedor en localStorage y se refresca
    // al abrir el tab Solicitudes. Sin BD nueva — la "noción de visto" es
    // local al browser del proveedor. Trade-off: si el proveedor entra desde
    // otro browser, el badge se muestra hasta que abra el tab ahi. Aceptable
    // — no vale la deuda de una tabla `visto` server-side para F1.
    const [solicitudesLastSeenAt, setSolicitudesLastSeenAt] = useState<number>(0);

    useEffect(() => {
        if (!proveedor?.id || typeof window === 'undefined') return;
        const raw = localStorage.getItem(`pawnecta.proveedor.solicitudes.lastSeenAt.${proveedor.id}`);
        setSolicitudesLastSeenAt(raw ? parseInt(raw, 10) : 0);
    }, [proveedor?.id]);

    useEffect(() => {
        if (activeTab !== 'solicitudes' || !proveedor?.id || typeof window === 'undefined') return;
        const now = Date.now();
        localStorage.setItem(`pawnecta.proveedor.solicitudes.lastSeenAt.${proveedor.id}`, String(now));
        setSolicitudesLastSeenAt(now);
    }, [activeTab, proveedor?.id]);

    // Sprint email-landing hotfix (2026-08-25) — Auto-abrir del gate
    // (sprint badge-f1) CONSOLIDADO con el hook de abrirServicio en el
    // useEffect de L~251. La lógica del gate sigue viva pero orquestada
    // con prioridad para no chocar con el ServiceFormModal cuando el
    // proveedor llega con intención explícita de publicar. Ver comentario
    // ampliado allá para el diseño completo del race fix.

    const solicitudesPendientesCount = useMemo(
        () => solicitudes.filter(s => {
            if (s.estado === 'pendiente') return true;
            if (s.estado === 'confirmada' && solicitudesLastSeenAt > 0) {
                return new Date(s.created_at).getTime() > solicitudesLastSeenAt;
            }
            // Antes de leer localStorage (lastSeenAt = 0), solo pendientes
            // aportan al badge — evita spike de "todas las confirmadas
            // historicas son nuevas" al bootstrap.
            return false;
        }).length,
        [solicitudes, solicitudesLastSeenAt]
    );

    const handleResponderSolicitud = useCallback(
        async (solicitudId: string, nuevoEstado: 'confirmada' | 'rechazada') => {
            // Gate de re-respuesta (#3): la policy RLS solo valida el NUEVO
            // estado; no bloquea transiciones desde estados terminales. Si el
            // proveedor clickea Confirmar despues de Rechazar (race entre tabs,
            // botones residuales por algun bug futuro de render), sin este
            // check se re-disparria el UPDATE + el email al tutor. State machine
            // pendiente -> {confirmada | rechazada} terminal vive en codigo.
            // La UI tambien ya gatea (botones solo se rendean si isPendiente),
            // esto es defensa en profundidad.
            const sol = solicitudes.find(s => s.id === solicitudId);
            if (!sol) return;
            if (sol.estado !== 'pendiente') {
                toast.error('Esta solicitud ya fue respondida.');
                return;
            }

            setSolicitudActionId(solicitudId);
            try {
                const nota = solicitudNotas[solicitudId]?.trim() || null;
                const { error } = await supabase
                    .from('agendamientos')
                    .update({
                        estado: nuevoEstado,
                        nota_proveedor: nota,
                        respondido_at: new Date().toISOString(),
                    })
                    .eq('id', solicitudId);
                if (error) throw error;
                toast.success(
                    nuevoEstado === 'confirmada'
                        ? 'Solicitud confirmada. El tutor recibirá un email.'
                        : 'Solicitud rechazada. El tutor recibirá un email.'
                );
                // Refresh local: refetch full list para que el badge y
                // el orden (pendientes primero) queden consistentes.
                if (proveedor?.id) await fetchSolicitudes(proveedor.id);
                setSolicitudNotas(prev => {
                    const next = { ...prev };
                    delete next[solicitudId];
                    return next;
                });
                // Email al tutor — fire-and-forget. Sprint 3 parte B.
                // El endpoint /api/agendamientos/notify-tutor se crea
                // en el commit de la parte B; mientras no exista, la
                // promesa rechaza y solo loggea (no rompe el UPDATE).
                fetch('/api/agendamientos/notify-tutor', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token ?? ''}`,
                    },
                    body: JSON.stringify({ agendamientoId: solicitudId }),
                }).catch(err => console.warn('[Solicitudes] notify-tutor falló:', err));
            } catch (err: any) {
                console.error('[Solicitudes] update error:', err);
                toast.error(`No pudimos actualizar la solicitud: ${err?.message || 'error desconocido'}`);
            } finally {
                setSolicitudActionId(null);
            }
        },
        [proveedor?.id, solicitudes, solicitudNotas, fetchSolicitudes]
    );

    // F1 agenda — cancelacion de una reserva confirmada por el proveedor.
    // Transiciona estado 'confirmada' → 'cancelada_proveedor'. Requiere
    // motivo (validado client-side + CHECK a nivel BD garantiza no vacio).
    // El EXCLUDE constraint deja de aplicar (WHERE incluye estado=confirmada),
    // asi el slot queda liberado al instante para otros tutores.
    const handleCancelarProveedor = useCallback(
        async (solicitudId: string) => {
            const sol = solicitudes.find(s => s.id === solicitudId);
            if (!sol) return;
            if (sol.estado !== 'confirmada') {
                toast.error('Solo se pueden cancelar reservas confirmadas.');
                return;
            }
            const motivo = (motivoCancelacion[solicitudId] ?? '').trim();
            if (!motivo) {
                toast.error('Escribe el motivo de la cancelación — el tutor lo va a ver.');
                return;
            }

            setSolicitudActionId(solicitudId);
            try {
                const { error } = await supabase
                    .from('agendamientos')
                    .update({
                        estado: 'cancelada_proveedor',
                        nota_proveedor: motivo,
                    })
                    .eq('id', solicitudId);
                if (error) throw error;

                toast.success('Reserva cancelada. El tutor recibirá el aviso por email.');
                if (proveedor?.id) await fetchSolicitudes(proveedor.id);
                setCancelandoId(null);
                setMotivoCancelacion(prev => {
                    const next = { ...prev };
                    delete next[solicitudId];
                    return next;
                });

                // Email al tutor — endpoint reutilizado (notify-tutor
                // aceptaba solo confirmada/rechazada, ahora tambien
                // cancelada_proveedor con motivo).
                fetch('/api/agendamientos/notify-tutor', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token ?? ''}`,
                    },
                    body: JSON.stringify({ agendamientoId: solicitudId }),
                }).catch(err => console.warn('[Cancelar] notify-tutor fallo:', err));
            } catch (err: any) {
                console.error('[Cancelar] update error:', err);
                toast.error(`No pudimos cancelar la reserva: ${err?.message || 'error desconocido'}`);
            } finally {
                setSolicitudActionId(null);
            }
        },
        [proveedor?.id, solicitudes, motivoCancelacion, fetchSolicitudes]
    );

    const handleTabChange = (tab: TabType) => {
        setActiveTab(tab);
        // Sync URL — limpiamos los params que NO aplican al tab destino en vez
        // de spreadear router.query. Si venias del tab Perfil con
        // ?tab=perfil&seccion=identidad y clickeas Mensajes, la URL queda
        // ?tab=mensajes (sin `seccion` colgado). El unico sub-param que
        // preservamos es `seccion` cuando el tab destino es Perfil — el resto
        // de tabs no tienen sub-state URL.
        const nextQuery: Record<string, string> = { tab };
        if (tab === 'perfil') {
            const currentSeccion = router.query[PERFIL_QUERY_PARAM];
            if (typeof currentSeccion === 'string' && PERFIL_TAB_IDS.includes(currentSeccion as PerfilTabType)) {
                nextQuery[PERFIL_QUERY_PARAM] = currentSeccion;
            }
        }
        router.replace({ query: nextQuery }, undefined, { shallow: true });
        if (proveedor) {
            loadTabData(tab, proveedor.id, proveedor.auth_user_id);
        }
    };

    // URL sync — read ?tab= on mount and when query changes
    useEffect(() => {
        if (!router.isReady) return;
        const queryTab = router.query.tab as TabType | undefined;
        // Nota: `info_servicio` fue consolidado en `servicios` (ServiceFormModal
        // edita tambien los detalles dinamicos). Si alguien tiene un deep-link
        // viejo con ?tab=info_servicio, el guard de validTabs lo ignora y la
        // pagina cae al default 'servicios' silenciosamente.
        const validTabs: TabType[] = ['servicios', 'perfil', 'evaluaciones', 'mensajes', 'estadisticas', 'solicitudes'];
        if (queryTab && validTabs.includes(queryTab) && queryTab !== activeTab) {
            setActiveTab(queryTab);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query.tab]);

    // URL sync para sub-tab de Mi Perfil — `?seccion=identidad|informacion|...`
    useEffect(() => {
        if (!router.isReady) return;
        const querySeccion = router.query[PERFIL_QUERY_PARAM] as PerfilTabType | undefined;
        if (querySeccion && PERFIL_TAB_IDS.includes(querySeccion) && querySeccion !== perfilTab) {
            setPerfilTab(querySeccion);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query[PERFIL_QUERY_PARAM]]);

    const handlePerfilTabChange = (t: PerfilTabType) => {
        setPerfilTab(t);
        router.replace(
            { query: { ...router.query, [PERFIL_QUERY_PARAM]: t } },
            undefined,
            { shallow: true }
        );
    };

    // ── Dirty tracking ────────────────────────────────────────────────────
    // Baseline = snapshot del payload tras hidratacion. Cualquier desviacion
    // del snapshot actual contra el baseline => dirty.
    //
    // Solo trackeamos campos que viajan en el payload de saveProfile
    // (lineas ~454-492). Excluimos fotoPerfil (uploadAvatar persiste solo,
    // no va en el payload) y los inputs de verificacion (carnet/rut tienen
    // su propio flow handleEnviarVerificacion).
    const perfilSnapshot = useMemo(() => JSON.stringify({
        nombrePublico, bio, comuna, whatsapp, telefono, emailPublico,
        mostrarWhatsapp, mostrarTelefono, mostrarEmail,
        tipoEntidad, razonSocial, rutEmpresa, nombreFantasia, giro,
        genero, ocupacion, aniosExperiencia, certificaciones,
        sitioWeb, instagram, facebook, tiktok, youtube,
        primeraAyuda, idiomas, politicaCancelacion, politicaCancelacionNota,
        lat, lng, galeria,
    }), [
        nombrePublico, bio, comuna, whatsapp, telefono, emailPublico,
        mostrarWhatsapp, mostrarTelefono, mostrarEmail,
        tipoEntidad, razonSocial, rutEmpresa, nombreFantasia, giro,
        genero, ocupacion, aniosExperiencia, certificaciones,
        sitioWeb, instagram, facebook, tiktok, youtube,
        primeraAyuda, idiomas, politicaCancelacion, politicaCancelacionNota,
        lat, lng, galeria,
    ]);

    const perfilBaselineRef = useRef<string | null>(null);

    useEffect(() => {
        if (!proveedor) return;
        if (perfilBaselineRef.current === null) {
            // Primera evaluacion post-hidratacion: este snapshot ES el baseline.
            perfilBaselineRef.current = perfilSnapshot;
            setPerfilDirty(false);
            return;
        }
        setPerfilDirty(perfilSnapshot !== perfilBaselineRef.current);
    }, [proveedor, perfilSnapshot]);

    // Profile Handlers
    const uploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user) return;

        setUploadingAvatar(true);
        try {
            const fileExt = file.name.split('.').pop();
            const filePath = `${user.id}/avatar.${fileExt}`;

            const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file, { upsert: true });

            if (uploadError) throw uploadError;

            const { data: publicData } = supabase.storage.from('avatars').getPublicUrl(filePath);
            const url = `${publicData.publicUrl}?t=${Date.now()}`;

            // Show preview immediately from local file
            setFotoPerfil(URL.createObjectURL(file));

            const { error: updateError } = await supabase.from('proveedores').update({ foto_perfil: url }).eq('auth_user_id', user.id);
            if (updateError) throw updateError;

            // Update with real URL
            setFotoPerfil(url);
            toast.success('Foto de perfil actualizada');
            // Sprint PERF F5 — invalida caché ISR del perfil público.
            if (proveedor?.id) void revalidateProveedor(proveedor.id, supabase);
        } catch (err: any) {
            // Sprint conviene ORPH-EDIT (2026-09-12) — antes se exponía
            // `err.message` crudo al user (mala UX + leak de detalles internos
            // del backend/storage). Ahora: copy amigable + detalle a Sentry.
            console.error('Avatar upload error:', err);
            Sentry.captureException(err, {
                tags: { subsystem: 'proveedor', action: 'avatar-upload' },
                extra: { userId: user?.id },
            });
            toast.error('No pudimos subir tu foto. Reintenta en unos minutos.');
        } finally {
            setUploadingAvatar(false);
        }
    };

    const uploadGaleriaFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !proveedor) return;
        if (galeria.length >= 8) {
            toast.error('Puedes subir máximo 8 fotos');
            return;
        }

        setUploadingGaleria(true);
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `proveedor-galeria/${proveedor.id}/${fileName}`;

        try {
            const { error: uploadError } = await supabase.storage.from('servicios-fotos').upload(filePath, file);
            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage.from('servicios-fotos').getPublicUrl(filePath);
            setGaleria(prev => [...prev, publicUrl]);
        } catch (error) {
            console.error('Error uploading photo:', error);
            toast.error('Error al subir la foto');
        } finally {
            setUploadingGaleria(false);
        }
    };

    const removeGaleriaFoto = (index: number) => {
        setGaleria(prev => prev.filter((_, i) => i !== index));
    };

    const moveGaleriaFoto = (index: number, direction: 'left' | 'right') => {
        if (direction === 'left' && index === 0) return;
        if (direction === 'right' && index === galeria.length - 1) return;

        const newGaleria = [...galeria];
        const swapIndex = direction === 'left' ? index - 1 : index + 1;
        [newGaleria[index], newGaleria[swapIndex]] = [newGaleria[swapIndex], newGaleria[index]];
        setGaleria(newGaleria);
    };

    const saveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user?.id) {
            toast.error('Tu sesión expiró. Te llevamos al login.');
            router.push(`/login?reason=expired&redirect=${encodeURIComponent(router.asPath)}`);
            return;
        }

        // Validaciones de formato. Acumulamos TODOS los errores (no
        // early-return) para que el indicador rojo de tabs pueda mostrar
        // simultaneamente todas las pestanas con campos invalidos. El
        // primer error tambien se muestra como toast.
        const tabErrors = new Set<PerfilTabType>();
        const errorMessages: string[] = [];
        const addError = (tab: PerfilTabType, msg: string) => {
            tabErrors.add(tab);
            errorMessages.push(msg);
        };

        // Identidad — rut_empresa solo si tipo empresa
        if (tipoEntidad === 'empresa' && rutEmpresa && !validateRut(rutEmpresa)) {
            addError('identidad', 'El RUT de la empresa no es válido. Verifica el dígito verificador.');
        }

        // Galeria y presencia — URLs/redes
        const sitioWebNormalizado = sitioWeb ? normalizeUrl(sitioWeb) : null;
        if (sitioWeb && !sitioWebNormalizado) {
            addError('galeria', 'El sitio web no es una URL válida. Ej: midominio.cl');
        }
        const instagramNormalizado = instagram ? normalizeInstagram(instagram) : null;
        if (instagram && !instagramNormalizado) {
            addError('galeria', 'El usuario de Instagram no es válido. Ej: @mi_cuenta');
        }
        const facebookNormalizado = facebook ? normalizeFacebook(facebook) : null;
        if (facebook && !facebookNormalizado) {
            addError('galeria', 'El Facebook no es válido. Ej: tu.pagina o facebook.com/tu.pagina');
        }
        const tiktokNormalizado = tiktok ? normalizeTiktok(tiktok) : null;
        if (tiktok && !tiktokNormalizado) {
            addError('galeria', 'El TikTok no es válido. Ej: @tucuenta');
        }
        const youtubeNormalizado = youtube ? normalizeYoutube(youtube) : null;
        if (youtube && !youtubeNormalizado) {
            addError('galeria', 'El YouTube no es válido. Ej: @tucanal o youtube.com/@tucanal');
        }

        // Operacion — telefonos, politica
        const whatsappNormalizado = whatsapp ? normalizeChileanPhone(whatsapp) : null;
        if (whatsapp && !whatsappNormalizado) {
            addError('operacion', 'El WhatsApp no es un número chileno válido. Ej: +56912345678');
        }
        const telefonoNormalizado = telefono ? normalizeChileanPhone(telefono) : null;
        if (telefono && !telefonoNormalizado) {
            addError('operacion', 'El teléfono no es un número chileno válido. Ej: +56912345678');
        }
        if (politicaCancelacionNota.trim() && !politicaCancelacion) {
            addError('operacion', 'Selecciona un tipo de política de cancelación antes de agregar una nota.');
        }

        setPerfilTabErrors(tabErrors);
        if (tabErrors.size > 0) {
            toast.error(errorMessages[0]);
            return;
        }

        setSavingProfile(true);
        try {
            const payload: Record<string, any> = {
                nombre_publico: nombrePublico.trim() || null,
                bio: bio || null,
                comuna: comuna || null,
                whatsapp: whatsappNormalizado,
                telefono: telefonoNormalizado,
                email_publico: emailPublico || null,
                mostrar_whatsapp: mostrarWhatsapp,
                mostrar_telefono: mostrarTelefono,
                mostrar_email: mostrarEmail,
                tipo_entidad: tipoEntidad,
                razon_social: tipoEntidad === 'empresa' ? (razonSocial || null) : null,
                rut_empresa: tipoEntidad === 'empresa' ? (rutEmpresa ? formatRut(rutEmpresa) : null) : null,
                nombre_fantasia: tipoEntidad === 'empresa' ? (nombreFantasia || null) : null,
                giro: tipoEntidad === 'empresa' ? (giro || null) : null,
                genero: tipoEntidad === 'persona_natural' ? (genero || null) : null,
                ocupacion: tipoEntidad === 'persona_natural' ? (ocupacion || null) : null,
                anios_experiencia: aniosExperiencia && !isNaN(Number(aniosExperiencia)) ? parseInt(aniosExperiencia) : null,
                certificaciones: certificaciones || null,
                sitio_web: sitioWebNormalizado,
                instagram: instagramNormalizado,
                facebook: facebookNormalizado,
                tiktok: tiktokNormalizado,
                youtube: youtubeNormalizado,
                idiomas: idiomas.length > 0 ? idiomas : null,
                politica_cancelacion: politicaCancelacion || null,
                politica_cancelacion_nota: politicaCancelacion && politicaCancelacionNota.trim()
                    ? politicaCancelacionNota.trim()
                    : null,
                // Redondeo a 3 decimales (~111m por grado de lat / ~93m E-W a
                // 33° lat S) — privacidad: no exponemos precision de calle.
                // La ficha publica de todas formas renderiza como Circle de
                // ~500m, asi que la precision adicional no aportaba al user
                // pero si dejaba un rastro fino en BD.
                lat: lat != null ? Math.round(lat * 1000) / 1000 : null,
                lng: lng != null ? Math.round(lng * 1000) / 1000 : null,
                primera_ayuda: primeraAyuda,
                galeria,
            };

            const { error } = await supabase
                .from('proveedores')
                .update(payload)
                .eq('auth_user_id', user.id);

            if (error) {
                // Sprint conviene ORPH-EDIT (2026-09-12) — antes exponía
                // `error.message` crudo. Ahora: copy amigable + detalle a Sentry.
                console.error('Save profile error:', error);
                Sentry.captureException(error, {
                    tags: { subsystem: 'proveedor', action: 'save-perfil' },
                    extra: { userId: user?.id, errorCode: error.code },
                });
                toast.error('No pudimos guardar tu perfil. Reintenta en unos minutos.');
            } else {
                toast.success('Perfil actualizado correctamente');
                // Sprint PERF F5 — invalida caché ISR del perfil público
                // tras el save exitoso. El proveedor ve el cambio inmediato.
                if (proveedor?.id) void revalidateProveedor(proveedor.id, supabase);
                // Reset baseline + dirty: el snapshot actual es ahora el
                // "limpio". Sin esto, el sticky save bar se quedaria visible
                // post-save porque el effect compararia contra el baseline viejo.
                perfilBaselineRef.current = perfilSnapshot;
                setPerfilDirty(false);
                setPerfilTabErrors(new Set());
                // Refresca el cache de proveedorRow en UserContext para que si
                // el user navega fuera y vuelve, el dashboard hidrate con los
                // valores recien guardados (no con los del login original).
                await refreshProveedorRow();
            }
        } catch (err: any) {
            console.error('Save profile exception:', err);
            toast.error(`Error al guardar: ${err?.message || 'Error inesperado. Recarga la página.'}`);

        } finally {
            setSavingProfile(false);
        }
    };

    // P12 - Upload carnet handler
    const handleCarnetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setCarnetFile(file);
        setCarnetPreview(URL.createObjectURL(file));
    };

    const handleCarnetDorsoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setCarnetDorsoFile(file);
        setCarnetDorsoPreview(URL.createObjectURL(file));
    };

    const handleEnviarVerificacion = async () => {
        // Validate RUT
        const cleanedRut = rutInput.replace(/[^0-9kK]/g, '');
        if (!validateRut(cleanedRut)) {
            setRutInputError('RUT inválido. Verifica el dígito verificador.');
            return;
        }
        if (!carnetFile && !proveedor.foto_carnet) {
            toast.error('Debes subir la foto frontal de tu carnet de identidad.');
            return;
        }
        if (!carnetDorsoFile && !proveedor.foto_carnet_dorso) {
            toast.error('Debes subir la foto del dorso (trasera) de tu carnet de identidad.');
            return;
        }
        setRutInputError('');
        setUploadingCarnet(true);
        try {
            // Sprint Ola-1 A1 (2026-08-14) — el bucket `documents` es privado.
            // Antes se guardaba getPublicUrl() que producía URLs inválidas para
            // bucket privado → admin veía <img> roto al aprobar. Ahora guardamos
            // el PATH y el admin resuelve con createSignedUrl al renderizar.
            // Ver lib/carnetUrl.ts para el helper de resolución con backward-compat.
            let carnetUrl = proveedor.foto_carnet || null;
            if (carnetFile) {
                const ext = carnetFile.name.split('.').pop();
                const path = `carnets/${user.id}/carnet.${ext}`;
                const { error: upErr } = await supabase.storage
                    .from('documents')
                    .upload(path, carnetFile, { upsert: true });
                if (upErr) throw upErr;
                carnetUrl = path; // Guardar path, no URL. Admin resuelve con signed URL.
            }
            // Upload dorso
            let dorsoUrl = proveedor.foto_carnet_dorso || null;
            if (carnetDorsoFile) {
                const ext = carnetDorsoFile.name.split('.').pop();
                const path = `carnets/${user.id}/carnet_dorso.${ext}`;
                const { error: upErr } = await supabase.storage
                    .from('documents')
                    .upload(path, carnetDorsoFile, { upsert: true });
                if (upErr) throw upErr;
                dorsoUrl = path; // Path, no URL. Ver A1 fix arriba.
            }
            const formatted = formatRut(cleanedRut);
            const { error: saveErr } = await supabase.from('proveedores').update({
                rut: formatted,
                foto_carnet: carnetUrl,
                foto_carnet_dorso: dorsoUrl,
                verificacion_estado: 'pendiente',
                verificacion_nota: null,
            }).eq('auth_user_id', user.id);
            if (saveErr) throw saveErr;
            setVerificacionEstado('pendiente');
            setRutInput(formatted);
            // Sprint ANALYTICS-1: verificacion_enviada — trigger canónico del
            // funnel oferta. Post-success del submit del wizard verificación
            // (carnet front+dorso + RUT). Gate PL2: no-op en no-prod.
            trackEvent('verificacion_enviada');
            toast.success('Solicitud de verificación enviada. Te avisamos por correo apenas esté revisada.');
        } catch (err: any) {
            // Sprint conviene ORPH-EDIT (2026-09-12) — antes exponía
            // `err.message` crudo del upload/update. Ahora: copy amigable
            // + detalle a Sentry.
            Sentry.captureException(err, {
                tags: { subsystem: 'proveedor', action: 'enviar-verificacion' },
                extra: { userId: user?.id },
            });
            toast.error('No pudimos enviar tu solicitud de verificación. Reintenta en unos minutos.');
        } finally {
            setUploadingCarnet(false);
        }
    };

    const handleReiniciarVerificacion = async () => {
        await supabase.from('proveedores').update({
            verificacion_estado: 'sin_enviar',
            verificacion_nota: null,
        }).eq('auth_user_id', user.id);
        setVerificacionEstado('sin_enviar');
        setCarnetFile(null);
        setCarnetPreview(null);
    };

    // Services Handlers
    // ConfirmDialog para acciones destructivas (eliminar) o pausa (toggle off).
    // Eliminar = hard delete real (DELETE FROM). Limpiamos favoritos polimorficos
    // antes para evitar orphans (no hay FK directo). Otras tablas con servicio_id
    // (evaluaciones, etc.) viven server-side: si tienen FK sin CASCADE, el DELETE
    // falla y reportamos error claro en toast.
    const [confirmDialog, setConfirmDialog] = useState<{
        open: boolean;
        title: string;
        message: string;
        confirmLabel: string;
        variant: 'default' | 'danger' | 'accent';
        onConfirm: () => void;
    }>({ open: false, title: '', message: '', confirmLabel: '', variant: 'default', onConfirm: () => {} });
    const [actionLoading, setActionLoading] = useState(false);

    const closeConfirm = () => setConfirmDialog(d => ({ ...d, open: false }));

    const performDelete = async (id: string) => {
        setActionLoading(true);
        try {
            // 1. Cleanup favoritos polimorficos (no hay FK directo, dejarian orphans).
            await supabase
                .from('favoritos')
                .delete()
                .eq('entidad_tipo', 'servicio')
                .eq('entidad_id', id);

            // 2. Hard delete del servicio.
            const { error } = await supabase
                .from('servicios_publicados')
                .delete()
                .eq('id', id);

            if (error) {
                // FK violation u otro: surface mensaje legible.
                const msg = error.message?.toLowerCase().includes('foreign key') || error.code === '23503'
                    ? 'No se puede eliminar: este servicio tiene evaluaciones u otra informacion asociada. Desactivalo en su lugar.'
                    : `Error al eliminar: ${error.message}`;
                toast.error(msg);
                return;
            }

            setServicios(prev => prev.filter(s => s.id !== id));
            toast.success('Servicio eliminado');
            closeConfirm();
            // Sprint PERF F5 — invalida caché ISR de la ficha eliminada
            // (Next cachea el 404) + ficha del proveedor (cambia su lista).
            void revalidateServicio(id, supabase);
        } catch (err: any) {
            toast.error(err?.message || 'Error al eliminar el servicio.');
        } finally {
            setActionLoading(false);
        }
    };

    const applyToggleStatus = async (id: string, currentStatus: boolean) => {
        setActionLoading(true);
        try {
            const { error } = await supabase.from('servicios_publicados').update({ activo: !currentStatus }).eq('id', id);
            if (!error) {
                setServicios(prev => prev.map(s => s.id === id ? { ...s, activo: !currentStatus } : s));
                toast.success(currentStatus ? 'Servicio pausado' : 'Servicio activado');
                closeConfirm();
                // Sprint PERF F5 — invalida caché ISR de la ficha (activo=false
                // → cache next request = 404; activo=true → recrea la ficha).
                void revalidateServicio(id, supabase);
            } else {
                // Sprint conviene ORPH-EDIT (2026-09-12) — antes exponía
                // `error.message` crudo. Ahora: copy amigable + detalle a Sentry.
                Sentry.captureException(error, {
                    tags: { subsystem: 'proveedor', action: 'toggle-activo-servicio' },
                    extra: { servicioId: id, previousStatus: currentStatus, errorCode: error.code },
                });
                toast.error(currentStatus
                    ? 'No pudimos pausar el servicio. Reintenta en unos minutos.'
                    : 'No pudimos activar el servicio. Reintenta en unos minutos.');
            }
        } finally {
            setActionLoading(false);
        }
    };

    const toggleServiceStatus = (id: string, currentStatus: boolean) => {
        // Ambas direcciones confirman (asimetria previa "instant activar / dialogo
        // al pausar" confundia — parecia bug). Copy distinto por intento:
        //   - Pausar: variant default (neutro), enfasis en "deja de aparecer".
        //   - Activar: variant accent (accion positiva), enfasis en "volvera a
        //     ser publico". No es protector — es informativo.
        if (!currentStatus) {
            setConfirmDialog({
                open: true,
                title: '¿Activar este servicio?',
                message: 'Volverá a aparecer en /explorar de inmediato y será visible para todos. Puedes pausarlo de nuevo cuando quieras desde este mismo switch.',
                confirmLabel: 'Activar servicio',
                variant: 'accent',
                onConfirm: () => applyToggleStatus(id, currentStatus),
            });
            return;
        }
        setConfirmDialog({
            open: true,
            title: '¿Pausar este servicio?',
            message: 'Dejara de aparecer en /explorar hasta que lo reactives. Puedes volver a activarlo en cualquier momento desde este mismo switch.',
            confirmLabel: 'Pausar servicio',
            variant: 'default',
            onConfirm: () => applyToggleStatus(id, currentStatus),
        });
    };

    const deleteService = (id: string) => {
        setConfirmDialog({
            open: true,
            title: '¿Eliminar este servicio?',
            message: 'Esta acción no se puede deshacer. El servicio se eliminará de forma permanente. Si solo quieres pausarlo, usa el switch Activo.',
            confirmLabel: 'Eliminar',
            variant: 'danger',
            onConfirm: () => performDelete(id),
        });
    };


    // Safety: si la carga se cuelga > 10s, hacemos softReset() (limpia sesion
    // local + signOut sin redirect) antes de mandar a /login con redirect=...
    // Antes saltabamos directo a /login con la sesion stale cacheada, lo que
    // causaba que el login posterior con signInWithPassword timeoutee porque
    // ya habia una sesion "fantasma" en memoria.
    useEffect(() => {
        if (!userLoading && !statusLoading) return;
        const timer = setTimeout(async () => {
            if (userLoading || statusLoading) {
                await softReset();
                router.push(`/login?redirect=${encodeURIComponent(router.asPath)}`);
            }
        }, 10000);
        return () => clearTimeout(timer);
    }, [userLoading, statusLoading, router, softReset]);

    if (userLoading || statusLoading || !proveedor) {
        return (
            <>
                <div className="min-h-screen flex items-center justify-center bg-slate-50">
                    <div className="w-8 h-8 border-4 border-accent-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
            </>
        );
    }

    if (proveedor?.estado === 'pendiente') {
        return (
            <>
                <Head><title>Cuenta en revisión | Pawnecta</title></Head>
                <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                    <div className="bg-white max-w-lg w-full rounded-2xl shadow-sm border border-slate-200 p-8">
                        {/* Header Centralizado */}
                        <div className="text-center mb-8">
                            <div className="w-20 h-20 bg-warning-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Clock size={40} className="text-warning-500" />
                            </div>
                            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
                                Tu solicitud está en revisión
                            </h1>
                            <p className="text-slate-600 leading-relaxed text-sm">
                                Revisamos cada proveedor manualmente para garantizar la confianza en la plataforma.
                            </p>
                        </div>

                        {/* Timeline de 3 pasos */}
                        <div className="mb-8 pl-4 space-y-6">
                            {/* Paso 1: Completado */}
                            <div className="relative flex items-center gap-4">
                                <div className="absolute left-[11px] top-8 w-[2px] h-6 bg-slate-200"></div>
                                <div className="bg-white z-10 text-accent-600 rounded-full bg-accent-50 w-6 h-6 flex items-center justify-center shrink-0">
                                    <CheckCircle2 size={24} className="fill-current text-white bg-accent-600 rounded-full border-2 border-white" />
                                </div>
                                <span className="text-slate-900 font-medium line-through decoration-slate-300">Solicitud recibida</span>
                            </div>

                            {/* Paso 2: Activo */}
                            <div className="relative flex items-center gap-4">
                                <div className="absolute left-[11px] top-8 w-[2px] h-6 bg-slate-100"></div>
                                <div className="bg-white z-10 text-warning-500 shrink-0">
                                    <Clock size={24} className="bg-white" />
                                </div>
                                <span className="text-warning-700 font-semibold">En revisión por el equipo</span>
                            </div>

                            {/* Paso 3: Pendiente */}
                            <div className="relative flex items-center gap-4">
                                <div className="bg-white z-10 text-slate-300 shrink-0">
                                    <Circle size={24} className="bg-white" />
                                </div>
                                <span className="text-slate-500 font-medium">Perfil aprobado y activo</span>
                            </div>
                        </div>

                        {/* Mensaje de Plaza */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-8 flex items-start gap-3">
                            <Clock size={20} className="text-slate-500 shrink-0 mt-0.5" />
                            <p className="text-slate-600 text-sm leading-relaxed">
                                Te avisamos por correo apenas tu verificación esté revisada.
                            </p>
                        </div>

                        {/* Mientras esperas */}
                        <div className="border border-slate-100 rounded-xl p-5 mb-8 bg-white shadow-sm">
                            <h3 className="font-semibold text-slate-900 text-sm mb-3">Mientras esperas...</h3>
                            <ul className="space-y-3">
                                <li className="flex gap-2 items-start text-sm text-slate-600">
                                    <span className="text-slate-300 mt-0.5">•</span>
                                    <span>Prepara fotos de tu espacio o de los servicios que ofreces para subirlas apenas tu perfil esté activo.</span>
                                </li>
                                <li className="flex gap-2 items-start text-sm text-slate-600">
                                    <span className="text-slate-300 mt-0.5">•</span>
                                    <span>Revisa los consejos para proveedores en nuestra sección de ayuda o FAQs.</span>
                                </li>
                            </ul>
                        </div>

                        {/* Acciones */}
                        <button
                            onClick={() => router.push('/')}
                            className="w-full bg-slate-100 text-slate-700 font-medium py-3 px-6 rounded-xl hover:bg-slate-200 transition-colors shadow-sm"
                        >
                            Volver al inicio
                        </button>
                    </div>
                </div>
            </>
        );
    }

    if (proveedor?.estado === 'suspendido') {
        return (
            <>
                <div className="min-h-[70vh] flex items-center justify-center bg-slate-50 p-4">
                    <div className="bg-white max-w-lg w-full rounded-2xl shadow-sm border border-slate-200 p-8 text-center flex flex-col items-center">
                        {/* Pantalla de "cuenta suspendida" — token warning (mismo criterio
                            que admin: suspendido es reversible, no terminal). Aunque acá el
                            proveedor no puede reactivar por si mismo, la naturaleza del estado
                            sigue siendo reversible administrativamente — la consistencia con
                            el admin manda. */}
                        <div className="w-20 h-20 bg-warning-50 rounded-full flex items-center justify-center mb-6">
                            <AlertTriangle className="w-10 h-10 text-warning-500" />
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-4">Tu cuenta fue suspendida</h1>
                        <p className="text-slate-600 mb-8 leading-relaxed">
                            Si crees que esto es un error o deseas apelar esta decisión, por favor contáctanos en soporte@pawnecta.com.
                        </p>
                    </div>
                </div>
            </>
        );
    }

    // MAIN DASHBOARD
    return (
        <>
            <Head><title>Mi Panel | Pawnecta</title></Head>
            <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
                {/* Desktop Sidebar */}
                <aside className="hidden lg:flex w-[260px] flex-col bg-white border-r border-slate-200 shrink-0 sticky top-0 h-screen overflow-y-auto">
                    <div className="p-6">
                        {/* Bloque identidad: reemplaza el header "MENU PRINCIPAL".
                            Avatar 40px + nombre completo + subtitulo "Proveedor". */}
                        <div className="flex items-center gap-3 mt-2 mb-4">
                            <UserInitialsAvatar
                                nombre={proveedor.nombre}
                                apellidoP={proveedor.apellido_p}
                                size="lg"
                            />
                            <div className="flex flex-col min-w-0">
                                <span className="text-base font-semibold text-slate-900 truncate">
                                    {proveedor.nombre} {proveedor.apellido_p}
                                </span>
                                <span className="text-[13px] font-normal text-slate-500">Proveedor</span>
                            </div>
                        </div>
                        <div className="border-t border-slate-200 mb-4" />
                        {/* Sprint E-3 a11y-3 (2026-09-15) — sidebar de tabs
                            del panel de proveedor con `role="tablist"` +
                            `role="tab"` + `aria-selected` + `aria-controls`.
                            Antes eran `button` puros — inconsistente con el
                            patrón que /mis-reservas PD2 ya aplicaba. Mismo
                            patrón replicado en el bloque mobile más abajo.
                            Ver REPORTE_UX_WALKTHROUGH_1.md a11y-3. */}
                        <div role="tablist" aria-label="Panel de proveedor" aria-orientation="vertical" className="flex flex-col gap-2">
                            {[
                                { id: 'servicios', label: 'Mis Servicios', icon: <Briefcase size={20} /> },
                                { id: 'perfil', label: 'Mi Perfil', icon: <UserIcon size={20} /> },
                                { id: 'evaluaciones', label: 'Evaluaciones', icon: <Star size={20} /> },
                                { id: 'mensajes', label: 'Mensajes', icon: <MessageSquare size={20} /> },
                                { id: 'estadisticas', label: 'Estadísticas', icon: <BarChart size={20} /> },
                                { id: 'solicitudes', label: 'Solicitudes', icon: <Calendar size={20} />, badge: solicitudesPendientesCount },
                            ].map(item => (
                                <button
                                    key={item.id}
                                    role="tab"
                                    id={`proveedor-tab-${item.id}`}
                                    aria-selected={activeTab === item.id}
                                    aria-controls={`proveedor-tabpanel-${item.id}`}
                                    tabIndex={activeTab === item.id ? 0 : -1}
                                    onClick={() => handleTabChange(item.id as TabType)}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all text-left ${activeTab === item.id ? 'bg-accent-50 text-accent-700 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                                >
                                    {item.icon}
                                    <span className="flex-1">{item.label}</span>
                                    {(item as any).badge > 0 && (
                                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-accent-600 text-white text-[11px] font-semibold rounded-full">
                                            {(item as any).badge}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>

                        {/* Sprint badge-f1 — CTA sidebar "Verificar identidad".
                            Visible cuando 'sin_enviar' o 'rechazado'. Es el único
                            trigger post-signup del modal invitación (el gate del
                            botón Publicar desapareció). Aparece siempre — el
                            proveedor puede descartar el modal con "Más tarde"
                            pero el CTA sigue en el sidebar como recordatorio
                            pasivo (sin re-abrir modal automáticamente).
                            Ver CLAUDE.md > "Ejes independientes: estado vs
                            verificacion_estado". */}
                        {(verificacionEstado === 'sin_enviar' || verificacionEstado === 'rechazado') && (
                            <div className="mt-6 pt-4 border-t border-slate-200">
                                <button
                                    onClick={() => setShowVerificationGate(true)}
                                    className="w-full flex items-start gap-3 p-3 rounded-lg bg-accent-50 hover:bg-accent-100 border border-accent-200 transition-colors text-left"
                                >
                                    <Shield size={20} className="text-accent-700 shrink-0 mt-0.5" />
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-semibold text-accent-900">
                                            Verificar identidad
                                        </span>
                                        <span className="text-[12px] text-accent-800/80 leading-snug mt-0.5">
                                            Gana el badge de confianza y aparece destacado
                                        </span>
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>
                </aside>

                {/* Mobile Tabs (Horizontal Scroll) — mismo patrón a11y-3 que
                    el desktop sidebar arriba. */}
                <div role="tablist" aria-label="Panel de proveedor" className="lg:hidden w-full bg-white border-b border-slate-200 overflow-x-auto flex px-4 pt-2 pb-0 snap-x hide-scrollbar sticky top-16 z-20">
                    {[
                        { id: 'servicios', label: 'Servicios', icon: <Briefcase size={16} /> },
                        { id: 'perfil', label: 'Perfil', icon: <UserIcon size={16} /> },
                        { id: 'evaluaciones', label: 'Evaluaciones', icon: <Star size={16} /> },
                        { id: 'mensajes', label: 'Mensajes', icon: <MessageSquare size={16} /> },
                        { id: 'estadisticas', label: 'Métricas', icon: <BarChart size={16} /> },
                        { id: 'solicitudes', label: 'Solicitudes', icon: <Calendar size={16} />, badge: solicitudesPendientesCount },
                    ].map(item => (
                        <button
                            key={item.id}
                            role="tab"
                            id={`proveedor-tab-mobile-${item.id}`}
                            aria-selected={activeTab === item.id}
                            aria-controls={`proveedor-tabpanel-${item.id}`}
                            tabIndex={activeTab === item.id ? 0 : -1}
                            onClick={() => handleTabChange(item.id as TabType)}
                            className={`flex items-center gap-2 px-4 py-3 font-semibold text-sm whitespace-nowrap snap-start border-b-2 transition-all ${activeTab === item.id ? 'border-accent-600 text-accent-700' : 'border-transparent text-slate-500'}`}
                        >
                            {item.icon}
                            {item.label}
                            {(item as any).badge > 0 && (
                                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-accent-600 text-white text-[10px] font-semibold rounded-full">
                                    {(item as any).badge}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Main Content Area */}
                <div className="flex-1 p-4 sm:p-8 max-w-6xl mx-auto w-full">

                    {/* MIS SERVICIOS */}
                    {activeTab === 'servicios' && (
                        <div className="animate-in fade-in duration-300">

                            {/* INDICADOR DE COMPLETITUD — compacto + descartable.
                                Reglas:
                                  - Si score >= 100 -> nada (silencio total, no
                                    reemplaza con "!Perfil completo!" — no aporta).
                                  - Si el user descarto y score >= dismissed
                                    score -> nada. Si score BAJO (borro un
                                    campo), reaparece para avisarle.
                                  - Colapsado (default): banda fina, una linea
                                    con label + porcentaje + chevron + X.
                                  - Expandido: agrega el checklist pendiente. */}
                            {/* Sprint prim-serv-b B2 (2026-12-05) — checklist
                                unificado. El aviso suelto "Agrega tu foto"
                                del FotoRecordatorioBanner se integra acá
                                como ítem clicable (no quedan dos llamados
                                compitiendo). Se agregan ítems por servicio
                                sin descripción / sin fotos, cada uno
                                navega al modal "Agregar más detalles" del
                                servicio correspondiente. Default abierto
                                la primera vez tras publicar el primer
                                servicio (flag per-user en localStorage). */}
                            {(() => {
                                // 8 ítems base — perfil del proveedor.
                                const pasosBase: Array<{ label: string; done: boolean; puntos: number; onClick?: () => void }> = [
                                    { label: 'Foto de perfil', done: !!fotoPerfil, puntos: 15, onClick: !fotoPerfil ? () => fotoPerfilInputRef.current?.click() : undefined },
                                    { label: 'Nombre público definido', done: !!nombrePublico, puntos: 10 },
                                    { label: 'Descripción tuya de más de 100 caracteres', done: (bio?.length || 0) > 100, puntos: 15 },
                                    { label: 'Número de WhatsApp o teléfono', done: !!(whatsapp || telefono), puntos: 15 },
                                    { label: 'Al menos 1 servicio activo', done: servicios.some(s => s.activo), puntos: 15 },
                                    { label: 'Fotos de tu espacio (3+ fotos)', done: galeria.length >= 3, puntos: 10 },
                                    { label: 'Comuna de residencia', done: !!comuna, puntos: 10 },
                                    { label: 'Experiencia o certificación', done: !!(aniosExperiencia || certificaciones), puntos: 10 },
                                ];
                                // Ítems dinámicos — un ítem por servicio sin
                                // descripción ≥ 100 chars o sin fotos. Clic
                                // abre ServiceFormModal con ese servicio.
                                const serviciosSinDescripcion = servicios.filter(s => (s.descripcion?.length || 0) < 100);
                                const serviciosSinFotos = servicios.filter(s => !s.fotos || s.fotos.length === 0);
                                const pasosServicios: Array<{ label: string; done: boolean; puntos: number; onClick?: () => void }> = [
                                    ...serviciosSinDescripcion.map(s => ({
                                        label: `Agregar descripción al servicio "${s.titulo}"`,
                                        done: false,
                                        puntos: 0,
                                        onClick: () => { setEditingServiceId(s.id); setIsServiceModalOpen(true); },
                                    })),
                                    ...serviciosSinFotos.map(s => ({
                                        label: `Agregar fotos al servicio "${s.titulo}"`,
                                        done: false,
                                        puntos: 0,
                                        onClick: () => { setEditingServiceId(s.id); setIsServiceModalOpen(true); },
                                    })),
                                ];
                                const pasos = [...pasosBase, ...pasosServicios];
                                // Score se calcula solo sobre pasosBase (los
                                // ítems de servicios son recordatorios, no
                                // suman puntos — su ausencia no "bloquea"
                                // llegar a 100%).
                                const computedScore = pasosBase.filter(p => p.done).reduce((a, p) => a + p.puntos, 0);
                                const score = computedScore > 100 ? 100 : computedScore;
                                // Pendientes sumado: base sin done + ítems de servicios.
                                const pendientes = pasos.filter(p => !p.done);

                                // Silencio total: si TODO está ok (score=100 + cero ítems de servicio pendientes).
                                if (score >= 100 && pendientes.length === 0) return null;
                                // Descartado y el score no bajó desde entonces y sin ítems de servicio pendientes.
                                if (completitudDismissedAtScore !== null && score >= completitudDismissedAtScore && pendientes.length === 0) {
                                    return null;
                                }

                                const dismiss = () => {
                                    if (!user?.id || typeof window === 'undefined') return;
                                    window.localStorage.setItem(`pawnecta_completitud_dismissed_${user.id}`, String(score));
                                    setCompletitudDismissedAtScore(score);
                                };

                                return (
                                    <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 mb-4">
                                        <div className="flex items-center gap-3">
                                            {/* Barra + label + porcentaje viven en la misma linea */}
                                            <button
                                                type="button"
                                                onClick={() => setCompletitudExpanded(v => !v)}
                                                aria-expanded={completitudExpanded}
                                                aria-controls="completitud-checklist"
                                                className="flex-1 min-w-0 flex items-center gap-3 text-left group"
                                            >
                                                <div className="hidden sm:block shrink-0 w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                    <div className="h-full bg-accent-600 rounded-full transition-all duration-500" style={{ width: score + '%' }} />
                                                </div>
                                                <span className="text-sm font-medium text-slate-700 truncate group-hover:text-slate-900 transition-colors">
                                                    Mejora tu ficha <span className="text-accent-700">{score}%</span>
                                                </span>
                                                <ChevronDown size={16} className={`text-slate-500 group-hover:text-slate-600 transition-transform shrink-0 ${completitudExpanded ? 'rotate-180' : ''}`} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={dismiss}
                                                aria-label="Ocultar Mejora tu ficha"
                                                className="shrink-0 text-slate-500 hover:text-slate-600 hover:bg-slate-100 rounded-md p-1 transition-colors"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                        {/* Barra mobile (visible solo cuando la horizontal se oculta por espacio) */}
                                        <div className="sm:hidden mt-2 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-accent-600 rounded-full transition-all duration-500" style={{ width: score + '%' }} />
                                        </div>
                                        {completitudExpanded && (
                                            <div id="completitud-checklist" className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                                                {pendientes.map(p => {
                                                    const commonInner = (
                                                        <>
                                                            <Circle size={12} className="text-slate-300 shrink-0" />
                                                            <span>{p.label}</span>
                                                        </>
                                                    );
                                                    if (p.onClick) {
                                                        return (
                                                            <button
                                                                key={p.label}
                                                                type="button"
                                                                onClick={p.onClick}
                                                                className="w-full flex items-center gap-2 text-sm text-slate-700 hover:text-accent-700 hover:bg-accent-50 rounded-md px-1.5 py-1 -mx-1.5 transition-colors text-left"
                                                            >
                                                                {commonInner}
                                                            </button>
                                                        );
                                                    }
                                                    return (
                                                        <div key={p.label} className="flex items-center gap-2 text-sm text-slate-600 px-1.5 py-1 -mx-1.5">
                                                            {commonInner}
                                                        </div>
                                                    );
                                                })}
                                                {fotoPerfilError && (
                                                    <p role="alert" className="text-xs text-rose-700 pl-5">{fotoPerfilError}</p>
                                                )}
                                                {fotoPerfilSubiendo && (
                                                    <p className="text-xs text-slate-500 pl-5">Subiendo foto…</p>
                                                )}
                                            </div>
                                        )}
                                        {/* Input hidden para subir foto de perfil
                                            desde el ítem del checklist. Replica
                                            del viejo FotoRecordatorioBanner. */}
                                        <input
                                            ref={fotoPerfilInputRef}
                                            type="file"
                                            accept="image/jpeg,image/jpg,image/png,image/webp,image/heic,image/heif"
                                            capture="user"
                                            onChange={handleFotoPerfilChange}
                                            className="hidden"
                                        />
                                    </div>
                                );
                            })()}

                            <div className="flex justify-between items-center gap-3 mb-8 flex-wrap">
                                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Mis Servicios</h1>
                                <div className="flex items-center gap-2 ml-auto">
                                    {/* Sprint share-prov smoke ajuste 2 (PO 2026-11-11) —
                                        "Compartir mi perfil" también en la vista Mis
                                        Servicios del dashboard (junto a Nuevo servicio),
                                        no solo en tab Mi Perfil. Es la vista por default
                                        que el proveedor abre, quiere el share a mano. */}
                                    {proveedorRow?.id && (
                                        <ShareButtons
                                            shareUrl={getCanonicalUrl(`/proveedor/${proveedorRow.id}`)}
                                            tipo="proveedor_dashboard"
                                            entidadId={proveedorRow.id}
                                        />
                                    )}
                                    <button
                                        onClick={handlePublishClick}
                                        className="bg-accent-600 hover:bg-accent-700 text-white font-medium tracking-wide py-2.5 px-5 rounded-xl transition-colors shadow-sm flex items-center gap-2 whitespace-nowrap"
                                    >
                                        <span>+</span><span>{servicios.length === 0 ? 'Publicar mi primer servicio' : 'Publicar nuevo servicio'}</span>
                                    </button>
                                </div>
                            </div>

                            {serviciosError ? (
                                <EstadoError
                                    titulo={serviciosError}
                                    onRetry={() => proveedor?.id && loadTabData('servicios', proveedor.id, proveedor.auth_user_id)}
                                />
                            ) : servicios.length === 0 ? (
                                <PrimerServicioCTA onPublish={handlePublishClick} />
                            ) : (
                                <>
                                    {/* Sprint prim-serv-b B2 (2026-12-05) — el aviso
                                        suelto FotoRecordatorioBanner fue reemplazado
                                        por el ítem clicable "Foto de perfil" dentro
                                        del checklist "Mejora tu ficha" (arriba). Un
                                        solo llamado a la acción, sin competir. */}
                                <div className="grid gap-4">
                                    {servicios.map(servicio => (
                                        <div key={servicio.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-5 shadow-sm hover:shadow-md transition-shadow">
                                            {/* Imagen */}
                                            <div className="w-full sm:w-40 sm:h-32 h-40 shrink-0 rounded-xl overflow-hidden bg-slate-100 relative">
                                                {servicio.fotos && servicio.fotos[0] ? (
                                                    /* eslint-disable-next-line @next/next/no-img-element */
                                                    <img src={toServicePhotoUrl(servicio.fotos[0]) || ''} alt={servicio.titulo} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-300"><ImageIcon size={32} /></div>
                                                )}
                                                {/* Sprint prim-serv-b fix PO 2026-12-04 — etiqueta categoría
                                                    sin truncar: removido `max-w-[80px]` + `truncate` para que
                                                    "Paseo de Perros", "Cuidado y Hospedaje", "Servicios
                                                    funerarios", etc. entren completos. `whitespace-nowrap`
                                                    por si el contenedor padre fuerza wrap. */}
                                                <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm text-xs font-medium px-2 py-1 rounded-lg flex items-center gap-1.5 text-slate-700 whitespace-nowrap">
                                                    {(() => {
                                                        const CatIcon = SLUG_ICONS[servicio.categoria?.slug] ?? Briefcase;
                                                        return <CatIcon size={12} className="text-slate-500 shrink-0" />;
                                                    })()}
                                                    <span>{servicio.categoria?.nombre}</span>
                                                </div>
                                            </div>

                                            {/* Info */}
                                            <div className="flex-1 flex flex-col">
                                                {/* Sprint share-prov smoke ajuste 3 (PO 2026-11-11) —
                                                    título clicable que abre la ficha pública (igual que
                                                    el botón "Ver" abajo, nuevo target=_blank consistente). */}
                                                <h3 className="text-lg font-semibold text-slate-900 mb-1">
                                                    <Link
                                                        href={`/servicio/${servicio.id}`}
                                                        target="_blank"
                                                        className="hover:text-accent-700 hover:underline focus:outline-none focus:underline"
                                                    >
                                                        {servicio.titulo}
                                                    </Link>
                                                </h3>
                                                <div className="flex items-center gap-4 text-sm text-slate-500 font-medium mb-3">
                                                    <span className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">${servicio.precio_desde?.toLocaleString('es-CL')} / {servicio.unidad_precio}</span>
                                                    <span className="flex items-center gap-1 text-slate-500"><Eye size={14} /> {servicio.vistas || 0} vistas</span>
                                                </div>

                                                {/* Actions */}
                                                <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                                                    <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 mr-auto">
                                                        <input
                                                            type="checkbox"
                                                            className="sr-only peer"
                                                            checked={servicio.activo}
                                                            onChange={() => toggleServiceStatus(servicio.id, servicio.activo)}
                                                        />
                                                        <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent-600 relative"></div>
                                                        <span className="text-sm font-medium text-slate-700">{servicio.activo ? 'Activo' : 'Pausado'}</span>
                                                    </label>

                                                    <Link
                                                        href={`/servicio/${servicio.id}`}
                                                        target="_blank"
                                                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors flex items-center gap-1.5 text-sm font-semibold"
                                                    >
                                                        <ExternalLink size={16} /> <span className="hidden sm:inline">Ver</span>
                                                    </Link>
                                                    <button
                                                        onClick={() => { setEditingServiceId(servicio.id); setIsServiceModalOpen(true); }}
                                                        aria-label="Agregar más detalles"
                                                        className="p-2 text-accent-600 hover:text-accent-700 hover:bg-accent-50 rounded-xl transition-colors tooltip flex items-center gap-1.5 text-sm font-semibold"
                                                    >
                                                        <Edit size={16} /> <span className="hidden sm:inline">Agregar más detalles</span>
                                                    </button>
                                                    <button
                                                        onClick={() => deleteService(servicio.id)}
                                                        className="p-2 text-danger-500 hover:text-danger-600 hover:bg-danger-50 rounded-xl transition-colors tooltip flex items-center gap-1.5 text-sm font-semibold"
                                                    >
                                                        <Trash2 size={16} /> <span className="hidden sm:inline">Eliminar</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                </>
                            )}

                            <ServiceFormModal
                                isOpen={isServiceModalOpen}
                                onClose={() => setIsServiceModalOpen(false)}
                                proveedorId={proveedor.id}
                                existingServiceId={editingServiceId}
                                onSuccess={() => loadTabData('servicios', proveedor.id, proveedor.auth_user_id)}
                            />

                            {/* Sprint prim-serv-b (2026-12-04) — wizard corto
                                para servicio NUEVO. ServiceFormModal queda
                                para edición ("Agregar más detalles"). */}
                            <PrimerServicioWizard
                                isOpen={isPrimerServicioOpen}
                                onClose={() => setIsPrimerServicioOpen(false)}
                                proveedor={{
                                    id: proveedor.id,
                                    auth_user_id: proveedor.auth_user_id,
                                    comuna: proveedor.comuna ?? null,
                                    foto_perfil: proveedor.foto_perfil ?? null,
                                    nombre_publico: proveedor.nombre_publico ?? null,
                                }}
                                onSuccess={() => {
                                    setIsPrimerServicioOpen(false);
                                    loadTabData('servicios', proveedor.id, proveedor.auth_user_id);
                                }}
                            />
                        </div>
                    )}

                    {/* MI PERFIL — refactor a 5 sub-tabs. Sigue siendo UN solo
                        <form> con UN solo saveProfile; las tabs solo dividen UI.
                        State del form se preserva al cambiar de tab porque todos
                        los useState viven en este componente, no en hijos.
                        Sticky save bar aparece SOLO si perfilDirty. */}
                    {activeTab === 'perfil' && (
                        <div className="animate-in fade-in duration-300 max-w-3xl pb-32">
                            <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
                                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Mi Perfil</h1>
                                {/* Sprint share-prov (2026-11-12) — botón primario
                                    "Compartir mi perfil" en el dashboard. Caso
                                    principal: proveedor difunde su ficha pública
                                    entre clientes via WhatsApp / copiar / share
                                    nativo. Solo visible si el proveedor ya tiene
                                    id en context (hidratación completa). */}
                                {proveedorRow?.id && (
                                    <ShareButtons
                                        shareUrl={getCanonicalUrl(`/proveedor/${proveedorRow.id}`)}
                                        tipo="proveedor_dashboard"
                                        entidadId={proveedorRow.id}
                                    />
                                )}
                            </div>

                            {/* Sub-tabs nav. Scroll horizontal en mobile si no
                                entran (spec: no colapsar a dropdown). */}
                            <div className="mb-6 border-b border-slate-200 overflow-x-auto hide-scrollbar">
                                <nav className="flex gap-1 min-w-max">
                                    {PERFIL_TABS.map(t => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => handlePerfilTabChange(t.id)}
                                            className={`relative px-4 py-3 font-semibold text-sm whitespace-nowrap border-b-2 transition-all ${perfilTab === t.id ? 'border-accent-600 text-accent-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                                        >
                                            {t.label}
                                            {perfilTabErrors.has(t.id) && (
                                                <span
                                                    aria-label="Tiene errores de validación"
                                                    className="ml-1.5 inline-block w-1.5 h-1.5 bg-danger-500 rounded-full align-middle"
                                                />
                                            )}
                                        </button>
                                    ))}
                                </nav>
                            </div>

                            <form id="perfil-form" onSubmit={saveProfile} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

                                {/* ════════════════════════════════════════
                                    TAB: IDENTIDAD
                                    Avatar + Nombre legal/publico + Verificacion
                                    + Tipo de Cuenta (Persona Natural / Empresa)
                                    ════════════════════════════════════════ */}
                                {perfilTab === 'identidad' && (
                                    <>
                                        {/* Avatar Section */}
                                        <div className="p-8 border-b border-slate-100 flex flex-col sm:flex-row items-center gap-6 bg-slate-50/50">
                                            <div className="relative">
                                                <div className="w-24 h-24 rounded-full bg-slate-200 overflow-hidden border-4 border-white shadow-sm flex items-center justify-center text-slate-500">
                                                    {fotoPerfil ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img src={fotoPerfil} alt="Avatar" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <UserIcon size={40} />
                                                    )}
                                                </div>
                                                <label className="absolute bottom-0 right-0 w-8 h-8 bg-white rounded-full border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 cursor-pointer hover:text-accent-700 hover:border-accent-600 transition-colors">
                                                    {uploadingAvatar ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
                                                    <input type="file" className="hidden" accept="image/*" onChange={uploadAvatar} disabled={uploadingAvatar} />
                                                </label>
                                            </div>
                                            <div className="text-center sm:text-left">
                                                <h3 className="font-semibold text-slate-900 text-lg flex items-center justify-center sm:justify-start gap-2">
                                                    {proveedor.nombre} {proveedor.apellido_p}
                                                    <span className="text-slate-500"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg></span>
                                                </h3>
                                                <p className="text-slate-500 text-sm mt-1">Proveedor desde {new Date(proveedor.created_at).getFullYear()}</p>
                                            </div>
                                        </div>

                                        <div className="p-6 sm:p-8 space-y-6">
                                            {/* Datos legales (no editables) + nombre público */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div className="opacity-70">
                                                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nombre legal</label>
                                                    <div className="bg-slate-100 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium flex items-center justify-between">
                                                        {proveedor.nombre} {proveedor.apellido_p} {proveedor.apellido_m}
                                                        <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                                                    </div>
                                                    <p className="text-[11px] text-slate-500 mt-1">Datos de registro. No se muestran públicamente.</p>
                                                </div>
                                                <div>
                                                    <label htmlFor="nombre-publico" className="block text-sm font-semibold text-slate-700 mb-1.5">Nombre público</label>
                                                    <input
                                                        id="nombre-publico"
                                                        name="nombre-publico"
                                                        autoComplete="off"
                                                        type="text"
                                                        value={nombrePublico}
                                                        onChange={e => setNombrePublico(e.target.value)}
                                                        placeholder={`${proveedor.nombre} ${proveedor.apellido_p}`}
                                                        maxLength={60}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent-600 focus:border-accent-600 outline-none"
                                                    />
                                                    <p className="text-[11px] text-slate-500 mt-1">Así te verán los clientes en tu perfil y servicios.</p>
                                                </div>
                                            </div>

                                            {/* === P12: VERIFICACIÓN DE IDENTIDAD === */}
                                            <div id="verificacion-section" className="border border-slate-200 rounded-2xl overflow-hidden">
                                                <div className="flex items-center gap-3 p-5 border-b border-slate-100 bg-slate-50/50">
                                                    {verificacionEstado === 'aprobado'
                                                        ? <ShieldCheck size={22} className="text-accent-600" />
                                                        : verificacionEstado === 'rechazado'
                                                            ? <ShieldX size={22} className="text-danger-500" />
                                                            : <Shield size={22} className="text-slate-500" />
                                                    }
                                            <div className="flex-1">
                                                <h3 className="font-semibold text-slate-900 text-sm">Verificación de Identidad</h3>
                                                <p className="text-xs text-slate-500 mt-0.5">Confirma tu identidad con tu RUT y una foto de tu carnet</p>
                                            </div>
                                            {verificacionEstado === 'aprobado' && (
                                                <span className="bg-accent-100 text-accent-600 text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full">Verificado</span>
                                            )}
                                            {verificacionEstado === 'pendiente' && (
                                                <span className="bg-warning-100 text-warning-700 text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1.5">
                                                    <span className="w-1.5 h-1.5 bg-warning-500 rounded-full animate-pulse" />
                                                    En revisión
                                                </span>
                                            )}
                                            {verificacionEstado === 'rechazado' && (
                                                <span className="bg-danger-100 text-danger-700 text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full">Rechazado</span>
                                            )}
                                        </div>

                                        <div className="p-5">
                                            {/* ESTADO: aprobado */}
                                            {verificacionEstado === 'aprobado' && (
                                                <div className="flex items-center gap-3 text-accent-600">
                                                    <CheckCircle size={20} className="shrink-0" />
                                                    <div>
                                                        <p className="font-semibold text-sm">Identidad verificada</p>
                                                        <p className="text-xs text-accent-600 mt-0.5">Tu RUT <span className="font-mono font-semibold">{rutInput}</span> fue validado por el equipo de Pawnecta.</p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* ESTADO: pendiente — warning (en espera de decisión admin) */}
                                            {verificacionEstado === 'pendiente' && (
                                                <div className="flex items-center gap-3 text-warning-700 bg-warning-50 rounded-xl p-4">
                                                    <Clock size={20} className="shrink-0" />
                                                    <div>
                                                        <p className="font-semibold text-sm">Solicitud enviada — en revisión</p>
                                                        <p className="text-xs text-warning-600 mt-0.5">Te avisamos por correo apenas esté revisada.</p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* ESTADO: rechazado — danger (negativo terminal, hay opción de reintentar) */}
                                            {verificacionEstado === 'rechazado' && (
                                                <div className="space-y-4">
                                                    <div className="flex items-start gap-3 bg-danger-50 border border-danger-100 rounded-xl p-4">
                                                        <XCircle size={20} className="text-danger-500 shrink-0 mt-0.5" />
                                                        <div>
                                                            <p className="font-semibold text-sm text-danger-800">Verificación rechazada</p>
                                                            {verificacionNota && <p className="text-xs text-danger-700 mt-1 leading-relaxed">{verificacionNota}</p>}
                                                        </div>
                                                    </div>
                                                    <button type="button" onClick={handleReiniciarVerificacion}
                                                        className="w-full py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium text-sm hover:bg-slate-50 transition-colors">
                                                        Volver a intentar
                                                    </button>
                                                </div>
                                            )}

                                            {/* ESTADO: sin_enviar */}
                                            {verificacionEstado === 'sin_enviar' && (
                                                <div className="space-y-4">
                                                    <div>
                                                        <label htmlFor="verif-rut" className="block text-sm font-semibold text-slate-700 mb-1.5">RUT Chileno <span className="text-red-500">*</span></label>
                                                        <input
                                                            id="verif-rut"
                                                            name="verif-rut"
                                                            autoComplete="off"
                                                            type="text"
                                                            value={rutInput}
                                                            onChange={e => {
                                                                const formatted = formatRut(e.target.value);
                                                                setRutInput(formatted);
                                                                setRutInputError('');
                                                            }}
                                                            placeholder="Ej: 12.345.678-9"
                                                            maxLength={12}
                                                            className={`w-full bg-slate-50 border rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent-600 outline-none font-mono ${rutInputError ? 'border-danger-400 focus:border-danger-400 focus:ring-danger-300' : 'border-slate-200 focus:border-accent-600'
                                                                }`}
                                                        />
                                                        {rutInputError && <p role="alert" aria-live="polite" className="text-xs text-danger-500 mt-1 font-medium">{rutInputError}</p>}
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                                            Foto del Carnet de Identidad <span className="text-red-500">*</span>
                                                            <span className="text-slate-500 font-normal ml-1">(lado con tu foto)</span>
                                                        </label>
                                                        <label className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors ${carnetPreview ? 'border-accent-600 bg-accent-50' : 'border-slate-300 hover:border-accent-600 hover:bg-accent-50'
                                                            }`}>
                                                            {carnetPreview ? (
                                                                <div className="flex items-center gap-3">
                                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                    <img src={carnetPreview} alt="Vista previa carnet" className="h-16 w-24 object-cover rounded-lg border border-accent-200" />
                                                                    <div>
                                                                        <p className="text-sm font-semibold text-accent-600">Foto lista</p>
                                                                        <p className="text-xs text-slate-500">{carnetFile?.name}</p>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <>
                                                                    <Upload size={24} className="text-slate-500" />
                                                                    <p className="text-sm text-slate-500 font-medium">Arrastra o haz click para subir la foto</p>
                                                                    <p className="text-xs text-slate-500">JPG, PNG o HEIC — Máx. 5 MB</p>
                                                                </>
                                                            )}
                                                            <input type="file" className="hidden" accept="image/*" onChange={handleCarnetChange} />
                                                        </label>
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                                            Dorso del Carnet <span className="text-red-500">*</span>
                                                            <span className="text-slate-500 font-normal ml-1">(lado trasero)</span>
                                                        </label>
                                                        <label className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors ${carnetDorsoPreview ? 'border-accent-600 bg-accent-50' : 'border-slate-300 hover:border-accent-600 hover:bg-accent-50'
                                                            }`}>
                                                            {carnetDorsoPreview ? (
                                                                <div className="flex items-center gap-3">
                                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                    <img src={carnetDorsoPreview} alt="Vista previa dorso" className="h-16 w-24 object-cover rounded-lg border border-accent-200" />
                                                                    <div>
                                                                        <p className="text-sm font-semibold text-accent-600">Foto lista</p>
                                                                        <p className="text-xs text-slate-500">{carnetDorsoFile?.name}</p>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <>
                                                                    <Upload size={24} className="text-slate-500" />
                                                                    <p className="text-sm text-slate-500 font-medium">Arrastra o haz click para subir el dorso</p>
                                                                    <p className="text-xs text-slate-500">JPG, PNG o HEIC — Máx. 5 MB</p>
                                                                </>
                                                            )}
                                                            <input type="file" className="hidden" accept="image/*" onChange={handleCarnetDorsoChange} />
                                                        </label>
                                                    </div>

                                                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex gap-2 text-xs text-blue-700">
                                                        <Shield size={14} className="shrink-0 mt-0.5" />
                                                        <span>Tu documento es tratado de forma confidencial y solo lo revisa el equipo de Pawnecta para validar tu identidad.</span>
                                                    </div>

                                                    <button type="button" onClick={handleEnviarVerificacion} disabled={uploadingCarnet}
                                                        className="w-full py-3 bg-accent-600 hover:bg-accent-700 text-white font-medium tracking-wide rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60">
                                                        {uploadingCarnet ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}
                                                        {uploadingCarnet ? 'Enviando...' : 'Enviar para verificación'}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Tipo de Entidad */}
                                    <h3 id="proveedor-tipo-cuenta-label" className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mt-8 mb-4">Tipo de Cuenta</h3>
                                    <div role="radiogroup" aria-labelledby="proveedor-tipo-cuenta-label" className="grid grid-cols-2 gap-3 mb-6">
                                        <button type="button"
                                            role="radio"
                                            aria-checked={tipoEntidad === "persona_natural"}
                                            onClick={() => setTipoEntidad("persona_natural")}
                                            className={`p-4 rounded-xl border-2 text-left transition-colors ${tipoEntidad === "persona_natural"
                                                ? "border-accent-600 bg-accent-50"
                                                : "border-slate-200 hover:border-slate-300"
                                                }`}
                                        >
                                            <p className="font-semibold text-slate-900 text-sm">Persona Natural</p>
                                        </button>
                                        <button type="button"
                                            role="radio"
                                            aria-checked={tipoEntidad === "empresa"}
                                            onClick={() => setTipoEntidad("empresa")}
                                            className={`p-4 rounded-xl border-2 text-left transition-colors ${tipoEntidad === "empresa"
                                                ? "border-accent-600 bg-accent-50"
                                                : "border-slate-200 hover:border-slate-300"
                                                }`}
                                        >
                                            <p className="font-semibold text-slate-900 text-sm">Empresa o Emprendimiento</p>
                                        </button>
                                    </div>

                                    {tipoEntidad === 'empresa' && (
                                        <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-200 mb-6">
                                            <div>
                                                <label htmlFor="razon-social" className="block text-sm font-medium text-slate-700 mb-1">Razón social *</label>
                                                <input id="razon-social" name="razon-social" autoComplete="organization" type="text" value={razonSocial} onChange={e => setRazonSocial(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                            </div>
                                            <div>
                                                <label htmlFor="rut-empresa" className="block text-sm font-medium text-slate-700 mb-1">RUT de la empresa *</label>
                                                <input id="rut-empresa" name="rut-empresa" autoComplete="off" type="text" value={rutEmpresa} onChange={e => setRutEmpresa(e.target.value)} maxLength={12} className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                            </div>
                                            <div>
                                                <label htmlFor="nombre-fantasia" className="block text-sm font-medium text-slate-700 mb-1">Nombre fantasía (marca)</label>
                                                <input id="nombre-fantasia" name="nombre-fantasia" autoComplete="organization" type="text" value={nombreFantasia} onChange={e => setNombreFantasia(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                            </div>
                                            <div>
                                                <label htmlFor="giro" className="block text-sm font-medium text-slate-700 mb-1">Giro o rubro</label>
                                                <input id="giro" name="giro" autoComplete="off" type="text" value={giro} onChange={e => setGiro(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                            </div>
                                        </div>
                                    )}
                                        </div>
                                    </>
                                )}

                                {/* ════════════════════════════════════════
                                    TAB: INFORMACIÓN
                                    Datos generales + bio + comuna + mapa + idiomas
                                    ════════════════════════════════════════ */}
                                {perfilTab === 'informacion' && (
                                    <div className="p-6 sm:p-8 space-y-6">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mb-4">Información General</h3>

                                    {tipoEntidad === 'persona_natural' && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                                            <div>
                                                <label htmlFor="ocupacion" className="block text-sm font-semibold text-slate-700 mb-1.5">Ocupación o profesión</label>
                                                <input
                                                    id="ocupacion"
                                                    name="ocupacion"
                                                    autoComplete="off"
                                                    type="text"
                                                    value={ocupacion}
                                                    onChange={e => setOcupacion(e.target.value)}
                                                    placeholder="Ej: Veterinaria, Paseadora, Bióloga..."
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent-600 focus:border-accent-600 outline-none"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Género</label>
                                                <select
                                                    value={genero}
                                                    onChange={e => setGenero(e.target.value)}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent-600 focus:border-accent-600 outline-none"
                                                >
                                                    <option value="">Prefiero no indicar</option>
                                                    <option value="mujer">Mujer</option>
                                                    <option value="hombre">Hombre</option>
                                                    <option value="no_binario">No binario</option>
                                                </select>
                                            </div>
                                        </div>
                                    )}

                                    {/* Editables */}
                                    <div>
                                        <label htmlFor="bio" className="block text-sm font-semibold text-slate-700 mb-1.5">Biografía / Acerca de mí</label>
                                        <textarea
                                            id="bio"
                                            name="bio"
                                            autoComplete="off"
                                            value={bio} onChange={e => setBio(e.target.value)}
                                            rows={6} maxLength={1000}
                                            placeholder="Cuéntale a los clientes sobre tu experiencia y amor por las mascotas..."
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-accent-600 focus:border-accent-600 outline-none resize-none"
                                        />
                                        <div className="text-right text-xs text-slate-500 mt-1">{bio?.length || 0}/1000</div>
                                    </div>

                                    <div className="relative">
                                        <label htmlFor="comuna" className="block text-sm font-semibold text-slate-700 mb-1.5">Comuna de Residencia <span className="text-red-500">*</span></label>
                                        <input
                                            id="comuna"
                                            name="comuna"
                                            autoComplete="off"
                                            type="text"
                                            value={comuna}
                                            onChange={e => { setComuna(e.target.value); setComunaOpen(true); }}
                                            onFocus={() => setComunaOpen(true)}
                                            onBlur={() => setTimeout(() => setComunaOpen(false), 150)}
                                            placeholder="Escribe tu comuna..."
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-accent-600 focus:border-accent-600 outline-none"
                                        />
                                        {comunaOpen && comuna && (
                                            <ul className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                                                {filtrarComunasPorTermino(comuna, COMUNAS_CHILE).slice(0, 8).map(c => (
                                                    <li key={c}>
                                                        <button
                                                            type="button"
                                                            className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-accent-50 hover:text-accent-600 transition-colors"
                                                            onMouseDown={() => { setComuna(c); setComunaOpen(false); }}
                                                        >
                                                            {c}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>

                                    {/* Ubicacion en el mapa — Sprint 3B. Pin opcional; si queda
                                        null, la ficha publica usa el centroide de la comuna como
                                        fallback. */}
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Ubicación en el mapa</label>
                                        <p className="text-xs text-slate-500 mb-2">Opcional. Posiciona el pin donde atiendes para que aparezcas en el mapa de búsqueda con mayor precisión que solo la comuna.</p>
                                        <LocationPicker
                                            lat={lat}
                                            lng={lng}
                                            comuna={comuna}
                                            onChange={(newLat, newLng) => {
                                                setLat(newLat);
                                                setLng(newLng);
                                            }}
                                        />
                                    </div>

                                    {/* Idiomas — multi-select por chips toggle. Movido aqui en
                                        el refactor de tabs (antes vivia entre Presencia Web
                                        y Politica de cancelacion). Reusa pattern visual de
                                        comunas_cobertura. */}
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mt-8 mb-4">Idiomas que hablo</h3>
                                    <p className="text-sm text-slate-500 mb-3">Marca los idiomas en los que puedes atender.</p>
                                    <div role="group" aria-label="Idiomas que hablo" className="flex flex-wrap gap-2">
                                        {IDIOMAS_DISPONIBLES.map((idioma) => {
                                            const activo = idiomas.includes(idioma);
                                            return (
                                                <button
                                                    key={idioma}
                                                    type="button"
                                                    aria-pressed={activo}
                                                    onClick={() => setIdiomas(prev => activo ? prev.filter(i => i !== idioma) : [...prev, idioma])}
                                                    className={
                                                        activo
                                                            ? 'flex items-center gap-1.5 bg-accent-100 text-accent-800 text-sm font-medium px-3 py-1.5 rounded-full hover:bg-accent-200 transition-colors'
                                                            : 'flex items-center gap-1.5 bg-slate-50 text-slate-600 text-sm font-medium px-3 py-1.5 rounded-full border border-slate-200 hover:bg-slate-100 transition-colors'
                                                    }
                                                >
                                                    {idioma}
                                                    {activo && <X size={12} />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    </div>
                                )}

                                {/* ════════════════════════════════════════
                                    TAB: CREDENCIALES
                                    Anios + Cert relevantes + Primera ayuda
                                    + Certificaciones y diplomas (upload)
                                    ════════════════════════════════════════ */}
                                {perfilTab === 'credenciales' && (
                                    <div className="p-6 sm:p-8 space-y-6">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mb-4">Credenciales y Confianza</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="anios-experiencia" className="block text-sm font-semibold text-slate-700 mb-1.5">Años de experiencia (Gral.)</label>
                                            <input id="anios-experiencia" name="anios-experiencia" autoComplete="off" type="number" min="0" value={aniosExperiencia} onChange={e => setAniosExperiencia(e.target.value)} placeholder="Ej: 3" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                        </div>
                                        <div>
                                            <label htmlFor="certificaciones" className="block text-sm font-semibold text-slate-700 mb-1.5">Certificaciones Relevantes</label>
                                            <input id="certificaciones" name="certificaciones" autoComplete="off" type="text" value={certificaciones} onChange={e => setCertificaciones(e.target.value)} placeholder="Ej: Adiestrador CCPDT, Auxiliar Veterinario..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                        </div>
                                    </div>
                                    <div className="mt-4">
                                        <label className="flex items-center gap-3 cursor-pointer p-4 bg-slate-50 border border-slate-200 rounded-xl w-fit">
                                            <input type="checkbox" checked={primeraAyuda} onChange={e => setPrimeraAyuda(e.target.checked)} className="w-5 h-5 rounded text-accent-700 border-slate-300 focus:ring-accent-600" />
                                            <div>
                                                <span className="text-sm font-semibold text-slate-700 block">Primeros auxilios para mascotas</span>
                                                <span className="text-xs text-slate-500 block">Tengo conocimientos en primeros auxilios veterinarios</span>
                                            </div>
                                        </label>
                                    </div>

                                    {/* Certificaciones verificables */}
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mt-8 mb-4">Certificaciones y diplomas</h3>
                                    <p className="text-sm text-slate-500 mb-4">Sube tus certificaciones para que Pawnecta las verifique. Los usuarios verán un badge de certificación verificada en tu perfil.</p>
                                    <CertificacionesSection proveedorId={proveedor.id} />
                                    </div>
                                )}

                                {/* ════════════════════════════════════════
                                    TAB: GALERÍA Y PRESENCIA
                                    Fotos del espacio + Sitio Web + redes sociales
                                    ════════════════════════════════════════ */}
                                {perfilTab === 'galeria' && (
                                    <div className="p-6 sm:p-8 space-y-6">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mb-4">Fotos de tu espacio / galería</h3>
                                    <p className="text-sm text-slate-500 mb-4">Muestra tu espacio, ambiente y forma de trabajar (Máx 8 fotos).</p>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                                        {galeria.map((url, idx) => (
                                            <div key={idx} className="aspect-square bg-slate-100 rounded-xl border border-slate-200 overflow-hidden relative group">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={url} alt={`Foto espacio ${idx + 1}`} className="absolute inset-0 w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                                                    <div className="flex justify-end">
                                                        <button type="button" onClick={() => removeGaleriaFoto(idx)} className="w-8 h-8 bg-white/90 rounded-lg flex items-center justify-center text-danger-500 hover:bg-danger-50 tooltip">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                    <div className="flex justify-between items-center bg-white/90 rounded-lg p-1">
                                                        <button type="button" disabled={idx === 0} onClick={() => moveGaleriaFoto(idx, 'left')} className="p-1 disabled:opacity-30 hover:text-accent-700">
                                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                                                        </button>
                                                        {idx === 0 && <span className="text-[10px] font-medium uppercase tracking-widest text-accent-700">PORTADA</span>}
                                                        <button type="button" disabled={idx === galeria.length - 1} onClick={() => moveGaleriaFoto(idx, 'right')} className="p-1 disabled:opacity-30 hover:text-accent-700">
                                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}

                                        {galeria.length < 8 && (
                                            <label className="aspect-square bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-accent-600 hover:bg-accent-50 transition-colors text-slate-500 hover:text-accent-700">
                                                {uploadingGaleria ? (
                                                    <Loader2 className="w-8 h-8 animate-spin" />
                                                ) : (
                                                    <>
                                                        <Camera size={24} className="mb-2" />
                                                        <span className="text-sm font-semibold">Añadir foto</span>
                                                    </>
                                                )}
                                                <input type="file" accept="image/*" className="hidden" onChange={uploadGaleriaFoto} disabled={uploadingGaleria} />
                                            </label>
                                        )}
                                    </div>

                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mt-8 mb-4">Presencia Web</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="sitio-web" className="block text-sm font-semibold text-slate-700 mb-1.5">Sitio Web</label>
                                            {/* type="text" (no "url") segun convencion CLAUDE.md: acepta www. sin https://. */}
                                            <input id="sitio-web" name="sitio-web" autoComplete="url" type="text" value={sitioWeb} onChange={e => setSitioWeb(e.target.value)} placeholder="Ej: midominio.cl o https://linktr.ee/tu-perfil" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                        </div>
                                        <div>
                                            <label htmlFor="instagram" className="block text-sm font-semibold text-slate-700 mb-1.5">Instagram</label>
                                            <input id="instagram" name="instagram" autoComplete="off" type="text" value={instagram} onChange={e => setInstagram(e.target.value)} placeholder="Ej: @tucuenta" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                        </div>
                                        <div>
                                            <label htmlFor="facebook" className="block text-sm font-semibold text-slate-700 mb-1.5">Facebook</label>
                                            <input id="facebook" name="facebook" autoComplete="off" type="text" value={facebook} onChange={e => setFacebook(e.target.value)} placeholder="Ej: tu.pagina o facebook.com/tu.pagina" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                        </div>
                                        <div>
                                            <label htmlFor="tiktok" className="block text-sm font-semibold text-slate-700 mb-1.5">TikTok</label>
                                            <input id="tiktok" name="tiktok" autoComplete="off" type="text" value={tiktok} onChange={e => setTiktok(e.target.value)} placeholder="Ej: @tucuenta" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                        </div>
                                        <div>
                                            <label htmlFor="youtube" className="block text-sm font-semibold text-slate-700 mb-1.5">YouTube</label>
                                            <input id="youtube" name="youtube" autoComplete="off" type="text" value={youtube} onChange={e => setYoutube(e.target.value)} placeholder="Ej: @tucanal o youtube.com/@tucanal" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                        </div>
                                    </div>
                                    </div>
                                )}

                                {/* ════════════════════════════════════════
                                    TAB: OPERACIÓN
                                    Politica de cancelacion + Informacion de
                                    Contacto Externo (WhatsApp / Telefono +
                                    visibilidad publica).
                                    ════════════════════════════════════════ */}
                                {perfilTab === 'operacion' && (
                                    <div className="p-6 sm:p-8 space-y-6">
                                    {/* Politica de cancelacion — select 3 niveles + nota opcional.
                                        Pawnecta no procesa pagos, asi que esto es expectativa de aviso,
                                        no clausula contractual con reembolso. */}
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mb-4">Política de cancelación</h3>
                                    <p className="text-sm text-slate-500 mb-3">Define con cuánta anticipación necesitas que te avisen si el cliente cancela.</p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="politica-cancelacion" className="block text-sm font-semibold text-slate-700 mb-1.5">Nivel</label>
                                            <select
                                                id="politica-cancelacion"
                                                name="politica-cancelacion"
                                                value={politicaCancelacion}
                                                onChange={e => setPoliticaCancelacion(e.target.value as PoliticaCancelacion | '')}
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                                            >
                                                <option value="">Sin definir</option>
                                                <option value="flexible">Flexible — aviso con 24h</option>
                                                <option value="moderada">Moderada — aviso con 48h a 7 días</option>
                                                <option value="estricta">Estricta — aviso con más de 7 días</option>
                                            </select>
                                        </div>
                                    </div>
                                    {politicaCancelacion && (
                                        <div className="mt-4">
                                            <label htmlFor="politica-cancelacion-nota" className="block text-sm font-semibold text-slate-700 mb-1.5">Nota adicional (opcional)</label>
                                            <textarea
                                                id="politica-cancelacion-nota"
                                                name="politica-cancelacion-nota"
                                                value={politicaCancelacionNota}
                                                onChange={e => setPoliticaCancelacionNota(e.target.value)}
                                                maxLength={300}
                                                rows={3}
                                                placeholder="Ej: Para servicios de hospedaje pido aviso con al menos 72h. Para paseos basta con 12h."
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm resize-none"
                                            />
                                            <p className="text-xs text-slate-500 mt-1">{politicaCancelacionNota.length}/300</p>
                                        </div>
                                    )}

                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2 mt-8 mb-4">Información de Contacto Externo</h3>

                                    <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 mb-6 flex gap-3">
                                        <div className="text-blue-500 mt-0.5"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg></div>
                                        <p className="text-sm text-blue-800 leading-relaxed">
                                            El chat interno de Pawnecta es seguro y siempre está disponible para tus clientes. Además, puedes configurar qué datos externos mostrar públicamente en tu perfil.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div className="space-y-4">
                                            <div>
                                                <label htmlFor="whatsapp" className="block text-sm font-semibold text-slate-700 mb-1.5">WhatsApp</label>
                                                <input id="whatsapp" name="whatsapp" autoComplete="tel" type="text" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="+56912345678" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                            </div>
                                            <label className="flex items-center gap-3 cursor-pointer">
                                                <input type="checkbox" checked={mostrarWhatsapp} onChange={e => setMostrarWhatsapp(e.target.checked)} className="w-5 h-5 rounded text-accent-700 border-slate-300 focus:ring-accent-600" />
                                                <span className="text-sm font-semibold text-slate-700">Mostrar botón de WhatsApp público</span>
                                            </label>
                                        </div>
                                        <div className="space-y-4">
                                            <div>
                                                <label htmlFor="telefono" className="block text-sm font-semibold text-slate-700 mb-1.5">Teléfono Alternativo</label>
                                                <input id="telefono" name="telefono" autoComplete="tel" type="text" value={telefono} onChange={e => setTelefono(e.target.value)} placeholder="+56912345678" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" />
                                            </div>
                                            <label className="flex items-center gap-3 cursor-pointer">
                                                <input type="checkbox" checked={mostrarTelefono} onChange={e => setMostrarTelefono(e.target.checked)} className="w-5 h-5 rounded text-accent-700 border-slate-300 focus:ring-accent-600" />
                                                <span className="text-sm font-semibold text-slate-700">Mostrar botón Llamar Teléfono</span>
                                            </label>
                                        </div>
                                    </div>
                                    </div>
                                )}

                            </form>

                            {/* Sticky save bar — aparece SOLO si el form esta
                                dirty. Submitea el form externo via attr `form`.
                                lg:left-[260px] respeta el sidebar fijo. */}
                            {perfilDirty && (
                                <div className="fixed left-0 right-0 lg:left-[260px] bg-white border-t border-slate-200 shadow-lg z-30 animate-in slide-in-from-bottom duration-200" style={{ bottom: 'var(--cookie-banner-h, 0px)' }}>
                                    <div className="max-w-3xl mx-auto p-4 flex items-center justify-between gap-4">
                                        <p className="text-sm font-medium text-slate-700">Tienes cambios sin guardar</p>
                                        <button
                                            type="submit"
                                            form="perfil-form"
                                            disabled={savingProfile}
                                            className="bg-accent-600 text-white font-medium tracking-wide py-3 px-6 sm:px-8 rounded-xl hover:bg-accent-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
                                        >
                                            {savingProfile && <Loader2 size={18} className="animate-spin" />}
                                            Guardar Cambios
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* EVALUACIONES */}
                    {activeTab === 'evaluaciones' && (
                        evaluacionesError ? (
                            <EstadoError
                                titulo={evaluacionesError}
                                onRetry={() => proveedor?.id && loadTabData('evaluaciones', proveedor.id, proveedor.auth_user_id)}
                            />
                        ) : (
                            <EvaluacionesTab evaluaciones={evaluaciones} proveedorId={proveedor.id} />
                        )
                    )}
                    {activeTab === 'mensajes' && (
                        <div className="animate-in fade-in duration-300 h-[calc(100vh-140px)] min-h-[500px]">
                            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm h-full flex overflow-hidden">
                                <div className={`${selectedChatId ? 'hidden sm:block' : 'block'} w-full sm:w-[320px] shrink-0 border-r border-slate-200 h-full flex flex-col`}>
                                    <div className="p-4 border-b border-slate-200 bg-slate-50">
                                        <h2 className="font-semibold text-slate-900">Bandeja de Entrada</h2>
                                    </div>
                                    <div className="flex-1 overflow-y-auto">
                                        <ConversationList
                                            userId={proveedor.auth_user_id}
                                            selectedId={selectedChatId}
                                            onSelect={setSelectedChatId}
                                        />
                                    </div>
                                </div>
                                <div className={`${!selectedChatId ? 'hidden sm:flex' : 'flex'} flex-1 flex-col bg-slate-50 h-full relative`}>
                                    {selectedChatId ? (
                                        <>
                                            <button onClick={() => setSelectedChatId(null)} className="sm:hidden absolute top-3 left-3 z-20 bg-white p-2 rounded-full shadow-md text-slate-700">← Volver</button>
                                            <MessageThread userId={proveedor.auth_user_id} conversationId={selectedChatId} />
                                        </>
                                    ) : (
                                        <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                                            <MessageSquare size={48} className="mb-4 text-slate-300" />
                                            <p>Selecciona una conversación para responder</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ESTADÍSTICAS */}
                    {activeTab === 'estadisticas' && (
                        <div className="animate-in fade-in duration-300">
                            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-8">Tus Resultados en Pawnecta</h1>

                            {/* Sprint tipo-b lote 1 (2026-09-09) — banner arriba
                                del grid cuando el hook devuelve error. Adicionalmente
                                cada card renderea <EstadoErrorCompacto /> en su valor
                                para no afirmar "0" cuando hubo fallo (regla del PO
                                "nunca afirmar ausencia cuando hubo error"). */}
                            {statsError && (
                                <div className="mb-6">
                                    <EstadoError
                                        titulo="No pudimos cargar tus métricas"
                                        onRetry={fetchStats}
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {/* STAT 1: Vistas */}
                                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col pt-5">
                                    <div className="w-10 h-10 bg-accent-50 text-accent-600 rounded-lg flex items-center justify-center mb-3"><Eye size={20} /></div>
                                    <h3 className="text-slate-900 text-3xl mb-1">
                                        {statsError ? <EstadoErrorCompacto onRetry={fetchStats} tooltip="No se pudo cargar" /> : stats.vistas}
                                    </h3>
                                    <p className="text-slate-600 text-sm font-medium mb-1">Vistas de Perfil (7 días)</p>
                                    {/* Par trend positivo/negativo con tokens semanticos: success = trend
                                        positivo o cero (mas vistas que el periodo anterior); danger = trend
                                        negativo (caida). Par bidireccional clasico del panel. */}
                                    {!statsError && stats.vistasTrend && (
                                        <p className={`text-xs font-semibold ${stats.vistasTrendValue >= 0 ? 'text-success-600' : 'text-danger-500'}`}>
                                            {stats.vistasTrend}
                                        </p>
                                    )}
                                </div>

                                {/* STAT 2: Conversaciones */}
                                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col pt-5">
                                    <div className="w-10 h-10 bg-accent-50 text-accent-600 rounded-lg flex items-center justify-center mb-3"><MessageSquare size={20} /></div>
                                    <h3 className="text-slate-900 text-3xl mb-1">
                                        {statsError ? <EstadoErrorCompacto onRetry={fetchStats} tooltip="No se pudo cargar" /> : stats.consultas}
                                    </h3>
                                    <p className="text-slate-600 text-sm font-medium">Nuevos mensajes (30 días)</p>
                                </div>

                                {/* STAT 3: WhatsApp Clicks */}
                                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col pt-5">
                                    <div className="w-10 h-10 bg-[#25D366]/10 text-[#25D366] rounded-lg flex items-center justify-center mb-3">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                                    </div>
                                    <h3 className="text-slate-900 text-3xl mb-1">
                                        {statsError ? <EstadoErrorCompacto onRetry={fetchStats} tooltip="No se pudo cargar" /> : stats.whatsappClicks}
                                    </h3>
                                    <p className="text-slate-600 text-sm font-medium">Clics en WhatsApp (30 días)</p>
                                </div>

                                {/* STAT: Contactos totales */}
                                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col pt-5">
                                    <div className="w-10 h-10 bg-accent-50 text-accent-600 rounded-lg flex items-center justify-center mb-3">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                                    </div>
                                    <h3 className="text-slate-900 text-3xl mb-1">
                                        {statsError ? <EstadoErrorCompacto onRetry={fetchStats} tooltip="No se pudo cargar" /> : stats.contactosTotal}
                                    </h3>
                                    <p className="text-slate-600 text-sm font-medium">Contactos recibidos (30 días)</p>
                                    <p className="text-xs text-slate-500 mt-1">Mensajes + WhatsApp + Llamadas</p>
                                </div>

                                {/* STAT 4: Tasa de Conversión */}
                                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col pt-5">
                                    <div className="w-10 h-10 bg-accent-50 text-accent-600 rounded-lg flex items-center justify-center mb-3">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
                                    </div>
                                    <h3 className="text-slate-900 text-3xl mb-1">
                                        {statsError ? <EstadoErrorCompacto onRetry={fetchStats} tooltip="No se pudo cargar" /> : stats.conversionRate}
                                    </h3>
                                    <p className="text-slate-600 text-sm font-medium">Tasa de conversión</p>
                                    <p className="text-xs font-semibold text-slate-500 mt-1">
                                        (Contactos / Vistas)
                                    </p>
                                </div>

                                {/* STAT 5: Rating */}
                                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col pt-5">
                                    <div className="w-10 h-10 bg-accent-50 text-accent-600 rounded-lg flex items-center justify-center mb-3"><Star size={20} /></div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="text-slate-900 text-3xl">
                                            {statsError ? <EstadoErrorCompacto onRetry={fetchStats} tooltip="No se pudo cargar" /> : stats.ratingAvg}
                                        </h3>
                                        {!statsError && (
                                            <div className="flex text-amber-400">
                                                <Star size={20} fill="currentColor" />
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-slate-600 text-sm font-medium">
                                        Rating promedio {statsError ? '' : `(${stats.evalCount} reseñas)`}
                                    </p>
                                </div>
                            </div>

                        </div>
                    )}

                    {/* SOLICITUDES (Sprint 3 agendamiento) — lista de
                        agendamientos recibidos. Pendientes primero. RLS ya
                        restringe a las del proveedor logueado. */}
                    {activeTab === 'solicitudes' && (
                        <div className="animate-in fade-in duration-300 max-w-3xl">
                            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">Reservas y solicitudes</h1>
                            <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                                Aquí ves las reservas confirmadas al instante y las solicitudes que necesitan tu respuesta.
                            </p>

                            {solicitudes.length === 0 ? (
                                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
                                    <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Calendar size={32} />
                                    </div>
                                    <h3 className="text-lg font-semibold text-slate-900 mb-2">Todavía no tienes reservas ni solicitudes</h3>
                                    <p className="text-sm text-slate-500 max-w-md mx-auto">
                                        Aparecerán aquí cuando algún tutor reserve en uno de tus servicios. Asegúrate de tener las reservas activas en al menos un servicio.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {solicitudes.map(sol => {
                                        const tutor = Array.isArray(sol.tutor) ? sol.tutor[0] : sol.tutor;
                                        const servicio = Array.isArray(sol.servicio) ? sol.servicio[0] : sol.servicio;
                                        // Feature mascotas: puede venir null si mascota_id era null o si el
                                        // join no encontró la fila (mascota eliminada tras la solicitud).
                                        const mascota = Array.isArray(sol.mascota) ? sol.mascota[0] : sol.mascota;
                                        // Nota: el calculo de edad + toda la ficha rica de mascota
                                        // vive ahora en components/Mascota/FichaMascota — usado tambien
                                        // en el modal read-only del tutor en /usuario/mascotas.
                                        const isPendiente = sol.estado === 'pendiente';
                                        const isConfirmada = sol.estado === 'confirmada';
                                        const isCancelada = sol.estado === 'cancelada';
                                        const isCanceladaProveedor = sol.estado === 'cancelada_proveedor';
                                        const isLoading = solicitudActionId === sol.id;
                                        const nota = solicitudNotas[sol.id] ?? '';
                                        const motivoCancel = motivoCancelacion[sol.id] ?? '';
                                        const cancelFormAbierto = cancelandoId === sol.id;

                                        // Branching de formato segun variante.
                                        //   V4b (cuidado a domicilio horas):  modo_tarifa='horas' + duracion
                                        //   V2/V4a (rango noches):            fecha_fin presente
                                        //   V1 (puntual):                     else
                                        const fechaPreferida = (() => {
                                            if (sol.modo_tarifa === 'horas' && sol.duracion_horas) {
                                                return formatPuntualConDuracion(sol.fecha_preferida, sol.duracion_horas);
                                            }
                                            if (sol.fecha_fin) {
                                                return formatRangoNoches(sol.fecha_preferida, sol.fecha_fin);
                                            }
                                            return formatFechaPreferida(sol.fecha_preferida);
                                        })();
                                        const respondidoAt = formatFechaCorta(sol.respondido_at);

                                        // Fase 2: modalidad solo cuando el INSERT la
                                        // pobló. Ola 1: direccion estructurada con
                                        // fallback a direccion_servicio legacy.
                                        const modalidadLabel = sol.modalidad_elegida
                                            ? MODALIDAD_LABELS[sol.modalidad_elegida as ModalidadCuidado] ?? null
                                            : null;
                                        const direccionLinea = formatDireccionLinea({
                                            region: sol.region,
                                            comuna: sol.comuna,
                                            calle: sol.calle,
                                            numero: sol.numero,
                                            direccion_info: sol.direccion_info,
                                            direccion_servicio: sol.direccion_servicio,
                                        });
                                        const direccionInfo = sol.direccion_info;

                                        // Badge de estado de solicitud (vista del proveedor) con tokens
                                        // semanticos, mismo mapeo que mis-solicitudes.tsx (vista del tutor).
                                        // Estado confirmada estaba en accent tras el rollout de color; migrado
                                        // ahora a success para separar marca (accent) de estado positivo (success).
                                        const estadoBadge = (() => {
                                            switch (sol.estado) {
                                                case 'confirmada':
                                                    return <span className="inline-flex items-center gap-1 bg-success-50 text-success-700 border border-success-100 text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-widest"><CheckCircle size={12} /> Confirmada</span>;
                                                case 'rechazada':
                                                    return <span className="inline-flex items-center gap-1 bg-danger-50 text-danger-700 border border-danger-100 text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-widest"><XCircle size={12} /> Rechazada</span>;
                                                case 'cancelada':
                                                    return <span className="inline-flex items-center gap-1 bg-slate-50 text-slate-500 border border-slate-200 text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-widest">Cancelada por el tutor</span>;
                                                case 'cancelada_proveedor':
                                                    return <span className="inline-flex items-center gap-1 bg-slate-50 text-slate-500 border border-slate-200 text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-widest"><XCircle size={12} /> Cancelada por ti</span>;
                                                default:
                                                    return <span className="inline-flex items-center gap-1 bg-warning-50 text-warning-700 border border-warning-100 text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-widest"><Clock size={12} /> Pendiente</span>;
                                            }
                                        })();

                                        // Nombre del tutor: preferir la denormalizacion en la
                                        // fila del agendamiento (F1 patron espejo de
                                        // evaluaciones.nombre_autor). Fallback al join solo
                                        // por si algun dia se aplica una policy cross-role
                                        // — hoy el join devuelve null (RLS owner-only en
                                        // usuarios_buscadores). Ultimo fallback "Tutor" para
                                        // filas historicas sin backfill.
                                        const tutorNombre = sol.tutor_nombre || tutor?.nombre || 'Tutor';
                                        // Iniciales = primeros dos tokens del nombre.
                                        const tutorIniciales = (() => {
                                            const tokens = tutorNombre.trim().split(/\s+/).filter(Boolean);
                                            if (tokens.length === 0) return '?';
                                            if (tokens.length === 1) return tokens[0][0].toUpperCase();
                                            return (tokens[0][0] + tokens[1][0]).toUpperCase();
                                        })();

                                        return (
                                            <div key={sol.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                                                {/* Header: tutor + servicio + estado */}
                                                <div className="flex items-start justify-between gap-3 mb-4">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className="w-10 h-10 rounded-full bg-accent-50 text-accent-700 flex items-center justify-center font-semibold text-sm shrink-0">
                                                            {tutorIniciales}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-semibold text-slate-900 truncate">
                                                                {tutorNombre}
                                                            </p>
                                                            <p className="text-xs text-slate-500 truncate">
                                                                {servicio?.titulo || 'Servicio eliminado'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0">{estadoBadge}</div>
                                                </div>

                                                {/* Fecha preferida (formato segun variante) */}
                                                <div className="flex items-center gap-2 text-sm text-slate-700 mb-3">
                                                    <Calendar size={15} className="text-slate-500 shrink-0" />
                                                    <span>{fechaPreferida}</span>
                                                </div>

                                                {/* Modalidad — Fase 2: solo si el tutor la eligio */}
                                                {modalidadLabel && (
                                                    <div className="flex items-center gap-2 text-sm text-slate-700 mb-3">
                                                        <MapPin size={15} className="text-slate-500 shrink-0" />
                                                        <span>{modalidadLabel}</span>
                                                    </div>
                                                )}

                                                {/* Direccion — V4a/V4b (modalidad casa_tutor).
                                                    Ola 1: formato estructurado + info adicional
                                                    opcional en italica. */}
                                                {direccionLinea && (
                                                    <div className="flex items-start gap-2 text-sm text-slate-700 mb-3">
                                                        <Home size={15} className="text-slate-500 shrink-0 mt-0.5" />
                                                        <div>
                                                            <span className="whitespace-pre-wrap">{direccionLinea}</span>
                                                            {direccionInfo && <p className="text-xs text-slate-500 italic mt-0.5">{direccionInfo}</p>}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Ficha de la mascota — Feature "fichas de mascotas → solicitud".
                                                    Densidad COMPLETA (el proveedor decide si acepta, necesita todo).
                                                    - Si mascota_id joineó: tarjeta rica con nombre, especie/raza,
                                                      edad calculada, sexo, condiciones médicas, trato especial y foto.
                                                    - Si joined es null pero hay texto libre: fallback compacto.
                                                    - Si no hay nada: sin tarjeta (retrocompat con solicitudes viejas). */}
                                                {mascota ? (
                                                    <div className="mb-3">
                                                        <FichaMascota mascota={mascota} />
                                                    </div>
                                                ) : sol.tipo_mascota_texto ? (
                                                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mb-3">
                                                        <p className="text-[11px] uppercase tracking-widest text-slate-500 font-medium mb-1 flex items-center gap-1.5">
                                                            <PawPrint size={12} /> Mascota
                                                        </p>
                                                        <p className="text-sm text-slate-700 leading-relaxed">{sol.tipo_mascota_texto}</p>
                                                    </div>
                                                ) : null}

                                                {/* Mensaje del tutor */}
                                                {sol.mensaje && (
                                                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mb-3">
                                                        <p className="text-[11px] uppercase tracking-widest text-slate-500 font-medium mb-1">Mensaje del tutor</p>
                                                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{sol.mensaje}</p>
                                                    </div>
                                                )}

                                                {/* Respuesta del proveedor (estados ya resueltos) */}
                                                {!isPendiente && !isCancelada && (sol.nota_proveedor || respondidoAt) && (
                                                    <div className={`rounded-xl p-3 border mb-3 ${
                                                        isCanceladaProveedor
                                                            ? 'bg-slate-50 border-slate-200'
                                                            : 'bg-accent-50/50 border-accent-100'
                                                    }`}>
                                                        <p className={`text-[11px] uppercase tracking-widest font-medium mb-1 ${
                                                            isCanceladaProveedor ? 'text-slate-500' : 'text-accent-700'
                                                        }`}>
                                                            {isCanceladaProveedor
                                                                ? `Motivo de la cancelación${respondidoAt ? ` · ${respondidoAt}` : ''}`
                                                                : `Tu respuesta${respondidoAt ? ` · ${respondidoAt}` : ''}`}
                                                        </p>
                                                        {sol.nota_proveedor
                                                            ? <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{sol.nota_proveedor}</p>
                                                            : <p className="text-sm text-slate-500 italic">Sin nota adicional</p>}
                                                    </div>
                                                )}

                                                {/* Acciones para reservas confirmadas — cancelar con nota
                                                    obligatoria. Aparece para toda confirmada (F1 auto o
                                                    resolucion pendiente→confirmada del flujo viejo).
                                                    El motivo es obligatorio a nivel BD (CHECK
                                                    agendamientos_cancelada_proveedor_nota_check). */}
                                                {isConfirmada && (
                                                    <div className="border-t border-slate-100 pt-4 mt-4">
                                                        {!cancelFormAbierto ? (
                                                            <div className="flex justify-end">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setCancelandoId(sol.id)}
                                                                    disabled={isLoading}
                                                                    className="text-xs font-medium text-danger-600 hover:text-danger-700 hover:bg-danger-50 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                                                                >
                                                                    Cancelar reserva
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-3 bg-danger-50/40 rounded-xl p-3 border border-danger-100">
                                                                <div>
                                                                    <label htmlFor={`cancel-motivo-${sol.id}`} className="block text-xs font-semibold text-slate-700 mb-1.5">
                                                                        Motivo de la cancelación <span className="text-danger-600">*</span>
                                                                    </label>
                                                                    <textarea
                                                                        id={`cancel-motivo-${sol.id}`}
                                                                        value={motivoCancel}
                                                                        onChange={e => setMotivoCancelacion(prev => ({ ...prev, [sol.id]: e.target.value }))}
                                                                        placeholder="Ej: tuve un imprevisto y no puedo atender esa hora. Disculpas."
                                                                        rows={2}
                                                                        maxLength={500}
                                                                        disabled={isLoading}
                                                                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-danger-500 focus:border-danger-500 transition-colors resize-none disabled:opacity-60"
                                                                    />
                                                                    <p className="text-[11px] text-slate-500 mt-1">
                                                                        El tutor va a recibir este mensaje por email — sé claro y cortés.
                                                                    </p>
                                                                </div>
                                                                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setCancelandoId(null);
                                                                            setMotivoCancelacion(prev => {
                                                                                const next = { ...prev };
                                                                                delete next[sol.id];
                                                                                return next;
                                                                            });
                                                                        }}
                                                                        disabled={isLoading}
                                                                        className="px-3 py-1.5 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
                                                                    >
                                                                        Volver
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleCancelarProveedor(sol.id)}
                                                                        disabled={isLoading || !motivoCancel.trim()}
                                                                        className="bg-danger-600 hover:bg-danger-700 text-white font-medium py-1.5 px-4 rounded-lg transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
                                                                    >
                                                                        {isLoading && <Loader2 size={14} className="animate-spin" />}
                                                                        Confirmar cancelación
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Acciones para pendientes */}
                                                {isPendiente && (
                                                    <div className="border-t border-slate-100 pt-4 mt-4 space-y-3">
                                                        <textarea
                                                            value={nota}
                                                            onChange={e => setSolicitudNotas(prev => ({ ...prev, [sol.id]: e.target.value }))}
                                                            placeholder="Agrega una nota para el tutor, ej: instrucciones específicas, requisitos, etc."
                                                            rows={2}
                                                            maxLength={500}
                                                            disabled={isLoading}
                                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white transition-colors resize-none disabled:opacity-60"
                                                        />
                                                        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleResponderSolicitud(sol.id, 'rechazada')}
                                                                disabled={isLoading}
                                                                className="px-4 py-2 text-sm font-semibold text-danger-600 border border-danger-300 hover:bg-danger-50 rounded-xl transition-colors disabled:opacity-50"
                                                            >
                                                                Rechazar
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleResponderSolicitud(sol.id, 'confirmada')}
                                                                disabled={isLoading}
                                                                className="bg-accent-600 hover:bg-accent-700 text-white font-medium tracking-wide py-2 px-5 rounded-xl transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
                                                            >
                                                                {isLoading && <Loader2 size={14} className="animate-spin" />}
                                                                Confirmar
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                </div>
            </div>
            <VerificationGateModal
                isOpen={showVerificationGate}
                onClose={() => setShowVerificationGate(false)}
                verificacionEstado={verificacionEstado}
                verificacionNota={verificacionNota}
                onGoToVerification={handleGoToVerification}
            />
            <ConfirmDialog
                open={confirmDialog.open}
                title={confirmDialog.title}
                message={confirmDialog.message}
                confirmLabel={confirmDialog.confirmLabel}
                variant={confirmDialog.variant}
                loading={actionLoading}
                onConfirm={confirmDialog.onConfirm}
                onCancel={closeConfirm}
            />
            {/* Sprint toast-fix (2026-09-04) — Toaster local removido.
                Sonner es global: los toast() se enrutan al canonico
                de pages/_app.tsx:80. NO REAGREGAR (crea duplicado). */}
        </>
    );
}
