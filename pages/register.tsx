import React, { useState, useRef, useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/router";
import {
  Search, Briefcase, CheckCircle2, Eye, EyeOff, ArrowLeft, Loader2,
  Stethoscope, Car, Scissors, GraduationCap, Home, Sun, Footprints, MapPin, Camera, Check, Circle
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { validateRut, formatRut } from "../lib/rutValidation";
import { resetInactivityTimer } from "../lib/sessionTimeout";
import { COMUNAS_CHILE, filtrarComunasPorTermino } from "../lib/comunas";
import { trackEvent } from "../lib/gtag";
import { trackRegistration } from "../lib/metaPixel";
import { getCurrentAttribution, clearAttribution } from "../lib/campaignAttribution";

const CATEGORIA_ICONS: Record<string, React.ElementType> = {
  veterinario: Stethoscope,
  traslado: Car,
  peluqueria: Scissors,
  adiestramiento: GraduationCap,
  hospedaje: Home,
  guarderia: Sun,
  paseos: Footprints,
  domicilio: MapPin,
  fotografia: Camera,
};

type Role = "usuario" | "proveedor";

// Sprint fix-cat-reg (2026-12-04) — la lista de categorías del selector
// de registro se lee de `categorias_servicio` activas (misma fuente que
// CategorySlider). Lista fija previa (9 items) quedaba sin "Servicios
// funerarios" + "Etología y Conducta" + label "Peluquería" obsoleto;
// proveedor funerario o etólogo no podía registrarse.
//
// Convenciones:
// - Fallback estático durante la carga inicial (evita CLS del select
//   vacío); se reemplaza en el useEffect por los datos reales de BD.
// - `activa=true` + `orden ASC` igual que CategorySlider del home.
// - Rollback seguro: si la fetch falla, dejamos el fallback estático
//   que hoy es "los 9 slugs mínimos históricos" + los 2 que faltaban
//   ("etologia", "servicios-funerarios") hardcoded hasta que la BD
//   responda. Mejor servir 11 opciones conocidas que un select vacío.
interface CategoriaOption { value: string; label: string }
const CATEGORIES_FALLBACK: CategoriaOption[] = [
  { value: 'cuidado', label: 'Cuidado y Hospedaje' },
  { value: 'guarderia', label: 'Guardería Diurna' },
  { value: 'paseos', label: 'Paseo de Perros' },
  { value: 'peluqueria', label: 'Peluquería Canina/Felina' },
  { value: 'adiestramiento', label: 'Adiestramiento' },
  { value: 'veterinario', label: 'Veterinario a Domicilio' },
  { value: 'etologia', label: 'Etología y Conducta' },
  { value: 'traslado', label: 'Traslado' },
  { value: 'fotografia', label: 'Fotografía de Mascotas' },
  { value: 'retratos', label: 'Retratos de Mascotas' },
  { value: 'servicios-funerarios', label: 'Servicios funerarios' },
];


export default function RegisterWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Role
  const [rol, setRol] = useState<Role | null>(null);

  // Step 2: Personal Info
  const [nombre, setNombre] = useState('');
  const [tipoEntidad, setTipoEntidad] = useState<'persona_natural' | 'empresa'>('persona_natural');
  const [razonSocial, setRazonSocial] = useState('');
  const [rutEmpresa, setRutEmpresa] = useState('');
  const [nombreFantasia, setNombreFantasia] = useState('');
  const [giro, setGiro] = useState('');
  const [apellidoP, setApellidoP] = useState('');
  const [apellidoM, setApellidoM] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

  const [passwordConfirmError, setPasswordConfirmError] = useState('');
  // Error inline del password separado del banner global — el usuario ve
  // la validacion "minimo 8 caracteres" pegada al campo al hacer blur, sin
  // depender del scroll al banner de arriba.
  const [passwordError, setPasswordError] = useState('');

  // Sprint TUTOR-FUNNEL-PRE-CAMPAÑA (2026-11-23) F-TR-13: reenvío de email
  // de confirmación con cooldown 60s. Impacto esperado: +10-15% confirm
  // email (benchmark industria 10-20% abandono si no llega el email).
  const [resendCooldown, setResendCooldown] = useState(0);
  // Sprint TUTOR-FUNNEL fase 2 (F-TR-10 A + F-TR-12 A+C, 2026-12-03):
  // tracked post-signup para condicionar copy del Step 4 cuando el
  // welcome email falló (fetch rechazó o endpoint respondió non-ok). Se
  // puebla desde el response de /api/auth/signup. null = aún no se hizo
  // signup o el welcome no está tracked en esa response. true = enviado
  // OK. false = fail silente capturado — surface accionable al user.
  const [welcomeSent, setWelcomeSent] = useState<boolean | null>(null);
  const [resendStatus, setResendStatus] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle');

  // Step 3: Provider Info
  const [comunaQuery, setComunaQuery] = useState('');
  const [showComunaList, setShowComunaList] = useState(false);
  const [categoria, setCategoria] = useState('');
  // Sprint fix-cat-reg (2026-12-04) — lista de categorías desde BD, con
  // fallback estático para primer render + resiliencia ante fetch fail.
  const [categoriesList, setCategoriesList] = useState<CategoriaOption[]>(CATEGORIES_FALLBACK);
  const [descripcion, setDescripcion] = useState('');
  // Sprint COMUNA-ONLINE-FLAG (2026-12-10) — booleano enviado al signup
  // endpoint + persistido en proveedores.atiende_online. Default false.
  const [atiendeOnline, setAtiendeOnline] = useState(false);
  const [aceptaPolitica, setAceptaPolitica] = useState(false);

  // Sprint TIENDAS opción A PR C (2026-12-01) — captura mínima de tienda
  // en el wizard. Campos avanzados (horario editor, mapa lat/lng,
  // categorías multi-select) se completan post-signup desde el dashboard
  // del proveedor para no cargar el wizard en el primer contacto.
  const [tipoPerfil, setTipoPerfil] = useState<'servicios' | 'tienda' | 'ambos'>('servicios');
  const [tiendaTipo, setTiendaTipo] = useState<'fisica' | 'virtual' | 'ambas'>('fisica');
  const [tiendaDireccion, setTiendaDireccion] = useState('');
  const [tiendaSitioWeb, setTiendaSitioWeb] = useState('');
  const [tiendaZonaDespacho, setTiendaZonaDespacho] = useState<string[]>([]);
  // REQUISITO del PO 2026-12-01: checkbox explícito de consentimiento para
  // publicación de dirección y ubicación. Sin este check, el signup de
  // tienda NO se envía. Ver docs/planes/tiendas-directorio-opcion-a-20261201-plan.md § 10.
  const [aceptaPublicacionTienda, setAceptaPublicacionTienda] = useState(false);

  const esTiendaWizard = tipoPerfil === 'tienda' || tipoPerfil === 'ambos';
  const tiendaMuestraDireccion = esTiendaWizard && (tiendaTipo === 'fisica' || tiendaTipo === 'ambas');
  const tiendaMuestraOnline = esTiendaWizard && (tiendaTipo === 'virtual' || tiendaTipo === 'ambas');

  // Sprint 4 Fase 1 / Commit 3: los datos dinamicos por categoria se
  // capturan al crear el primer servicio (campos en servicios_publicados.detalles),
  // no en el wizard de registro. Antes esto poblaba proveedores.datos_especificos
  // — ahora deprecado.
  const comunaRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  // Setter imperativo del banner + scroll. Reemplaza al useEffect anterior
  // que solo disparaba cuando `error` CAMBIABA de string — si el usuario
  // submiteaba dos veces con el mismo error, el useEffect no re-corria y
  // el scroll no volvia a ocurrir (bug reportado por Aldo: banner arriba
  // invisible con el usuario abajo en Crear Cuenta). requestAnimationFrame
  // espera al paint para que el banner exista en el DOM antes del scroll.
  // Uso imperativo → todo setError se reemplaza por showError.
  const showError = (msg: string) => {
    setError(msg);
    if (!msg) return;
    requestAnimationFrame(() => {
      errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  // Ola 1 feat direcciones: match por "palabra empieza con" (no substring
  // "contiene") + normalizacion de tildes. Antes con 65 comunas no se
  // notaba; con 346 saltaban falsos positivos como "Vitacura" / "Quilicura"
  // al tipear "cur". Helper centralizado en lib/comunas.ts.
  const comunasFiltradas = filtrarComunasPorTermino(comunaQuery, COMUNAS_CHILE).slice(0, 8);

  // Cierra el dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (comunaRef.current && !comunaRef.current.contains(e.target as Node)) {
        setShowComunaList(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sprint orphan-fix (2026-08-18) — reset de scroll al cambiar de paso
  // del wizard. Sin esto, el browser conserva la posición vertical entre
  // renders (no hay cambio de ruta, solo de state) y el usuario aterriza
  // a media pantalla en el paso siguiente — sin ver encabezado ni
  // indicador de paso. Detectado por PO en smoke H3 y priorizado porque
  // es exactamente el formulario donde perdemos 59 personas confirmadas.
  //
  // Fallback si no hay window (SSR). behavior:'auto' (no smooth) para
  // aterrizar arriba instantáneo sin animación distractora. También
  // cubre los botones "Atrás" (setStep(1)/setStep(2)) porque el hook
  // reacciona a cualquier cambio de step, hacia adelante o hacia atrás.
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    // Sprint ANALYTICS-FUNNEL-TUTOR (2026-11-23): registro_paso_visto —
    // dispara en cada cambio de step del wizard. Permite medir drop por
    // paso sin esperar completación. Gate PL2: no-op en non-prod.
    // `rol` puede ser null en step 1 (pre-selección) — se envía vacío.
    trackEvent('registro_paso_visto', {
      step,
      role: rol || '',
    });
  }, [step, rol]);

  // Sprint TUTOR-FUNNEL-PRE-CAMPAÑA (2026-11-23) F-TR-13: cooldown countdown
  // del botón de reenvío de email. Decrementa cada segundo mientras > 0.
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // Handler de reenvío. Guard anti-doble-fire + anti-spam cooldown 60s.
  const handleResendEmail = async () => {
    if (resendCooldown > 0 || resendStatus === 'sending' || !email) return;
    setResendStatus('sending');
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email,
      });
      if (resendError) {
        console.error('Error reenviando email:', resendError);
        setResendStatus('error');
      } else {
        setResendStatus('ok');
      }
    } catch (err) {
      console.error('Exception reenviando email:', err);
      setResendStatus('error');
    } finally {
      setResendCooldown(60);
    }
  };

  // Pre-seleccionar rol desde query param ?rol=proveedor o ?rol=usuario
  useEffect(() => {
    if (!router.isReady) return;
    const queryRol = router.query.rol as string | undefined;
    if (queryRol === 'proveedor' || queryRol === 'usuario') {
      setRol(queryRol as Role);
      // Skip step 1 and go directly to step 2
      setStep(2);
    }
    // Sprint ANALYTICS-1: registro_proveedor_iniciado — captura TODOS los
    // caminos de arribo con intent proveedor en un solo punto (CTAs del
    // Header × 2, Footer, ServicePlaceholderCard "Publica gratis", direct
    // URL, etc). Fire una vez cuando router está ready + rol=proveedor.
    // Gate PL2: no-op en staging/preview/dev.
    if (queryRol === 'proveedor') {
      trackEvent('registro_proveedor_iniciado');
    }
  }, [router.isReady, router.query.rol]);

  // Pre-fill categoría y comuna desde query params (placeholder cards link aquí
  // con /register?rol=proveedor&categoria=hospedaje&comuna=Las%20Condes)
  useEffect(() => {
    if (!router.isReady) return;
    const queryCategoria = router.query.categoria as string | undefined;
    const queryComuna = router.query.comuna as string | undefined;
    if (queryCategoria) setCategoria(queryCategoria);
    if (queryComuna) setComunaQuery(queryComuna);
  }, [router.isReady, router.query.categoria, router.query.comuna]);

  // Sprint fix-cat-reg (2026-12-04) — hidratar lista de categorías desde
  // BD al mount. Fallback estático (CATEGORIES_FALLBACK) ya cubre el
  // primer render mientras resuelve. Si la fetch falla por cualquier
  // razón (RLS, red, CORS, 503 PostgREST), el fallback se queda, cero
  // regresión UX. Nuevas categorías publicadas en `categorias_servicio`
  // aparecen automáticamente sin redeploy.
  useEffect(() => {
    let cancelled = false;
    supabase
      .from('categorias_servicio')
      .select('slug, nombre')
      .eq('activa', true)
      .order('orden', { ascending: true, nullsFirst: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.warn('[register] load categorias failed, using fallback:', error.message);
          return;
        }
        if (data && data.length > 0) {
          setCategoriesList(data.map(c => ({ value: c.slug, label: c.nombre })));
        }
      });
    return () => { cancelled = true; };
  }, []);

  const proceedToStep2 = () => {
    if (!rol) {
      showError("Por favor, selecciona el tipo de cuenta que quieres crear.");
      return;
    }
    setError("");
    setStep(2);
  };

  const proceedToNextStep = () => {
    setError("");
    if (!nombre || !apellidoP || !apellidoM || !email || !password || !passwordConfirm) {
      showError("Por favor completa los campos obligatorios.");
      return;
    }
    if (password.length < 8) {
      setPasswordError("Mínimo 8 caracteres.");
      showError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== passwordConfirm) {
      setPasswordConfirmError("Las contraseñas no coinciden.");
      showError("Las contraseñas no coinciden.");
      return;
    }

    if (rol === "proveedor" && tipoEntidad === "empresa") {
      if (!razonSocial || !rutEmpresa) {
        showError("Por favor completa los campos obligatorios de tu empresa.");
        return;
      }
      if (!validateRut(rutEmpresa)) {
        showError("El RUT de la empresa no es válido.");
        return;
      }
    }

    if (rol === "proveedor") {
      setStep(3);
    } else {
      handleFinalSubmit();
    }
  };

  const handleFinalSubmit = async () => {
    setError("");

    if (rol === 'proveedor') {
      // tipo_perfil='servicios' (default) requiere categoría; tiendas puras
      // no (la taxonomía es distinta — categorias_tienda).
      if (tipoPerfil === 'servicios' && !categoria) {
        showError('Por favor selecciona tu categoría principal de servicio.');
        return;
      }
      // Validación tienda: aviso de publicación es REQUISITO (PO 2026-12-01).
      if (esTiendaWizard) {
        if (!aceptaPublicacionTienda) {
          showError('Debes aceptar que la dirección y ubicación de tu tienda serán públicas.');
          return;
        }
        if (tiendaMuestraDireccion && !tiendaDireccion.trim()) {
          showError('La dirección de la tienda es obligatoria para locales físicos o mixtos.');
          return;
        }
        if (tiendaMuestraOnline && !tiendaSitioWeb.trim()) {
          showError('El sitio web (o enlace de contacto) es obligatorio para tiendas online o mixtas.');
          return;
        }
        if (tiendaMuestraOnline && tiendaZonaDespacho.length === 0) {
          showError('Indica al menos una comuna de despacho para tiendas online o mixtas.');
          return;
        }
      }
    }

    if (rol === 'proveedor') {
      if (!comunaQuery.trim()) {
        showError('Por favor completa los campos obligatorios (Comuna).');
        return;
      }
      // Sprint COMUNA-STRICT (2026-12-10) — must-match contra la lista oficial.
      // El combobox del typeahead sugiere, pero no fuerza selección. Si el user
      // deja texto libre que no coincide con COMUNAS_CHILE, bloqueamos el submit
      // con mensaje accionable. Defensa en profundidad server-side: signup.ts +
      // complete-registration.ts rechazan con Zod refine en caso que un client
      // viejo o modificado mande texto libre.
      if (!COMUNAS_CHILE.includes(comunaQuery.trim())) {
        showError('Elige una comuna de la lista. Empieza a escribir y selecciona una sugerencia.');
        return;
      }
      // Sprint orphan-fix (2026-08-18) — validación del mínimo 50 caracteres
      // en la descripción. Antes se anunciaba "Mínimo 50 caracteres" en la
      // ayuda pero no se enforceaba — el campo submitteaba con 33/500 sin
      // bloquear. Detectado por PO en smoke H3. Fix: campo sigue OPCIONAL
      // (puede quedar vacío y avanzar) pero si el usuario escribió algo,
      // debe alcanzar el mínimo o dar error accionable. Copy consistente
      // con el texto de ayuda ("si describes tu experiencia...").
      const descTrimmed = descripcion.trim();
      if (descTrimmed.length > 0 && descTrimmed.length < 50) {
        showError(`Si describes tu experiencia debe tener al menos 50 caracteres (llevas ${descTrimmed.length}). Puedes dejar el campo vacío si prefieres agregar la descripción más tarde desde tu panel.`);
        return;
      }
      // Datos dinamicos por categoria ya no se validan en registro — se
      // llenaran cuando el proveedor cree su primer servicio (Sprint 4 Fase 1).
      if (!aceptaPolitica) {
        showError('Debes aceptar los Términos y Condiciones para continuar.');
        return;
      }
    }

    setLoading(true);

    // Timeout de seguridad: si el proceso tarda más de 30 segundos, resetea
    const safetyTimer = setTimeout(() => {
      setLoading(false);
      showError("La operación tardó demasiado. Verifica tu conexión e intenta nuevamente.");
    }, 30000);

    try {
      // Sprint ORIGEN-DE-REGISTROS (2026-12-08) — leer atribución capturada
      // en sessionStorage (ver lib/campaignAttribution.ts + pages/_app.tsx).
      // First-touch session: valores del primer pageview con UTM/src.
      const attribution = getCurrentAttribution();

      // 1. Call server-side signup API (rate-limited)
      const signupRes = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          rol,
          nombre: nombre.trim(),
          apellido_p: apellidoP.trim(),
          apellido_m: apellidoM.trim() || undefined,
          // Sprint ORIGEN-DE-REGISTROS (2026-12-08): atribución campaña —
          // 5 campos opcionales. Si attribution es null, los campos no se
          // envían (el endpoint los omite del UPDATE).
          ...(attribution ? {
            utm_source: attribution.utm_source ?? undefined,
            utm_medium: attribution.utm_medium ?? undefined,
            utm_campaign: attribution.utm_campaign ?? undefined,
            utm_content: attribution.utm_content ?? undefined,
            src_interno: attribution.src_interno ?? undefined,
          } : {}),
          ...(rol === 'proveedor' ? {
            comuna: comunaQuery.trim(),
            tipo_entidad: tipoEntidad,
            razon_social: tipoEntidad === 'empresa' ? razonSocial.trim() : undefined,
            rut_empresa: tipoEntidad === 'empresa' ? formatRut(rutEmpresa) : undefined,
            nombre_fantasia: tipoEntidad === 'empresa' ? nombreFantasia.trim() : undefined,
            giro: tipoEntidad === 'empresa' ? giro.trim() : undefined,
            // datos_especificos ya no se envia desde registro (Sprint 4 Fase 1
            // Commit 3: deprecado). Los detalles del rubro se llenan al crear
            // el primer servicio.
            descripcion: descripcion.trim() || undefined,
            // Sprint COMUNA-ONLINE-FLAG (2026-12-10). Solo enviar si true
            // (default BD es false; omitir cuando false evita UPDATE innecesario).
            ...(atiendeOnline ? { atiende_online: true } : {}),
            // Sprint TIENDAS opción A PR C (2026-12-01) — campos tienda.
            // Solo enviados si tipo_perfil !== 'servicios' (el default). El
            // backend valida + aterriza en INSERT inicial a proveedores.
            tipo_perfil: tipoPerfil,
            ...(esTiendaWizard ? {
              tienda_tipo: tiendaTipo,
              tienda_direccion: tiendaMuestraDireccion && tiendaDireccion.trim() ? tiendaDireccion.trim() : undefined,
              tienda_sitio_web: tiendaMuestraOnline && tiendaSitioWeb.trim() ? tiendaSitioWeb.trim() : undefined,
              tienda_zona_despacho: tiendaMuestraOnline && tiendaZonaDespacho.length > 0 ? tiendaZonaDespacho : undefined,
            } : {}),
          } : {}),
        }),
      });

      const signupData = await signupRes.json();

      if (!signupRes.ok) {
        if (signupRes.status === 429) {
          throw new Error('Demasiados intentos. Espera un momento antes de intentar nuevamente.');
        }
        throw new Error(signupData.error || 'Error al crear la cuenta.');
      }

      // Sprint TUTOR-FUNNEL fase 2 (F-TR-10 A + F-TR-12 A+C, 2026-12-03):
      // leer welcome_sent del response para condicionar copy del Step 4.
      // El valor es true cuando el welcome endpoint devolvió 2xx; false
      // cuando falló (rechazo de fetch o non-ok). Default false protege
      // contra response sin la key (deploy intermedio, caché, etc).
      setWelcomeSent(typeof signupData.welcome_sent === 'boolean' ? signupData.welcome_sent : null);

      // Sprint session-timeout fix-de-fix (2026-08-25) — reset del
      // marker de inactividad post-signup exitoso. Intención explícita
      // del user (submit del wizard con todos los datos válidos).
      // Cero dependencia de events del SDK. Ver `lib/sessionTimeout.ts`.
      resetInactivityTimer();

      // Sprint ANALYTICS-1: registro_proveedor_completado — ⭐ KEY EVENT
      // del funnel oferta. Fire SOLO post-success + rol=proveedor. Users
      // tutores completan signup pero no cuentan en esta conversion (métrica
      // aparte). Gate PL2: no-op en staging/preview/dev.
      //
      // Sprint META-PIXEL (2026-12-03) — paralelamente dispara
      // `CompleteRegistration` del Pixel de Meta con `content_category`
      // para separar canal proveedor vs tutor en Meta Business Suite.
      // Gates internos (prod + ID + consent marketing) viven en
      // `lib/metaPixel.ts`; acá llamamos siempre y el helper decide.
      if (rol === 'proveedor') {
        trackEvent('registro_proveedor_completado');
        // Sprint PIXEL-ADV-MATCH (2026-12-05) — pasar email para coincidencias
        // avanzadas manuales (hash SHA-256 generado en el navegador).
        trackRegistration('proveedor', email);
      }

      // Sprint ANALYTICS-FUNNEL-TUTOR (2026-11-23): registro_tutor_completado —
      // ⭐ KEY EVENT del funnel demanda. Gemelo del evento de proveedor.
      // Dispara post-success de /api/auth/signup con rol=usuario (tutor).
      if (rol === 'usuario') {
        trackEvent('registro_tutor_completado');
        trackRegistration('tutor', email);
      }

      // Sprint ORIGEN-DE-REGISTROS (2026-12-08) — limpiar atribución
      // post-signup exitoso. El valor ya quedó asociado al perfil en BD;
      // dejarlo en session confunde métricas si el user re-registra.
      clearAttribution();

      // 2. Move to Success Screen (welcome email is sent server-side)
      clearTimeout(safetyTimer);
      setStep(4);
    } catch (err: any) {
      clearTimeout(safetyTimer);
      console.error('Registration error:', err);
      showError(err.message || 'Error al completar el registro. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const getTotalSteps = () => rol === 'proveedor' ? 4 : 3;

  const inputClass = "w-full h-12 px-4 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white placeholder:text-slate-500 transition-colors";

  return (
    <>
      <Head>
        <title>Crear cuenta — Pawnecta</title>
        <meta name="description" content="Regístrate en Pawnecta. Crea tu cuenta gratis para encontrar o publicar servicios para mascotas en Chile." />
      </Head>

      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 py-10">
        <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">

          {/* Progress header */}
          <div className="bg-slate-50 border-b border-slate-100 p-6 sm:px-10 flex flex-col items-center">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Crea tu cuenta en Pawnecta</h1>
            {step < 4 && (
              <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-slate-500">
                <span className={`w-8 h-8 flex items-center justify-center rounded-full ${step >= 1 ? 'bg-accent-100 text-accent-700' : 'bg-slate-100'}`}>1</span>
                <div className={`w-10 h-[2px] ${step >= 2 ? 'bg-accent-200' : 'bg-slate-200'}`}></div>
                <span className={`w-8 h-8 flex items-center justify-center rounded-full ${step >= 2 ? 'bg-accent-100 text-accent-700' : 'bg-slate-100'}`}>2</span>

                {rol === 'proveedor' && (
                  <>
                    <div className={`w-10 h-[2px] ${step >= 3 ? 'bg-accent-200' : 'bg-slate-200'}`}></div>
                    <span className={`w-8 h-8 flex items-center justify-center rounded-full ${step >= 3 ? 'bg-accent-100 text-accent-700' : 'bg-slate-100'}`}>3</span>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="p-6 sm:px-10 sm:py-8">
            {error && (
              <div ref={errorRef} role="alert" aria-live="assertive" className="p-4 mb-6 text-sm text-danger-700 bg-danger-50 rounded-xl border border-danger-100">
                {error}
              </div>
            )}

            {/* Step 1: Role Selection */}
            {step === 1 && (
              <div className="animate-fade-in space-y-4">
                <div className="text-center mb-8">
                  <h2 className="text-lg font-semibold text-slate-700">¿Cómo quieres usar Pawnecta?</h2>
                </div>

                <div role="radiogroup" aria-label="Tipo de cuenta" className="grid md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={rol === 'usuario'}
                    onClick={() => setRol('usuario')}
                    className={`flex flex-col items-center text-center p-6 border-2 rounded-2xl transition-all ${rol === 'usuario' ? 'border-accent-600 bg-accent-50 ring-2 ring-accent-600/20' : 'border-slate-200 hover:border-accent-300'}`}
                  >
                    <div className={`p-4 rounded-full mb-4 ${rol === 'usuario' ? 'bg-accent-100 text-accent-700' : 'bg-slate-100 text-slate-600'}`}>
                      <Search size={32} />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">Busco servicios</h3>
                    <p className="text-sm text-slate-600">Encuentra proveedores verificados en tu comuna</p>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={rol === 'proveedor'}
                    onClick={() => setRol('proveedor')}
                    className={`flex flex-col items-center text-center p-6 border-2 rounded-2xl transition-all ${rol === 'proveedor' ? 'border-accent-600 bg-accent-50 ring-2 ring-accent-600/20' : 'border-slate-200 hover:border-accent-300'}`}
                  >
                    <div className={`p-4 rounded-full mb-4 ${rol === 'proveedor' ? 'bg-accent-100 text-accent-700' : 'bg-slate-100 text-slate-600'}`}>
                      <Briefcase size={32} />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">Ofrezco servicios</h3>
                    <p className="text-sm text-slate-600">Publica tus servicios y recibe consultas directo</p>
                  </button>
                </div>

                <div className="pt-6">
                  <button
                    onClick={proceedToStep2}
                    className="w-full bg-accent-600 text-white font-semibold py-4 rounded-xl hover:bg-accent-700 transition-colors"
                  >
                    Continuar
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Personal Info (Both Roles) */}
            {step === 2 && (
              <div className="animate-fade-in space-y-5">
                <h2 className="text-lg font-semibold text-slate-700 border-b border-slate-100 pb-2">Tus datos personales</h2>

                {rol === 'proveedor' && (
                  <div className="mb-6">
                    <label id="register-tipo-entidad-label" className="block text-sm font-semibold text-slate-700 mb-2">
                      Tipo de cuenta de proveedor
                    </label>
                    <div role="radiogroup" aria-labelledby="register-tipo-entidad-label" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        <p className="text-xs text-slate-500 mt-0.5">Actúas como individuo, con tu RUT personal</p>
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
                        <p className="text-xs text-slate-500 mt-0.5">SpA, EIRL, sociedad o marca registrada</p>
                      </button>
                    </div>
                  </div>
                )}

                {/* Sprint TIENDAS opción A PR C (2026-12-01) — selector tipo_perfil */}
                {rol === 'proveedor' && (
                  <div className="mb-6">
                    <label id="register-tipo-perfil-label" className="block text-sm font-semibold text-slate-700 mb-2">
                      ¿Qué quieres publicar?
                    </label>
                    <div role="radiogroup" aria-labelledby="register-tipo-perfil-label" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button type="button" role="radio" aria-checked={tipoPerfil === 'servicios'}
                        onClick={() => setTipoPerfil('servicios')}
                        className={`p-4 rounded-xl border-2 text-left transition-colors ${tipoPerfil === 'servicios' ? 'border-accent-600 bg-accent-50' : 'border-slate-200 hover:border-slate-300'}`}>
                        <p className="font-semibold text-slate-900 text-sm">Servicios</p>
                        <p className="text-xs text-slate-500 mt-0.5">Ofreces cuidado, paseos, veterinaria, etc.</p>
                      </button>
                      <button type="button" role="radio" aria-checked={tipoPerfil === 'tienda'}
                        onClick={() => setTipoPerfil('tienda')}
                        className={`p-4 rounded-xl border-2 text-left transition-colors ${tipoPerfil === 'tienda' ? 'border-accent-600 bg-accent-50' : 'border-slate-200 hover:border-slate-300'}`}>
                        <p className="font-semibold text-slate-900 text-sm">Tienda</p>
                        <p className="text-xs text-slate-500 mt-0.5">Vendes productos (física u online)</p>
                      </button>
                      <button type="button" role="radio" aria-checked={tipoPerfil === 'ambos'}
                        onClick={() => setTipoPerfil('ambos')}
                        className={`p-4 rounded-xl border-2 text-left transition-colors ${tipoPerfil === 'ambos' ? 'border-accent-600 bg-accent-50' : 'border-slate-200 hover:border-slate-300'}`}>
                        <p className="font-semibold text-slate-900 text-sm">Ambos</p>
                        <p className="text-xs text-slate-500 mt-0.5">Tienda que también ofrece servicios</p>
                      </button>
                    </div>
                  </div>
                )}

                {rol === 'proveedor' && tipoEntidad === 'empresa' && (
                  <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-200 mb-6">
                    <div>
                      <label htmlFor="razon-social" className="block text-sm font-medium text-slate-700 mb-1">Razón social *</label>
                      <input id="razon-social" name="razon-social" autoComplete="organization" type="text" value={razonSocial} onChange={e => setRazonSocial(e.target.value)} placeholder="Ej: Patitas Felices SpA" required className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="rut-empresa" className="block text-sm font-medium text-slate-700 mb-1">RUT de la empresa *</label>
                      <input id="rut-empresa" name="rut-empresa" autoComplete="off" type="text" value={rutEmpresa} onChange={e => setRutEmpresa(formatRut(e.target.value))} placeholder="Ej: 76.123.456-7" required maxLength={12} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="nombre-fantasia" className="block text-sm font-medium text-slate-700 mb-1">Nombre fantasía (marca)</label>
                      <input id="nombre-fantasia" name="nombre-fantasia" autoComplete="organization" type="text" value={nombreFantasia} onChange={e => setNombreFantasia(e.target.value)} placeholder="Ej: Patitas Felices" className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="giro" className="block text-sm font-medium text-slate-700 mb-1">Giro o rubro</label>
                      <input id="giro" name="giro" autoComplete="off" type="text" value={giro} onChange={e => setGiro(e.target.value)} placeholder="Ej: Servicios de cuidado de mascotas" className={inputClass} />
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="nombre" className="block text-sm font-medium text-slate-700 mb-1">Nombre *</label>
                    <input id="nombre" name="nombre" autoComplete="given-name" type="text" value={nombre} onChange={e => setNombre(e.target.value)} required className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="apellido-p" className="block text-sm font-medium text-slate-700 mb-1">Apellido Paterno *</label>
                    <input id="apellido-p" name="apellido-p" autoComplete="family-name" type="text" value={apellidoP} onChange={e => setApellidoP(e.target.value)} required className={inputClass} />
                  </div>
                </div>

                <div>
                  <label htmlFor="apellido-m" className="block text-sm font-medium text-slate-700 mb-1">Apellido Materno *</label>
                  <input id="apellido-m" name="apellido-m" autoComplete="family-name" type="text" value={apellidoM} onChange={e => setApellidoM(e.target.value)} required className={inputClass} />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico *</label>
                  <input id="email" name="email" autoComplete="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required className={inputClass} />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">Contraseña *</label>
                    <div className="relative">
                      <input
                        id="password"
                        name="password"
                        autoComplete="new-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={e => { setPassword(e.target.value); if (passwordError) setPasswordError(''); }}
                        onBlur={() => {
                          if (password && password.length < 8) {
                            setPasswordError('Mínimo 8 caracteres.');
                          } else {
                            setPasswordError('');
                          }
                        }}
                        required
                        minLength={8}
                        className={`${inputClass} pr-12 ${passwordError ? 'border-danger-400 focus:ring-danger-400 focus:border-danger-400' : ''}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600 transition-colors"
                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {passwordError ? (
                      <p role="alert" aria-live="polite" className="text-xs text-danger-600 mt-1 font-medium">{passwordError}</p>
                    ) : password ? (
                      /* Sprint TUTOR-FUNNEL-PRE-CAMPAÑA (2026-11-23) F-TR-4:
                         meter de fuerza inline mientras el user tipea.
                         Impacto esperado: +5-10% submit exitoso primera vez
                         (reduce back-and-forth de "rechazado por débil →
                         retipea → submit"). Reemplaza el hint estático
                         'Mínimo 8 caracteres' por un indicador dinámico. */
                      <div className="mt-2">
                        {(() => {
                          const len = password.length;
                          const hasLetter = /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(password);
                          const hasNumber = /[0-9]/.test(password);
                          const hasExtra = /[A-Z]/.test(password) || /[^A-Za-z0-9]/.test(password);
                          const score = len < 8
                            ? 0
                            : len >= 10 && hasLetter && hasNumber && hasExtra
                              ? 2
                              : hasLetter && hasNumber
                                ? 1
                                : 0;
                          const label = score === 2 ? 'Fuerte' : score === 1 ? 'Medio' : 'Débil';
                          const barColor = score === 2 ? 'bg-success-500' : score === 1 ? 'bg-accent-500' : 'bg-warning-500';
                          const textColor = score === 2 ? 'text-success-700' : score === 1 ? 'text-accent-700' : 'text-warning-700';
                          return (
                            <>
                              <div className="flex gap-1 mb-1" aria-hidden="true">
                                <div className={`flex-1 h-1 rounded ${score >= 0 ? barColor : 'bg-slate-200'}`} />
                                <div className={`flex-1 h-1 rounded ${score >= 1 ? barColor : 'bg-slate-200'}`} />
                                <div className={`flex-1 h-1 rounded ${score >= 2 ? barColor : 'bg-slate-200'}`} />
                              </div>
                              <p className={`text-xs font-medium ${textColor}`} aria-live="polite">
                                Seguridad: {label}
                              </p>
                              <ul className="text-xs text-slate-500 mt-1 space-y-0.5">
                                <li className={`flex items-center gap-1 ${len >= 8 ? 'text-success-700 line-through' : ''}`}>
                                  {len >= 8 ? <Check size={12} aria-hidden="true" /> : <Circle size={10} aria-hidden="true" className="opacity-40" />}
                                  Al menos 8 caracteres
                                </li>
                                <li className={`flex items-center gap-1 ${hasLetter && hasNumber ? 'text-success-700 line-through' : ''}`}>
                                  {hasLetter && hasNumber ? <Check size={12} aria-hidden="true" /> : <Circle size={10} aria-hidden="true" className="opacity-40" />}
                                  Mezcla letras y números
                                </li>
                              </ul>
                            </>
                          );
                        })()}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 mt-1 block">Mínimo 8 caracteres</span>
                    )}
                  </div>
                  <div>
                    <label htmlFor="password-confirm" className="block text-sm font-medium text-slate-700 mb-1">Confirmar Contraseña *</label>
                    <div className="relative">
                      <input
                        id="password-confirm"
                        name="password-confirm"
                        autoComplete="new-password"
                        type={showPasswordConfirm ? "text" : "password"}
                        value={passwordConfirm}
                        onChange={e => { setPasswordConfirm(e.target.value); if (passwordConfirmError) setPasswordConfirmError(''); }}
                        onBlur={() => {
                          if (passwordConfirm && password !== passwordConfirm) {
                            setPasswordConfirmError('Las contraseñas no coinciden.');
                          } else {
                            setPasswordConfirmError('');
                          }
                        }}
                        required
                        minLength={8}
                        className={`${inputClass} pr-12 ${passwordConfirmError ? 'border-danger-400 focus:ring-danger-400 focus:border-danger-400' : ''}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswordConfirm(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600 transition-colors"
                        aria-label={showPasswordConfirm ? "Ocultar contraseña" : "Mostrar contraseña"}
                      >
                        {showPasswordConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {passwordConfirmError && (
                      <p role="alert" aria-live="polite" className="text-xs text-danger-600 mt-1 font-medium">{passwordConfirmError}</p>
                    )}
                  </div>
                </div>

                {/* Categoría — solo proveedores que ofrezcan servicios
                    (tipo_perfil servicios o ambos). Tiendas puras no tienen
                    categoría de servicio — su taxonomía es categorias_tienda. */}
                {rol === 'proveedor' && tipoPerfil !== 'tienda' && (
                  <div>
                    <label htmlFor="register-categoria" className="block text-sm font-medium text-slate-700 mb-1">Categoría principal de servicio *</label>
                    <select
                      id="register-categoria"
                      value={categoria}
                      onChange={e => setCategoria(e.target.value)}
                      required
                      className={`${inputClass} cursor-pointer`}
                    >
                      <option value="" disabled>Selecciona una categoría</option>
                      {categoriesList.map(cat => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                      ))}
                    </select>
                    <p className="text-xs text-slate-500 mt-1">Podrás agregar más categorías desde tu panel cuando quieras.</p>
                  </div>
                )}

                <div className="pt-6 flex gap-3">
                  <button onClick={() => setStep(1)} className="w-1/3 border border-slate-300 text-slate-700 font-semibold py-4 rounded-xl hover:bg-slate-50 transition-colors">Atrás</button>
                  <button onClick={proceedToNextStep} disabled={loading} className="w-2/3 bg-accent-600 text-white font-semibold py-4 rounded-xl hover:bg-accent-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                    {loading ? (
                      <><Loader2 size={18} className="animate-spin" /> Procesando...</>
                    ) : rol === "proveedor" ? "Siguiente" : "Crear Cuenta"}
                  </button>
                </div>
                {rol === 'usuario' && (
                  <p className="text-xs text-slate-500 text-center mt-3">
                    Al crear tu cuenta aceptas los{' '}
                    <Link href="/terminos" target="_blank" className="text-accent-700 hover:underline">Términos y Condiciones</Link>
                    {' '}y la{' '}
                    <Link href="/privacidad" target="_blank" className="text-accent-700 hover:underline">Política de Privacidad</Link>.
                  </p>
                )}
              </div>
            )}

            {/* Step 3: Provider Info (Only if Provider) */}
            {step === 3 && rol === 'proveedor' && (
              <div className="animate-fade-in space-y-5">
                <h2 className="text-lg font-semibold text-slate-700 border-b border-slate-100 pb-2">Cuéntanos sobre tu servicio</h2>

                {/* Sprint COMUNA-ONLINE-FLAG (2026-12-10) — casilla booleano.
                    No cambia búsqueda por comuna; solo activa etiqueta
                    visible en perfil + ficha ("Atiendo online o en todo
                    Chile"). */}
                <div>
                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={atiendeOnline}
                      onChange={e => setAtiendeOnline(e.target.checked)}
                      className="mt-1 w-4 h-4 text-accent-600 border-slate-300 rounded focus:ring-accent-500"
                    />
                    <span className="text-sm text-slate-700">
                      <span className="font-medium">Atiendo online o en todo Chile</span>
                      <span className="block text-xs text-slate-500 mt-0.5">
                        Marca esto si ofreces el servicio a distancia (consultas
                        online, videos, etc.) o si viajas a cualquier comuna.
                        Verás una etiqueta en tu perfil y ficha.
                      </span>
                    </span>
                  </label>
                </div>

                {/* Combobox de comunas */}
                <div ref={comunaRef}>
                  <label htmlFor="comuna" className="block text-sm font-medium text-slate-700 mb-1">¿Dónde ofreces tus servicios? *</label>
                  <div className="relative">
                    <input
                      id="comuna"
                      name="comuna"
                      type="text"
                      value={comunaQuery}
                      onChange={e => { setComunaQuery(e.target.value); setShowComunaList(true); }}
                      onFocus={() => setShowComunaList(true)}
                      placeholder="Escribe tu comuna..."
                      autoComplete="off"
                      className={inputClass}
                    />
                    {showComunaList && comunasFiltradas.length > 0 && (
                      <ul className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                        {comunasFiltradas.map(c => (
                          <li key={c}>
                            <button
                              type="button"
                              className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-accent-50 hover:text-accent-600 transition-colors"
                              onMouseDown={() => { setComunaQuery(c); setShowComunaList(false); }}
                            >
                              {c}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Sprint 4 Fase 1: la captura de campos categoria-especificos se
                    movio al flujo de creacion de servicio (ServiceFormModal).
                    El proveedor define su rubro aqui en el wizard, pero los
                    detalles concretos (capacidad, certificaciones, etc.) viven
                    en servicios_publicados.detalles. */}

                {/* Sprint TIENDAS opción A PR C (2026-12-01) — campos tienda */}
                {esTiendaWizard && (
                  <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-900">Datos de tu tienda</h3>

                    <div>
                      <label id="register-tienda-tipo-label" className="block text-sm font-medium text-slate-700 mb-2">
                        Modalidad de la tienda
                      </label>
                      <div role="radiogroup" aria-labelledby="register-tienda-tipo-label" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(['fisica', 'virtual', 'ambas'] as const).map(t => (
                          <button key={t} type="button" role="radio" aria-checked={tiendaTipo === t}
                            onClick={() => setTiendaTipo(t)}
                            className={`p-3 rounded-lg border text-sm text-left transition-colors ${tiendaTipo === t ? 'border-accent-600 bg-accent-50 text-accent-800 font-semibold' : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'}`}>
                            {t === 'fisica' ? 'Local físico' : t === 'virtual' ? 'Solo online' : 'Ambas'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {tiendaMuestraDireccion && (
                      <div>
                        <label htmlFor="register-tienda-direccion" className="block text-sm font-medium text-slate-700 mb-1">Dirección del local *</label>
                        <input
                          id="register-tienda-direccion"
                          type="text"
                          value={tiendaDireccion}
                          onChange={e => setTiendaDireccion(e.target.value)}
                          placeholder="Ej: Av. Providencia 1234, Providencia"
                          className={inputClass}
                        />
                      </div>
                    )}

                    {tiendaMuestraOnline && (
                      <>
                        <div>
                          <label htmlFor="register-tienda-sitio" className="block text-sm font-medium text-slate-700 mb-1">Sitio web o link de contacto *</label>
                          <input
                            id="register-tienda-sitio"
                            type="text"
                            value={tiendaSitioWeb}
                            onChange={e => setTiendaSitioWeb(e.target.value)}
                            placeholder="https://tutienda.cl  ·  https://instagram.com/tutienda"
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label htmlFor="register-tienda-zona" className="block text-sm font-medium text-slate-700 mb-1">
                            Comunas donde haces despacho * <span className="font-normal text-slate-500">(separadas por coma)</span>
                          </label>
                          <input
                            id="register-tienda-zona"
                            type="text"
                            value={tiendaZonaDespacho.join(', ')}
                            onChange={e => setTiendaZonaDespacho(
                              e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                            )}
                            placeholder="Providencia, Las Condes, Ñuñoa"
                            className={inputClass}
                          />
                        </div>
                      </>
                    )}

                    {/* REQUISITO PO 2026-12-01: aviso explícito de publicación
                        de dirección y ubicación. Sin este check el submit falla. */}
                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
                      <p className="text-xs text-amber-900 leading-relaxed mb-2">
                        <strong>Importante:</strong> al publicar tu tienda, su <strong>dirección exacta</strong> y <strong>ubicación en el mapa</strong> aparecerán en Pawnecta. Esto es diferente a un proveedor de servicios, donde la ubicación se muestra aproximada.
                      </p>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={aceptaPublicacionTienda}
                          onChange={e => setAceptaPublicacionTienda(e.target.checked)}
                          className="mt-0.5 rounded border-amber-400 accent-[#D97706] cursor-pointer"
                        />
                        <span className="text-xs text-amber-900">
                          Acepto que la dirección y ubicación de mi tienda sean públicas en Pawnecta.
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="register-descripcion" className="block text-sm font-medium text-slate-700 mb-1">Cuéntanos sobre tu experiencia (opcional)</label>
                  <textarea
                    id="register-descripcion"
                    value={descripcion}
                    onChange={e => setDescripcion(e.target.value)}
                    maxLength={500}
                    rows={4}
                    placeholder="Ej: Tengo 5 años cuidando perros y gatos de raza..."
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 focus:bg-white placeholder:text-slate-500 transition-colors resize-none"
                  />
                  <div className="flex justify-between items-center mt-1">
                    <p className="text-xs text-slate-500">Opcional. Si describes tu experiencia (mínimo 50 caracteres), recibirás más consultas.</p>
                    <span className="text-xs text-slate-500">{descripcion.length} / 500</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {/* accent-color nativo del checkbox; hex directo porque la utility accent-* de Tailwind colisiona con el token accent-* del sistema. Mismo tratamiento que FeedbackWidget L267. */}
                  <input
                    type="checkbox"
                    id="politica"
                    checked={aceptaPolitica}
                    onChange={e => setAceptaPolitica(e.target.checked)}
                    className="mt-1 rounded border-slate-300 accent-[#16A34A] cursor-pointer"
                  />
                  <label htmlFor="politica" className="text-sm text-slate-600 cursor-pointer">
                    Acepto los{' '}
                    <Link href="/terminos" target="_blank" className="text-accent-700 hover:underline">
                      Términos y Condiciones
                    </Link>
                    {' '}y la{' '}
                    <Link href="/privacidad" target="_blank" className="text-accent-700 hover:underline">
                      Política de Privacidad
                    </Link>
                    . Entiendo que Pawnecta puede revisar y suspender perfiles que incumplan los términos.
                  </label>
                </div>

                <div className="pt-2 flex gap-3">
                  <button onClick={() => setStep(2)} disabled={loading} className="w-1/3 border border-slate-300 text-slate-700 font-semibold py-4 rounded-xl hover:bg-slate-50 transition-colors">Atrás</button>
                  <button onClick={handleFinalSubmit} disabled={loading} className="w-2/3 bg-accent-600 text-white font-semibold py-4 rounded-xl hover:bg-accent-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                    {loading ? (
                      <><Loader2 size={18} className="animate-spin" /> Creando cuenta...</>
                    ) : "Crear cuenta"}
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Success Message */}
            {step === 4 && (
              <div className="animate-fade-in text-center py-6">
                <div className="w-20 h-20 bg-accent-100 text-accent-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 size={40} />
                </div>
                <h2 className="text-2xl font-semibold text-slate-900 tracking-tight mb-4">¡Listo!</h2>

                <p className="text-slate-600 mb-4 max-w-md mx-auto">
                  <strong>Revisa tu correo</strong> ({email}) y haz clic en el enlace de confirmación para activar tu cuenta.
                </p>
                {rol === 'usuario' ? (
                  <p className="text-slate-500 mb-8 max-w-md mx-auto text-sm">
                    Después ya puedes iniciar sesión y explorar servicios para tu mascota.
                  </p>
                ) : (
                  <p className="text-slate-500 mb-8 max-w-md mx-auto text-sm">
                    Después ya puedes entrar a tu panel y publicar tu primer servicio.
                  </p>
                )}
                <p className="text-xs text-slate-500 mb-4 max-w-md mx-auto">
                  ¿No lo encuentras? Revisa tu carpeta de spam o correo no deseado.
                </p>

                {/* Sprint TUTOR-FUNNEL fase 2 F-TR-12 A+C (2026-12-03):
                    banner accionable cuando welcome_sent === false. Signal
                    al user de que puede demorar + CTA explícito al botón
                    de reenvío de abajo. Solo se muestra si el servidor
                    confirmó el fail (no ante estado null = tracking
                    ausente); así preserva el flow "¡Listo!" standard. */}
                {welcomeSent === false && (
                  <div className="mb-4 max-w-md mx-auto rounded-lg bg-warning-50 border border-warning-100 px-4 py-3 text-left">
                    <p className="text-sm text-warning-900 font-medium mb-1">
                      El email puede demorar unos minutos.
                    </p>
                    <p className="text-xs text-warning-900">
                      Si no te llega en 3 minutos, revisa tu carpeta de spam o toca «Reenviar email de confirmación» abajo.
                    </p>
                  </div>
                )}

                {/* Sprint TUTOR-FUNNEL-PRE-CAMPAÑA (2026-11-23) F-TR-13:
                    botón de reenvío con cooldown 60s. Impacto esperado:
                    +10-15% confirm email (benchmark industria 10-20%
                    abandono si no llega en los primeros 60s). */}
                <div className="mb-8 max-w-md mx-auto">
                  <button
                    type="button"
                    onClick={handleResendEmail}
                    disabled={resendCooldown > 0 || resendStatus === 'sending'}
                    className="text-sm text-accent-700 hover:text-accent-800 font-medium disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {resendStatus === 'sending'
                      ? 'Reenviando…'
                      : resendCooldown > 0
                        ? `Reenviar email en ${resendCooldown}s`
                        : 'Reenviar email de confirmación'}
                  </button>
                  {resendStatus === 'ok' && (
                    <p className="text-xs text-success-700 mt-2">
                      Listo. Revisa tu bandeja de entrada y la carpeta de spam.
                    </p>
                  )}
                  {resendStatus === 'error' && (
                    <p className="text-xs text-warning-700 mt-2">
                      No pudimos reenviar el correo. Intenta de nuevo en un momento.
                    </p>
                  )}
                </div>

                <button
                  onClick={() => router.push('/')}
                  className="bg-accent-600 text-white font-semibold py-3 px-8 rounded-xl hover:bg-accent-700 transition-colors inline-block"
                >
                  Volver al Inicio
                </button>
              </div>
            )}

          </div>
        </div>

        {step < 4 && (
          <div className="mt-6 text-center text-sm text-slate-500">
            ¿Ya tienes cuenta?{" "}
            <Link href="/login" className="text-accent-700 font-semibold hover:underline">
              Ingresa aquí
            </Link>
          </div>
        )}
      </div>


    </>
  );
}
