export interface BlogPost {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    /** Sprint blog-img-fix (2026-11-19): vacío por default. Si vacío, se
     *  renderiza placeholder gris con `coverIcon` Lucide. Regla CLAUDE.md:
     *  cero imágenes IA ni fotos stock de personas/mascotas. */
    coverImage: string;
    /** Nombre del ícono Lucide React para el placeholder gris cuando
     *  coverImage es vacío. Ejemplos: "Sun", "Cat", "Heart", "Footprints". */
    coverIcon?: string;
    date: string;
    author: string;
    readTime: string; // "5 min"
    content: string; // HTML/Markdown mixture for simplicity
    tags: string[];
    /** Slug de categoría a vincular en el CTA contextual del final del artículo. Si null, CTA genérico → /explorar */
    categoriaRelacionada?: string;
    /** Sprint BLOG-GANAR-CUIDANDO (2026-12-09). Si presente, el [slug].tsx
     *  emite JSON-LD `FAQPage` con estas preguntas en `<Head>`. Lista de
     *  posts que lo tienen: solo "como-ganar-dinero-cuidando-mascotas-chile".
     *  Deuda: llevar al resto del blog (BACKLOG > BLOG-FAQ-JSONLD-ROLLOUT). */
    faq?: { q: string; a: string }[];
}

const RAW_POSTS: BlogPost[] = [
    {
        id: "1",
        slug: "cuidados-mascotas-verano-altas-temperaturas",
        title: "Cuidados Esenciales para tu Mascota durante el Verano",
        excerpt: "Las altas temperaturas pueden ser peligrosas. Aprende cómo mantener a tu perro o gato fresco, hidratado y seguro durante la ola de calor.",
        coverImage: "/blog/cuidados-esenciales.jpg",
        date: "2025-12-05",
        author: "Equipo Pawnecta",
        readTime: "4 min lectura",
        tags: ["Verano", "Salud", "Perros"],
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                El verano en Chile puede alcanzar temperaturas extremas, y nuestros compañeros peludos lo sienten tanto o más que nosotros. Aquí te dejamos una <strong>guía práctica</strong> para cuidarlos y disfrutar del sol sin riesgos.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                1. Hidratación Constante
            </h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Asegúrate de que siempre tengan <strong>agua fresca y limpia</strong>. Si sales de paseo, lleva una botella portátil. 
                <br/><br/>
                <span class="inline-flex items-center gap-1 font-medium text-accent-700 bg-accent-50 px-2 py-1 rounded">
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    Tip útil:
                </span> 
                Coloca cubitos de hielo en su bebedero para mantener el agua fría por más tiempo.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                2. Cuidado con el Pavimento
            </h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Antes de salir a pasear, haz la <strong>"prueba de los 5 segundos"</strong>: coloca el dorso de tu mano sobre el asfalto. 
            </p>
            <blockquote class="border-l-4 border-accent-600 bg-accent-50 p-4 text-slate-700 my-6 rounded-r-lg flex gap-3 items-start">
                <svg class="w-6 h-6 text-accent-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <span class="italic">"Si no puedes aguantar 5 segundos, está demasiado caliente para las almohadillas de tu perro."</span>
            </blockquote>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Prefiere pasear temprano en la mañana o tarde en la noche cuando el suelo está más fresco.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                3. Nunca los Dejes en el Auto
            </h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Incluso con las ventanas abiertas, la temperatura dentro de un auto puede subir mortalmente en pocos minutos. 
                <strong>Si vas a hacer trámites, es mejor dejarlos en casa frescos y seguros.</strong>
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                4. Protector Solar
            </h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                ¿Sabías que los animales de pelaje blanco o muy corto pueden sufrir quemaduras solares? Consulta con tu veterinario sobre protectores solares aptos para mascotas y aplícalos en <strong>orejas y nariz</strong>.
            </p>

            <div class="bg-gray-50 border-2 border-slate-300 p-5 rounded-xl my-8 flex gap-4 items-start">
                <svg class="w-6 h-6 text-accent-600 flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                    <strong class="block text-slate-900 text-lg mb-1">Consejo Profesional</strong> 
                    <span class="text-slate-600">Si notas que tu mascota respira con dificultad o babea excesivamente, busca sombra y ofrécele agua inmediatamente. Podría ser el inicio de un golpe de calor.</span>
                </div>
            </div>

            <div class="mt-12 pt-8 border-t border-slate-300">
                <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Fuentes y Referencias</h4>
                <ul class="text-xs text-slate-500 space-y-2">
                    <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <a href="https://www.aspca.org/pet-care/general-pet-care/hot-weather-safety-tips" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">ASPCA - Hot Weather Safety Tips</a>
                    </li>
                    <li class="flex items-center gap-2">
                         <svg class="w-3 h-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <a href="https://www.akc.org/expert-advice/health/summer-safety-tips-for-dogs/" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">American Kennel Club (AKC) - Summer Safety</a>
                    </li>
                </ul>
            </div>
        `
    },
    {
        id: "2",
        slug: "golpe-de-calor-mascotas-sintomas",
        title: "Golpe de Calor: Cómo detectarlo y prevenirlo a tiempo",
        excerpt: "El golpe de calor es una emergencia veterinaria común en verano. Conoce las señales de alerta y cómo reaccionar para salvar la vida de tu peludo.",
        coverImage: "/blog/golpe-de-calor.jpg",
        date: "2025-12-12",
        author: "Dra. Valentina (Vet Pawnecta)",
        readTime: "6 min lectura",
        tags: ["Emergencia", "Salud", "Prevención"],
        categoriaRelacionada: "veterinario",
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                El <strong>golpe de calor</strong> ocurre cuando la temperatura corporal de tu mascota sube peligrosamente y no puede regularla. Es una situación crítica que requiere acción inmediata.
            </p>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                Síntomas de Alerta
            </h3>
            <div class="bg-accent-50 rounded-xl p-6 border border-accent-100 mb-8">
                <ul class="space-y-3 text-base text-slate-700">
                    <li class="flex items-start gap-2">
                        <svg class="w-5 h-5 text-accent-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        Jadeo excesivo y ruidoso
                    </li>
                    <li class="flex items-start gap-2">
                        <svg class="w-5 h-5 text-accent-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        Encías muy rojas o moradas
                    </li>
                    <li class="flex items-start gap-2">
                        <svg class="w-5 h-5 text-accent-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        Salivación espesa
                    </li>
                    <li class="flex items-start gap-2">
                        <svg class="w-5 h-5 text-accent-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        Vómitos o diarrea
                    </li>
                    <li class="flex items-start gap-2">
                        <svg class="w-5 h-5 text-accent-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        Tambaleo o incapacidad para levantarse
                    </li>
                </ul>
            </div>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                ¿Qué hacer ante un golpe de calor?
            </h3>
            <ol class="list-none space-y-4 mb-8 text-base text-slate-600">
                <li class="flex gap-3 items-start">
                    <span class="flex-shrink-0 w-6 h-6 bg-accent-100 text-accent-600 rounded-full flex items-center justify-center font-bold text-xs mt-0.5">1</span>
                    <span><strong>Muévelo a la sombra</strong> inmediatamente y a un lugar ventilado.</span>
                </li>
                <li class="flex gap-3 items-start">
                    <span class="flex-shrink-0 w-6 h-6 bg-accent-100 text-accent-600 rounded-full flex items-center justify-center font-bold text-xs mt-0.5">2</span>
                    <span>Ofrece <strong>agua fresca</strong> (no helada) en pequeñas cantidades. No lo fuerces a beber si no quiere.</span>
                </li>
                <li class="flex gap-3 items-start">
                    <span class="flex-shrink-0 w-6 h-6 bg-accent-100 text-accent-600 rounded-full flex items-center justify-center font-bold text-xs mt-0.5">3</span>
                    <span>Moja sus <strong>patas, ingle y axilas</strong> con agua a temperatura ambiente. Evita el agua muy helada.</span>
                </li>
                <li class="flex gap-3 items-start">
                    <span class="flex-shrink-0 w-6 h-6 bg-accent-100 text-accent-600 rounded-full flex items-center justify-center font-bold text-xs mt-0.5">4</span>
                    <span>Utiliza un <strong>ventilador</strong> o abanico para ayudar a disipar el calor corporal.</span>
                </li>
                <li class="flex gap-3 items-start">
                    <span class="flex-shrink-0 w-6 h-6 bg-accent-100 text-accent-600 rounded-full flex items-center justify-center font-bold text-xs mt-0.5">5</span>
                    <span class="font-bold text-accent-600">¡Dirígete al veterinario de urgencia! Incluso si parece mejorar, puede haber daños internos.</span>
                </li>
            </ol>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                Razas de Mayor Riesgo
            </h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Los perros <strong>braquicéfalos</strong> (ñatos) como <em>Pugs, Bulldogs y Boxers</em> tienen mayor dificultad para jadear y enfriarse, por lo que requieren cuidados extremos y vigilancia constante en días calurosos.
            </p>

            <div class="mt-12 pt-8 border-t border-slate-300">
                <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Fuentes y Referencias</h4>
                 <ul class="text-xs text-slate-500 space-y-2">
                    <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <a href="https://www.avma.org/resources-tools/pet-owners/petcare/warm-weather-pet-safety" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">AVMA - Warm Weather Pet Safety</a>
                    </li>
                    <li class="flex items-center gap-2">
                         <svg class="w-3 h-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <a href="https://www.humanesociety.org/resources/keep-pets-safe-heat" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">The Humane Society - Keep Pets Safe</a>
                    </li>
                </ul>
            </div>
        `
    },
    {
        id: "3",
        slug: "mitos-verdades-gato-indoor-100-por-ciento",
        title: "Mitos y Verdades: Por qué tu gato debe ser 100% Indoor",
        excerpt: "Un análisis profundo sobre por qué mantener a tu gato dentro de casa es la decisión más ética y responsable. Datos científicos, impacto ecológico y consejos de enriquecimiento.",
        coverImage: "/blog/mitos-y-verdades.jpg",
        date: "2025-12-18",
        author: "Equipo Pawnecta",
        readTime: "8 min lectura",
        tags: ["Gatos", "Indoor", "Ecología", "Tenencia Responsable"],
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                Existe un debate apasionado entre los tutores de gatos sobre si permitirles salir o no. Sin embargo, la comunidad científica y veterinaria ha llegado a un consenso claro: <strong>mantener a los gatos dentro de casa (o en exteriores controlados) es fundamental para su bienestar y la protección del medio ambiente.</strong>
            </p>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Longevidad y Salud: Los Datos No Mienten
            </h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                La diferencia en la esperanza de vida es uno de los argumentos más contundentes. Al eliminar los riesgos externos, estás regalándole años de vida a tu mascota.
            </p>
            <div class="bg-accent-50 rounded-xl p-6 border border-accent-100 mb-8">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="bg-white p-5 rounded-lg shadow-sm border border-accent-50">
                        <span class="block text-xs text-slate-500 uppercase tracking-widest font-bold mb-2">Gato Outdoor (Con acceso libre)</span>
                        <span class="text-3xl font-extrabold text-slate-500">2 a 5 años</span>
                        <p class="text-sm text-slate-500 mt-2">Expuesto a atropellos, venenos y depredadores.</p>
                    </div>
                    <div class="bg-white p-5 rounded-lg shadow-sm border border-accent-200 ring-2 ring-accent-50">
                        <span class="block text-xs text-accent-600 uppercase tracking-widest font-bold mb-2">Gato Indoor (Hogareño)</span>
                        <span class="text-3xl font-extrabold text-accent-600">12 a 15+ años</span>
                        <p class="text-sm text-slate-600 mt-2">Protegido y con control veterinario.</p>
                    </div>
                </div>
            </div>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                Enfermedades Incurables
            </h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                El contacto directo con gatos desconocidos es la principal vía de transmisión de enfermedades virales graves para las cuales, en muchos casos, no existe cura:
            </p>
            <ul class="space-y-4 mb-8 text-base text-slate-600">
                <li class="flex gap-3 items-start">
                    <svg class="w-5 h-5 text-accent-600 mt-1 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <div>
                        <strong class="text-accent-700">Leucemia Felina (FeLV):</strong> Se transmite por contacto cercano (acicalamiento, platos compartidos). Deprime el sistema inmune y es altamente mortal.
                    </div>
                </li>
                <li class="flex gap-3 items-start">
                    <svg class="w-5 h-5 text-accent-600 mt-1 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <div>
                        <strong class="text-accent-700">VIF (SIDA Felino):</strong> Transmitido principalmente por mordeduras profundas durante peleas territoriales.
                    </div>
                </li>
            </ul>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Impacto Ecológico Devastador
            </h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Los gatos son <strong>depredadores introducidos</strong>. En muchos ecosistemas, la fauna nativa (aves, lagartijas, pequeños mamíferos) no ha evolucionado con defensas contra ellos.
            </p>
            <div class="bg-accent-50 p-6 rounded-xl border border-accent-100 mb-8">
                <p class="italic text-slate-700 mb-4">
                    "En EE.UU., se estima que los gatos libre-deambulantes matan entre 1.3 y 4.0 mil millones de aves y entre 6.3 y 22.3 mil millones de mamíferos anualmente."
                </p>
                <cite class="text-xs text-accent-600 font-bold not-italic block text-right">— Nature Communications Study (2013)</cite>
            </div>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Incluso si tu gato está bien alimentado, su instinto de caza permanece activo. Permitir que cace fauna silvestre contribuye al declive de la biodiversidad local.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Derribando Mitos Comunes
            </h3>
            
            <div class="space-y-6 mb-8">
                <div class="flex gap-4 items-start">
                    <div class="w-8 h-8 rounded-full bg-accent-100 flex items-center justify-center flex-shrink-0 text-accent-600 font-bold text-xs mt-1">❌</div>
                    <div>
                        <strong class="block text-slate-900 text-base mb-1">Mito: "Es cruel tenerlos encerrados"</strong>
                        <p class="text-slate-600 text-sm leading-relaxed">
                            <strong>Realidad:</strong> Lo cruel es exponerlos a atropellos, envenenamientos o ataques de perros. Un gato indoor con un ambiente enriquecido es un gato pleno y seguro.
                        </p>
                    </div>
                </div>
                <div class="flex gap-4 items-start">
                    <div class="w-8 h-8 rounded-full bg-accent-100 flex items-center justify-center flex-shrink-0 text-accent-600 font-bold text-xs mt-1">❌</div>
                    <div>
                        <strong class="block text-slate-900 text-base mb-1">Mito: "Se aburren si no salen"</strong>
                        <p class="text-slate-600 text-sm leading-relaxed">
                            <strong>Realidad:</strong> El aburrimiento se combate con <em>enriquecimiento ambiental</em> (rascadores, alturas, juego), no con exposición al peligro.
                        </p>
                    </div>
                </div>
            </div>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">¿Cómo hacer feliz a un gato indoor?</h3>
            <ul class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600 mb-8">
                <li class="flex items-center gap-2">
                    <svg class="w-4 h-4 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                    <span>Gatificación (repisas y alturas)</span>
                </li>
                <li class="flex items-center gap-2">
                    <svg class="w-4 h-4 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                    <span>Juguetes tipo caña (caza simulada)</span>
                </li>
                <li class="flex items-center gap-2">
                    <svg class="w-4 h-4 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                    <span>Catios (patios cerrados)</span>
                </li>
                <li class="flex items-center gap-2">
                    <svg class="w-4 h-4 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                    <span>Puzzles alimenticios</span>
                </li>
            </ul>

            <div class="mt-12 pt-8 border-t border-slate-300">
                <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Fuentes Consultadas</h4>
                <ul class="text-xs text-slate-500 space-y-2">
                    <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        <a href="https://www.avma.org/" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">American Veterinary Medical Association (AVMA)</a>
                    </li>
                    <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        <a href="https://abcbirds.org/program/cats-indoors/" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">American Bird Conservancy - Cats Indoors</a>
                    </li>
                    <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        <a href="https://www.nature.com/articles/ncomms2380" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">Loss, S. R., Will, T. & Marra, P. P. The impact of free-ranging domestic cats on wildlife of the United States. Nat Commun (2013)</a>
                    </li>
                </ul>
            </div>
        `
    },
    {
        id: "4",
        slug: "importancia-registro-nacional-mascotas-chile",
        title: "Registro Nacional de Mascotas: ¿Por qué es fundamental inscribir a tu peludo?",
        excerpt: "Cumplir con la Ley Cholito no es solo un trámite legal, es un acto de amor. Aprende paso a paso cómo inscribir a tu mascota y por qué es clave para su seguridad.",
        coverImage: "/blog/registro-nacional-mascotas.jpg",
        date: "2025-12-24",
        author: "Equipo Pawnecta",
        readTime: "5 min lectura",
        tags: ["Ley Cholito", "Responsabilidad Legal", "Microchip"],
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                En Chile, la <strong>Ley de Tenencia Responsable (conocida como Ley Cholito)</strong> establece que todos los perros y gatos deben estar inscritos en el Registro Nacional de Mascotas. Pero más allá de la obligación legal, este registro es la mejor herramienta para proteger a tu compañero en caso de extravío.
            </p>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                ¿Por qué es tan importante?
            </h3>
            <ul class="space-y-4 mb-8 text-base text-slate-600">
                <li class="flex gap-3 items-start">
                    <svg class="w-5 h-5 text-accent-600 mt-1 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                    <div>
                        <strong class="text-accent-700">Recuperación efectiva:</strong> Si tu mascota se pierde y alguien la encuentra, al escanear su microchip podrán contactarte inmediatamente gracias a los datos del registro.
                    </div>
                </li>
                <li class="flex gap-3 items-start">
                    <svg class="w-5 h-5 text-accent-600 mt-1 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                    <div>
                        <strong class="text-accent-700">Demostración de propiedad:</strong> Es el único documento oficial que acredita legalmente que eres el tutor de la mascota ante cualquier disputa.
                    </div>
                </li>
                 <li class="flex gap-3 items-start">
                    <svg class="w-5 h-5 text-accent-600 mt-1 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                    <div>
                        <strong class="text-accent-700">Evitas Multas:</strong> No tener a tu mascota inscrita puede conllevar multas que van desde 1 a 30 UTM.
                    </div>
                </li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                Paso a Paso para la Inscripción
            </h3>
            
            <div class="bg-slate-50 border-l-4 border-accent-600 p-6 rounded-r-xl mb-8">
                <ol class="list-decimal list-inside space-y-4 text-slate-700 text-sm">
                    <li>
                        <strong>Implantación del Microchip:</strong> Acude a un médico veterinario para que implante el microchip subcutáneo. Es un procedimiento rápido y casi indoloro.
                    </li>
                    <li>
                        <strong>Certificado Veterinario:</strong> El veterinario te entregará un certificado de implantación con los datos de tu mascota y tu firma.
                    </li>
                    <li>
                        <strong>Inscripción Online:</strong> Ingresa a <a href="https://registratumascota.cl" target="_blank" class="text-accent-600 font-bold hover:underline">registratumascota.cl</a> con tu Clave Única.
                    </li>
                    <li>
                        <strong>Subir Documentos:</strong> Deberás cargar el certificado veterinario y una declaración simple de tenedor de mascota.
                    </li>
                </ol>
            </div>

            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Una vez aprobado (tarda unos días), recibirás la <strong>Licencia de Registro</strong> digital en tu correo. ¡Felicidades, tu peludo ya es un ciudadano oficial!
            </p>
        `
    },
    {
        id: "5",
        slug: "beneficios-físicos-emocionales-tener-mascota",
        title: "Más que Compañía: Los Impactantes Beneficios de Tener una Mascota",
        excerpt: "Tener un perro o gato no solo alegra tus días, también mejora tu salud física y mental. Descubre qué dice la ciencia sobre el poder sanador de las mascotas.",
        coverImage: "/blog/mas-que-compania.jpg",
        date: "2025-12-30",
        author: "Equipo Pawnecta",
        readTime: "6 min lectura",
        tags: ["Salud Mental", "Bienestar", "Familia"],
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                Quienes tienen mascotas saben intuitivamente que su presencia nos hace sentir mejor. Pero la ciencia confirma que estos beneficios van mucho más allá de la alegría momentánea: <strong>impactan directamente nuestra salud cardiovascular, sistema inmune y estabilidad emocional.</strong>
            </p>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                Salud Mental y Reducción del Estrés
            </h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Acariciar a un perro o gato durante solo 10 minutos puede reducir significativamente los niveles de <strong>cortisol</strong> (la hormona del estrés). Además, su compañía combate la soledad y la depresión, proporcionando un sentido de propósito y rutina diaria.
            </p>
            <div class="bg-indigo-50 p-5 rounded-xl border border-indigo-100 mb-8 text-indigo-900 text-sm">
                <strong>¿Sabías que?</strong> Los dueños de mascotas tienen menos probabilidades de sufrir depresión clínica en comparación con quienes no tienen animales de compañía.
            </div>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                Salud Física y Actividad
            </h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Especialmente en el caso de los perros, la necesidad de paseos diarios motiva a sus dueños a mantenerse activos. Estudios demuestran que los dueños de perros caminan en promedio <strong>30 minutos más a la semana</strong> que quienes no tienen mascota.
            </p>
            <ul class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600 mb-8">
                <li class="bg-white p-4 rounded-lg shadow-sm border-2 border-slate-300">
                    <strong class="block text-slate-900 mb-1">Presión Arterial</strong>
                    Tener mascota se asocia con niveles más bajos de presión arterial y colesterol.
                </li>
                <li class="bg-white p-4 rounded-lg shadow-sm border-2 border-slate-300">
                    <strong class="block text-slate-900 mb-1">Inmunidad en Niños</strong>
                    Crecer con mascotas puede fortalecer el sistema inmune y reducir el riesgo de alergias futuras.
                </li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                Conexión Social
            </h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Las mascotas son excelentes "rompehielos". Salir a pasear o visitar el veterinario crea oportunidades naturales para interactuar con vecinos y otros dueños de mascotas, fortaleciendo el tejido social de la comunidad.
            </p>

            <div class="mt-12 pt-8 border-t border-slate-300">
                <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Fuentes y Referencias</h4>
                <ul class="text-xs text-slate-500 space-y-2">
                    <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <a href="https://www.cdc.gov/healthypets/health-benefits/index.html" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">CDC - Health Benefits of Owning a Pet</a>
                    </li>
                     <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <a href="https://www.mentalhealth.org.uk/explore-mental-health/a-z-topics/pets-and-mental-health" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">Mental Health Foundation - Pets and Mental Health</a>
                    </li>
                </ul>
            </div>
        `
    },
    {
        id: "6",
        slug: "importancia-no-cambiar-ambiente-mascotas-viaje",
        title: "¿Viajas? Por qué tu mascota prefiere quedarse en casa (y la ciencia lo respalda)",
        excerpt: "Cambiar de ambiente genera estrés en perros y gatos. Descubre por qué mantener su rutina y entorno es la opción más saludable según veterinarios.",
        coverImage: "/blog/viajas.jpg",
        date: "2026-01-03",
        author: "Equipo Pawnecta",
        readTime: "7 min lectura",
        tags: ["Bienestar Animal", "Estrés", "Tips de Viaje"],
        categoriaRelacionada: "hospedaje",
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                Cuando planeamos vacaciones, surge la eterna duda: ¿Llevamos a la mascota, la dejamos en una guardería o contratamos un sitter a domicilio? Aunque la idea de una guardería suena divertida, <strong>la evidencia veterinaria sugiere que mantener a tu mascota en su propio hogar es, en la mayoría de los casos, la opción más saludable y menos estresante.</strong>
            </p>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                El Impacto del "Estrés Ambiental"
            </h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Tanto gatos como perros son animales de costumbres. Los gatos, en particular, son extremadamente sensibles a los cambios en su territorio físico. Un estudio publicado en <em>Nature Communications</em> y fuentes de la <em>American Veterinary Medical Association (AVMA)</em> indican que la novedad ambiental es uno de los mayores disparadores de cortisol (hormona del estrés) en mascotas.
            </p>
            <div class="bg-amber-50 rounded-xl p-6 border border-amber-100 mb-8">
                <strong class="block text-amber-800 mb-2">¿Qué provoca el cambio de ambiente?</strong>
                <ul class="list-disc list-inside text-amber-700 text-sm space-y-1">
                    <li>Disminución del apetito y problemas digestivos.</li>
                    <li>Baja en las defensas (sistema inmune).</li>
                    <li>Alteraciones de conducta (miedo, agresividad o apatía).</li>
                </ul>
            </div>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4 flex items-center gap-2">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Beneficios de Quedarse en Casa (Sitter a Domicilio)
            </h3>
            
            <div class="space-y-6 mb-8">
                <div class="flex gap-4 items-start">
                    <div class="w-10 h-10 rounded-full bg-accent-100 flex items-center justify-center flex-shrink-0 text-accent-600 font-bold mt-1">
                        <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                    </div>
                    <div>
                        <strong class="block text-slate-900 text-lg mb-1">Mantenimiento de la Rutina</strong>
                        <p class="text-slate-600 text-sm leading-relaxed">
                            Los horarios de comida, paseos y sueño se mantienen intactos. Esta predictibilidad da seguridad emocional a tu mascota, algo imposible de replicar en un entorno nuevo y ruidoso.
                        </p>
                    </div>
                </div>

                <div class="flex gap-4 items-start">
                    <div class="w-10 h-10 rounded-full bg-accent-100 flex items-center justify-center flex-shrink-0 text-accent-600 font-bold mt-1">
                        <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                    <div>
                        <strong class="block text-slate-900 text-lg mb-1">Menor Riesgo de Enfermedades</strong>
                        <p class="text-slate-600 text-sm leading-relaxed">
                            Las guarderías, por muy limpias que sean, son focos de contagio de "tos de las perreras", parásitos y virus respiratorios debido a la alta concentración de animales. En casa, tu mascota no está expuesta a patógenos externos.
                        </p>
                    </div>
                </div>

                <div class="flex gap-4 items-start">
                    <div class="w-10 h-10 rounded-full bg-accent-100 flex items-center justify-center flex-shrink-0 text-accent-600 font-bold mt-1">
                        <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                    </div>
                    <div>
                        <strong class="block text-slate-900 text-lg mb-1">Atención Personalizada (1 a 1)</strong>
                        <p class="text-slate-600 text-sm leading-relaxed">
                            Un sitter dedicado se enfoca 100% en tu peludo. Si es tímido, respeta su espacio; si es juguetón, gasta su energía. No hay competencia por atención ni conflictos jerárquicos con otros animales desconocidos.
                        </p>
                    </div>
                </div>
            </div>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Conclusión Veterinaria</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Si tu mascota no tiene problemas graves de ansiedad por separación que requieran vigilancia médica constante, <strong>la opción "en casa" es el estándar de oro para su bienestar mental y físico.</strong> Al regresar, encontrarás a un amigo relajado que te espera en su sillón favorito, no a uno estresado por una "vacaciones" forzadas en un lugar extraño.
            </p>

            <div class="mt-12 pt-8 border-t border-slate-300">
                <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Fuentes Consultadas</h4>
                <ul class="text-xs text-slate-500 space-y-2">
                    <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                        <a href="https://www.aspca.org/pet-care/general-pet-care" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">ASPCA - General Pet Care & Stress Management</a>
                    </li>
                    <li class="flex items-center gap-2">
                         <svg class="w-3 h-3 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                        <a href="https://icatcare.org/advice/cats-and-stress/" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">International Cat Care - Environmental Stress in Cats</a>
                    </li>
                </ul>
            </div>
        `
    },
    {
        id: "7",
        slug: "ventajas-desventajas-hotel-mascotas-vs-sitter",
        title: "Hoteles para Mascotas: Lo Bueno, Lo Malo y Lo que Debes Saber",
        excerpt: "¿Pensando en dejar a tu peludo en un hotel? Analizamos sus ventajas de seguridad vs. el riesgo de estrés y contagios. Toma la mejor decisión para tu viaje.",
        coverImage: "/blog/hoteles-para-mascota.jpg",
        date: "2026-01-06",
        author: "Equipo Pawnecta",
        readTime: "6 min lectura",
        tags: ["Comparativa", "Hoteles", "Bienestar"],
        categoriaRelacionada: "hospedaje",
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                Cuando no podemos llevar a nuestra mascota de viaje, los <strong>hoteles o guarderías caninas</strong> suelen ser la primera opción que se nos viene a la mente. Ofrecen instalaciones profesionales y vigilancia, pero ¿son realmente el "paraíso" que prometen? Analizamos sus pros y contras sin filtros.
            </p>

            <div class="grid md:grid-cols-2 gap-8 mb-12">
                <!-- Ventajas -->
                <div class="bg-indigo-50 rounded-2xl p-6 border border-indigo-100">
                    <h3 class="text-xl font-bold text-indigo-900 mb-4 flex items-center gap-2">
                        <svg class="w-6 h-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        Ventajas del Hotel
                    </h3>
                    <ul class="space-y-4 text-sm text-indigo-800">
                        <li class="flex gap-3">
                            <span class="font-bold text-indigo-600">Seguridad las 24hrs:</span> Es difícil que una mascota se escape de instalaciones diseñadas con doble puerta y cercos altos.
                        </li>
                        <li class="flex gap-3">
                            <span class="font-bold text-indigo-600">Personal Profesional:</span> Suelen tener cuidadores entrenados que pueden administrar medicamentos o reaccionar ante emergencias.
                        </li>
                        <li class="flex gap-3">
                            <span class="font-bold text-indigo-600">Socialización:</span> Para perros muy sociables y enérgicos, jugar todo el día con otros perros puede ser divertido.
                        </li>
                    </ul>
                </div>

                <!-- Desventajas -->
                <div class="bg-rose-50 rounded-2xl p-6 border border-rose-100">
                    <h3 class="text-xl font-bold text-rose-900 mb-4 flex items-center gap-2">
                        <svg class="w-6 h-6 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        Desventajas del Hotel
                    </h3>
                    <ul class="space-y-4 text-sm text-rose-800">
                        <li class="flex gap-3">
                            <span class="font-bold text-rose-600">Riesgo de Contagios:</span> La "Tos de las Perreras" (Bordetella) y los parásitos son comunes donde hay alta concentración de animales.
                        </li>
                        <li class="flex gap-3">
                            <span class="font-bold text-rose-600">Estrés Elevado:</span> El ruido constante de ladridos (efecto canil) y el entorno desconocido pueden causar ansiedad severa y diarreas.
                        </li>
                        <li class="flex gap-3">
                            <span class="font-bold text-rose-600">Falta de Atención 1 a 1:</span> Un cuidador suele estar a cargo de 10-20 perros, por lo que la atención individual es mínima.
                        </li>
                    </ul>
                </div>
            </div>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">¿Para quién es recomendable el Hotel?</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Los hoteles pueden ser una buena opción para <strong>perros jóvenes, sanos, vacunados y extremadamente sociables</strong> que disfrutan del caos de una manada. Sin embargo, no se recomiendan para:
            </p>
            <ul class="list-disc list-inside text-slate-600 space-y-2 ml-4 mb-8">
                <li>Gatos (el estrés de salir de casa es demasiado alto).</li>
                <li>Perros ancianos o con movilidad reducida.</li>
                <li>Mascotas tímidas, miedosas o reactivas.</li>
                <li>Cachorros sin esquema de vacunación completo.</li>
            </ul>

            <h3 class="text-xl font-bold text-accent-600 mt-8 mb-4">La Alternativa: Sitter Personalizado</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Si buscas lo mejor de los dos mundos (seguridad y atención), un <strong>Pet Sitter verificado en Pawnecta</strong> ofrece la ventaja de mantener a tu mascota en su entorno (o en un hogar real), reduciendo el estrés a casi cero y garantizando atención exclusiva.
            </p>

             <div class="mt-12 pt-8 border-t border-slate-300">
                <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Fuentes y Referencias</h4>
                <ul class="text-xs text-slate-500 space-y-2">
                    <li class="flex items-center gap-2">
                        <svg class="w-3 h-3 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <a href="https://www.akc.org/expert-advice/home-living/boarding-kennel-vs-pet-sitter/" target="_blank" rel="nofollow noopener" class="hover:text-accent-600 hover:underline">AKC - Boarding Kennel vs. Pet Sitter</a>
                    </li>
                </ul>
            </div>
        `
    },
    {
        id: "8",
        slug: "como-elegir-paseador-perros-santiago",
        title: "Cómo elegir un paseador de perros en Santiago: guía 2026",
        excerpt: "Qué mirar antes de contratar un paseador de perros en Santiago: experiencia, precios por comuna, preguntas clave y señales de alerta. Guía práctica 2026.",
        coverImage: "/blog/como-elegir-paseador.jpg",
        date: "2026-11-19",
        author: "Equipo Pawnecta",
        readTime: "6 min lectura",
        tags: ["Paseos", "Guía", "Santiago", "Perros"],
        categoriaRelacionada: "paseos",
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                Tu perro necesita salir todos los días, pero entre el trabajo, los traslados y las reuniones, no siempre puedes acompañarlo el tiempo que él necesita. Ahí es donde entra un paseador. Bien elegido, es un alivio para ti y un gran momento del día para tu perro. Mal elegido, es una preocupación constante.
            </p>
            <p class="mb-8 text-base leading-relaxed text-slate-600">
                En esta guía te contamos qué mirar antes de contratar, qué preguntas hacer, cuánto cuesta un paseo en Santiago y qué señales conviene tomar en cuenta.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">¿Qué hace un buen paseador?</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Un paseador no es solo alguien que lleva perros a la plaza. Un buen paseador:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>Tiene <strong>experiencia real</strong> con perros, no solo cariño. La diferencia se nota cuando aparece un perro con el que el tuyo no se lleva bien, cuando un dueño llama por un cambio de hora, o cuando hay que manejar a tres perros a la vez de forma segura.</li>
                <li>Conoce <strong>primeros auxilios básicos</strong> para mascotas: qué hacer si un perro se asfixia con un juguete, cómo reaccionar ante un golpe de calor en verano, cómo reconocer una emergencia.</li>
                <li><strong>Cuida la cantidad de perros por grupo.</strong> Un paseo con más de cinco perros por una persona suele ser difícil de controlar bien. Lo ideal son tres o cuatro, con perros compatibles entre sí.</li>
                <li>Entrega <strong>reportes al final del paseo</strong>: una foto, un mensaje corto, kilómetros recorridos. No es necesario que sea algo largo; es la forma de que tú veas cómo le fue.</li>
                <li>Es <strong>puntual y comunicativo</strong>. Si llega tarde, avisa. Si no puede un día, avisa con tiempo.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Preguntas clave antes de contratar</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Antes de la primera salida, conviene conversar sobre lo siguiente:
            </p>
            <ol class="list-decimal list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>¿Cuánta experiencia tienes con perros? Pide ejemplos concretos, no títulos.</li>
                <li>¿Cuántos perros paseas a la vez? Grupos de hasta 4 son más seguros.</li>
                <li>¿Tienes alguna formación en comportamiento canino o primeros auxilios? No es excluyente, pero suma.</li>
                <li>¿Qué ruta hacen y por cuánto tiempo? Un paseo de verdad dura al menos 45 minutos a 1 hora.</li>
                <li>¿Qué pasa si mi perro no se lleva bien con otro del grupo? La respuesta te dice si pensó el escenario.</li>
                <li>¿Puedes darme referencias de otros tutores? Hablar con alguien que ya lo contrató vale mucho.</li>
                <li>¿Qué haces si mi perro se enferma o se lesiona durante el paseo? Debe tener un plan claro.</li>
                <li>¿Trabajas con contrato o alguna constancia escrita? Da tranquilidad a ambas partes.</li>
            </ol>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Precios de referencia en Santiago</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Los valores varían según la comuna, la duración del paseo y si es individual o grupal. Como referencia general para 2026:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Paseo grupal, 1 hora:</strong> entre $6.000 y $10.000.</li>
                <li><strong>Paseo individual, 1 hora:</strong> entre $10.000 y $15.000.</li>
                <li><strong>Planes mensuales</strong> (varios paseos a la semana): entre $80.000 y $180.000, según frecuencia.</li>
            </ul>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                En comunas como <strong>Las Condes, Vitacura y Providencia</strong>, los valores tienden a estar en el rango alto. En <strong>Ñuñoa, La Reina o San Miguel</strong> suelen estar en el medio. No es regla fija y depende mucho de cada paseador: lo que importa es que el precio esté claro antes de empezar.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Señales de alerta</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Hay cosas que no deberías dejar pasar:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>No quiere dar referencias o cambia el tema cuando se las pides.</li>
                <li>No puede explicar bien su ruta o parece improvisar.</li>
                <li>Pide pago por adelantado de todo el mes antes de la primera prueba.</li>
                <li>Camina con más de cinco perros solo, especialmente si no son de talla similar.</li>
                <li>No te responde los mensajes con regularidad.</li>
                <li>Se ofende con preguntas básicas. Un buen profesional entiende que confiarle a tu perro es una decisión importante.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Lo que hacemos nosotros en Pawnecta</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                En Pawnecta puedes buscar paseadores por comuna, ver su experiencia, lo que ofrecen y agendar directamente. Cada proveedor arma su propio perfil con su información, y tú contactas al que te haga más sentido. No cobramos por buscar ni por conectar.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Para cerrar</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Elegir paseador es parecido a elegir un pediatra: no es la decisión más urgente, pero una vez que das con la persona correcta, es un alivio enorme. Tómate el tiempo de preguntar, compara al menos dos opciones y confía en tu instinto. Tu perro te lo va a agradecer con la cola.
            </p>
        `
    },
    {
        id: "9",
        slug: "como-publicar-en-pawnecta-guia-proveedores",
        title: "Cómo publicar en Pawnecta: guía para ofrecer tus servicios",
        excerpt: "Guía paso a paso para publicar tus servicios para mascotas en Pawnecta: campos obligatorios, consejos de fotos, cómo escribir una descripción que convenza y cómo activar la reserva en línea.",
        coverImage: "/blog/como-publicar-en-pawnecta.jpg",
        date: "2026-11-19",
        author: "Equipo Pawnecta",
        readTime: "7 min lectura",
        tags: ["Guía", "Proveedores", "Publicar"],
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                Si trabajas con mascotas (paseador, peluquero canino, veterinario, cuidador, adiestrador, fotógrafo) y quieres que más tutores te conozcan, publicar en Pawnecta es gratis y toma unos 10 minutos la primera vez. Esta guía te acompaña paso a paso: qué necesitas antes de empezar, cómo armar un perfil que efectivamente te traiga clientes, qué fotos funcionan y cómo escribir una descripción que convenza.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">1. Regístrate como proveedor</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Entra a pawnecta.com, aprieta "Soy proveedor" y crea tu cuenta con tu correo. Recibes un código de confirmación, lo escribes y listo. No pedimos datos de tarjeta, no cobramos por inscribirte y no hay un comité que te apruebe: puedes publicar tu primer servicio al tiro.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">2. Completa tu perfil antes de publicar servicios</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Antes de crear tu primer servicio, dedícale 10 minutos al perfil. Es la "cara" que ve el tutor cuando le interese contratarte.
            </p>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Lo que conviene llenar:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Nombre público:</strong> cómo quieres que te vean los tutores. Puede ser tu nombre o el de tu negocio.</li>
                <li><strong>Foto de perfil:</strong> una foto tuya (o del logo si trabajas como marca) con buena luz. Nada de selfies borrosos.</li>
                <li><strong>Biografía corta:</strong> dos o tres frases. Cuántos años llevas trabajando con mascotas, qué te motivó a dedicarte a esto, qué te diferencia.</li>
                <li><strong>Formación y certificaciones:</strong> cursos, diplomas, formación en primeros auxilios. Suma mucho a la confianza.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">3. Lo mínimo para publicar tu primer servicio</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Pawnecta te pide lo justo para que tu servicio aparezca en el catálogo. Son los bloques obligatorios:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Categoría.</strong> Eliges una de las diez disponibles: adiestramiento, cuidado y hospedaje, etología, fotografía, guardería, paseos, peluquería, retratos, traslado o veterinario.</li>
                <li><strong>Título.</strong> Máximo 80 caracteres. Que diga qué ofreces de forma clara: "Paseos grupales por el Parque Araucano" funciona mejor que "Paseador amante de los perros".</li>
                <li><strong>Descripción.</strong> Mínimo 100 caracteres, máximo 1000. Más adelante te damos la estructura para escribirla bien.</li>
                <li><strong>Precio.</strong> Ingresas el precio desde (obligatorio) y, si varía, el precio hasta (opcional). Luego eliges la unidad: por noche, por hora, por sesión, por paseo, por mes, por visita o por obra.</li>
                <li><strong>Mascotas aceptadas.</strong> Al menos una: perros, gatos u otras. Si marcas perros, también eliges los tamaños que aceptas (pequeño, mediano o grande).</li>
                <li><strong>Comunas de cobertura.</strong> Al menos una. Marcas todas las comunas donde puedes atender. El tutor filtra servicios por su comuna y tu servicio aparece si coincide.</li>
                <li><strong>Disponibilidad.</strong> Marcas qué días trabajas y en qué horario. Al menos un día debe estar activo.</li>
                <li><strong>Fotos.</strong> Mínimo una.</li>
            </ul>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Con eso tu servicio queda publicado y aparece en el catálogo de inmediato.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">4. Cómo escribir una descripción que convenza</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Una buena descripción tiene esta estructura:
            </p>
            <ol class="list-decimal list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Frase de apertura clara:</strong> qué ofreces en una línea.</li>
                <li><strong>Qué incluye el servicio:</strong> los detalles concretos.</li>
                <li><strong>Tu experiencia o enfoque:</strong> por qué el tutor debería elegirte a ti.</li>
                <li><strong>Algo humano:</strong> una frase personal, no un copy comercial. Eso diferencia.</li>
                <li><strong>Cómo coordinamos:</strong> horarios, zonas, forma de contacto.</li>
            </ol>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Evita frases vacías como "amo a los animales" o "el mejor servicio de Santiago". Todo el mundo las usa y no dicen nada. Mejor: "Paseo grupos pequeños de hasta 4 perros por el Parque Araucano, con reporte fotográfico al final de cada salida. Llevo 3 años paseando perros y antes trabajé en una veterinaria."
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">5. Las fotos importan más que todo</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Lo que mejor funciona:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>Fotos tuyas en acción, con mascotas reales de tus clientes (pide permiso antes). Transmiten confianza y realismo.</li>
                <li>Fotos del lugar de trabajo: si cuidas mascotas en tu casa, muestra el espacio. Si paseas, muestra la ruta.</li>
                <li>Fotos con buena iluminación, de día, idealmente en exterior.</li>
                <li>Fotos horizontales cuando puedas: se ven mejor en las tarjetas del catálogo.</li>
            </ul>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Lo que no conviene:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>Fotos descargadas de internet o bancos de imágenes.</li>
                <li>Fotos generadas con inteligencia artificial.</li>
                <li>Selfies borrosos o con poca luz.</li>
                <li>Fotos con muchos elementos o distracciones en el fondo.</li>
            </ul>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Si estás partiendo y no tienes material, parte con dos o tres fotos reales, aunque sean sencillas. Tres fotos auténticas valen más que diez de stock.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">6. Campos opcionales que vale la pena llenar</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Después de lo mínimo, Pawnecta te deja agregar detalles que no son obligatorios pero sí útiles:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Inclusiones:</strong> marca con chips lo que incluye tu servicio (paseos diarios, comida, reporte con fotos, etc.).</li>
                <li><strong>Política de cancelación:</strong> una nota breve con tus reglas de cancelación.</li>
                <li><strong>Campos específicos de tu categoría:</strong> si eres veterinario, puedes agregar años de experiencia, especialidades y si atiendes emergencias. Si eres paseador, la cantidad máxima de perros por paseo. Cada categoría tiene los suyos.</li>
            </ul>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Estos campos no son obligatorios, pero un perfil completo recibe más contactos que uno a medias.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">7. Activa la reserva en línea si tu servicio lo permite</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Si tu servicio tiene horarios definidos (paseos, peluquería, sesiones), puedes activar reserva por slots: defines los días y horarios en que puedes atender, y los tutores reservan directo sin esperar respuesta.
            </p>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Si ofreces hospedaje o cuidado por noches, puedes activar reserva por estadías: defines capacidad, noches mínimas y máximas, y los tutores reservan por rango de fechas.
            </p>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                En los dos casos, los servicios con reserva en línea aparecen con un badge "Reserva online" en el catálogo. Suelen recibir más contactos porque el tutor sabe que no tiene que esperar para confirmar.
            </p>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Si por ahora prefieres coordinar todo por chat, tampoco hay problema: mantienes la disponibilidad simple y el tutor te contacta antes de reservar.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">8. Verifica tu identidad (opcional)</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Puedes publicar y recibir reservas sin verificar tu identidad. Pero si lo haces, obtienes un badge "Identidad verificada" verde en tu ficha y tus servicios aparecen destacados.
            </p>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Para verificar, desde el panel aprietas "Verificar identidad" y subes tu RUT y fotos de tu carnet (frente y dorso). El equipo de Pawnecta lo revisa y te aprueba (o te dice qué corregir). Es opcional, pero recomendado.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">9. Responde rápido los mensajes</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                El chat de Pawnecta avisa por correo cuando alguien te escribe. Mientras más rápido respondas, mejor. Un tutor que recibe respuesta en una hora es mucho más probable que contrate que uno que espera un día.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">10. Pide que te dejen reseña</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Después de un servicio bien hecho, pídele al tutor que deje una reseña en Pawnecta. Son la mejor forma de conseguir nuevos clientes. Un perfil con 5 reseñas recibe muchos más contactos que uno sin ninguna, incluso si tus otros datos son iguales.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">11. Mantén tu perfil vivo</h3>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>Actualiza tus fotos cada cierto tiempo.</li>
                <li>Si cambias de comuna, horarios o precios, refléjalo.</li>
                <li>Si tomas vacaciones o tienes semanas sin disponibilidad, usa los bloqueos de calendario para marcar los días que no estás.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Para cerrar</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Publicar en Pawnecta no es llenar un formulario y esperar. Es armar un perfil claro, poner fotos reales, describir tu servicio como se lo contarías a un amigo y responder con cariño cuando alguien te escribe. Hazlo bien desde el principio y vas a notar la diferencia.
            </p>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Y si tienes dudas o se te atasca algo, escríbenos a hola@pawnecta.com.
            </p>
        `
    },
    {
        id: "10",
        slug: "que-buscar-guarderia-cuidado-mascota-santiago",
        title: "Qué buscar en una guardería o cuidado para tu mascota en Santiago",
        excerpt: "Guía para elegir guardería diurna, hospedaje nocturno o cuidado a domicilio para tu mascota en Santiago. Qué mirar, qué preguntar y señales de alerta.",
        coverImage: "/blog/que-buscar-guarderia.jpg",
        date: "2026-11-19",
        author: "Equipo Pawnecta",
        readTime: "8 min lectura",
        tags: ["Cuidado", "Hospedaje", "Guía", "Santiago"],
        categoriaRelacionada: "hospedaje",
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                Llega el momento. Tienes un viaje, un fin de semana fuera, o simplemente una semana con demasiadas horas fuera de la casa, y necesitas dejar a tu perro o a tu gato en manos de alguien más. La duda es la misma para todos: ¿cómo saber si el lugar y la persona son los correctos?
            </p>
            <p class="mb-8 text-base leading-relaxed text-slate-600">
                Esta guía te explica las diferencias entre guardería y hospedaje, qué mirar antes de contratar, qué preguntas hacer y qué señales de alerta no deberías pasar por alto.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Guardería, hospedaje, cuidador a domicilio: cuál necesitas</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Son tres cosas distintas, y conviene tenerlo claro antes de buscar.
            </p>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                <strong>Guardería diurna.</strong> Tu mascota pasa el día ahí (por ejemplo de 9 a 18 horas) y vuelve a tu casa a dormir. Sirve si trabajas fuera y no quieres que tu perro pase el día solo.
            </p>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                <strong>Hospedaje o pensión.</strong> Tu mascota se queda a dormir ahí, una o varias noches. Sirve para viajes, fines de semana fuera, emergencias. Puede ser en la casa del cuidador o en un recinto habilitado.
            </p>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                <strong>Cuidado a domicilio.</strong> El cuidador va a tu casa o se queda en ella. Tu mascota mantiene su ambiente, sus olores, su rutina. Suele ser menos estresante para gatos y perros ansiosos, y es la única opción razonable para mascotas que no toleran salir de casa.
            </p>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Pawnecta tiene las tres modalidades en la categoría "Cuidado y hospedaje". Cuando busques, pregunta explícitamente cuál ofrece la persona.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Qué mirar antes de contratar</h3>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Espacio donde duerme y pasa el día.</strong> Pide fotos reales del lugar. Si es una casa, debe tener zona cubierta y zona exterior segura. Si es un recinto, debe estar limpio, con separación entre perros que no se conocen, y sin olores fuertes.</li>
                <li><strong>Cantidad de mascotas al mismo tiempo.</strong> Un cuidador que atiende 15 perros en una casa no les está dando atención real. Como referencia: entre 3 y 6 mascotas por cuidador es manejable; más de 8 es riesgoso.</li>
                <li><strong>Experiencia y formación.</strong> Años trabajando con mascotas, formación en primeros auxilios, haber trabajado en veterinaria. Pregunta y pide ejemplos concretos.</li>
                <li><strong>Protocolo de emergencias.</strong> ¿Qué hacen si tu mascota se enferma? ¿A qué veterinaria la llevarían? ¿Cómo y cuándo te avisan? Un buen cuidador tiene la respuesta clara, no improvisada.</li>
                <li><strong>Comunicación durante la estadía.</strong> ¿Mandan fotos o videos? ¿Con qué frecuencia? Para muchos tutores, saber cómo está su mascota cada día es parte importante del servicio.</li>
                <li><strong>Vacunas y desparasitación al día.</strong> El cuidador debería pedirte el carnet de vacunas de tu mascota, y debería garantizarte que todas las otras mascotas en el lugar también están al día. Si no pregunta nada, es señal de alerta.</li>
                <li><strong>Visita previa.</strong> Cualquier cuidador serio acepta que lleves a tu mascota a conocer el lugar antes de la estadía. Si te niegan la visita previa, piénsalo dos veces.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Preguntas clave antes de dejarla</h3>
            <ol class="list-decimal list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>¿Cuántas mascotas hay al mismo tiempo durante mi estadía?</li>
                <li>¿Dónde duerme exactamente? ¿Puedo ver una foto del lugar?</li>
                <li>¿Cómo manejan a mascotas que no se conocen entre sí?</li>
                <li>¿Qué hacen si mi mascota no quiere comer o se estresa?</li>
                <li>¿Qué pasa si se enferma? ¿A qué veterinaria la llevan?</li>
                <li>¿Cuántas veces al día la sacan al patio o al parque?</li>
                <li>¿Me pueden mandar fotos o reportes durante la estadía?</li>
                <li>¿Tienes referencias de otros tutores que pueda contactar?</li>
                <li>¿Qué tengo que llevar yo (comida, cama, juguetes, medicamentos)?</li>
                <li>¿Qué pasa si vuelvo antes o después de lo acordado?</li>
            </ol>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Precios de referencia en Santiago</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Los valores varían según la modalidad, la comuna y los servicios incluidos. Como referencia general para 2026:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Guardería diurna, día completo:</strong> entre $12.000 y $25.000.</li>
                <li><strong>Hospedaje nocturno en casa del cuidador:</strong> entre $15.000 y $35.000 por noche.</li>
                <li><strong>Cuidado en tu casa:</strong> entre $20.000 y $45.000 por día o noche, dependiendo si el cuidador se queda a dormir o solo pasa a atender.</li>
                <li><strong>Estadías largas (más de 7 noches):</strong> suele haber descuentos entre 10% y 20%.</li>
            </ul>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                En comunas como <strong>Las Condes, Vitacura, Lo Barnechea y Providencia</strong> los valores tienden a estar en el rango alto. En <strong>Ñuñoa, La Reina o Maipú</strong>, en el medio. Lo importante no es pagar lo más barato, sino tener claro qué incluye el precio: paseos diarios, comida, medicación, reportes con fotos.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Señales de alerta</h3>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>No quiere mostrar el lugar ni acepta una visita previa.</li>
                <li>No te pide el carnet de vacunas ni información de la mascota.</li>
                <li>Atiende demasiadas mascotas para el espacio que tiene.</li>
                <li>Es evasivo con la cantidad de perros u otras mascotas que hay.</li>
                <li>No tiene plan claro de emergencia veterinaria.</li>
                <li>No responde los mensajes con regularidad antes de la estadía (es señal de cómo va a responder durante).</li>
                <li>Pide todo el pago por adelantado antes de que tu mascota siquiera llegue.</li>
                <li>No tiene referencias o se molesta cuando las pides.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Algunas consideraciones para gatos</h3>
            <p class="mb-4 text-base leading-relaxed text-slate-600">
                Los gatos no son perros chicos: lo que les pasa bien es distinto.
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Mejor en casa que en guardería.</strong> La mayoría de los gatos se estresan mucho cambiando de territorio. Si puedes, prefiere un cuidador que visite tu casa a diario o que se quede en ella.</li>
                <li><strong>Cambios de comida y rutina mínimos.</strong> El cuidador debe usar la misma comida, el mismo horario y los mismos lugares.</li>
                <li><strong>Caja de arena y agua fresca sí o sí.</strong> Visitas de al menos una vez al día si el gato queda solo, idealmente dos.</li>
                <li><strong>Cuidado con gatos de solo exterior o indoor estricto.</strong> Si tu gato sale o no sale, el cuidador tiene que mantener esa misma lógica. Un gato indoor que accidentalmente queda afuera puede perderse en minutos.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Cómo encontrarlo en Pawnecta</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                En Pawnecta puedes buscar en la categoría "Cuidado y hospedaje", filtrar por tu comuna y ver los cuidadores disponibles. Cada uno tiene su perfil con fotos, descripción, precios y mascotas que acepta. Puedes contactarlo directamente por el chat o, si tiene reserva en línea activada, reservar directo por los días que necesitas.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Para cerrar</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Dejar a tu mascota con alguien más es una decisión emocional, no solo práctica. Tómate el tiempo de visitar el lugar, preguntar lo que necesites preguntar sin vergüenza, y confía en tu instinto. Si algo no te hace sentido, busca otra opción. Hay cuidadores buenísimos en Santiago; solo hay que encontrar el correcto para tu mascota.
            </p>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Y si tienes dudas, escríbenos a hola@pawnecta.com.
            </p>
        `
    },
    {
        id: "ganar-cuidando-mascotas-chile",
        slug: "como-ganar-dinero-cuidando-mascotas-chile",
        title: "Cómo ganar dinero cuidando mascotas en Chile: guía para empezar",
        excerpt: "Qué servicios puedes ofrecer, qué necesitas para partir, cuánto se cobra en Chile y cómo conseguir tus primeros clientes cuidando mascotas.",
        coverImage: "/blog/ganar-cuidando-mascotas.jpg",
        date: "2026-12-09",
        author: "Equipo Pawnecta",
        readTime: "6 min lectura",
        tags: ["Proveedores", "Cómo empezar", "Ingresos", "Paseo de perros", "Cuidado de mascotas", "Chile"],
        categoriaRelacionada: "proveedor",
        faq: [
            { q: "¿Necesito estudios para cuidar mascotas?", a: "Para paseo, cuidado y guardería no se exige un título, pero la experiencia y las evaluaciones marcan la diferencia. Para peluquería, adiestramiento y etología, la formación es importante." },
            { q: "¿Puedo hacerlo solo los fines de semana?", a: "Sí. Tú defines tu disponibilidad y las comunas donde trabajas." },
            { q: "¿Cuánto cuesta publicar en Pawnecta?", a: "Nada. Publicar es gratis y no hay comisión por reserva." },
        ],
        content: `
            <p class="lead text-lg text-slate-600 mb-8 leading-relaxed">
                Si te gustan los animales y tienes tiempo disponible, cuidar mascotas puede ser un ingreso extra real o incluso un trabajo de tiempo completo. Cada vez más personas en Chile buscan a alguien de confianza para pasear a su perro, cuidarlo cuando viajan o atenderlo en casa. En esta guía te contamos qué puedes ofrecer, qué necesitas y cómo empezar.
            </p>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Qué servicios puedes ofrecer</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                No necesitas hacerlo todo. Lo mejor es partir con uno o dos servicios que calcen con tu tiempo y tu espacio.
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><a href="/paseo" class="text-accent-600 hover:underline font-medium">Paseo de perros</a>: ideal si tienes mañanas o tardes libres. Se parte con poco y se arma una rutina con clientes fijos.</li>
                <li><a href="/cuidado" class="text-accent-600 hover:underline font-medium">Cuidado y hospedaje</a>: recibes a la mascota en tu casa o la cuidas en la suya mientras su familia viaja.</li>
                <li><a href="/guarderia-diurna" class="text-accent-600 hover:underline font-medium">Guardería diurna</a>: cuidas mascotas durante el día, mientras sus tutores trabajan.</li>
                <li><a href="/peluqueria" class="text-accent-600 hover:underline font-medium">Peluquería canina y felina</a>: requiere formación y equipamiento, pero tiene demanda constante.</li>
                <li><a href="/adiestramiento" class="text-accent-600 hover:underline font-medium">Adiestramiento y etología</a>: para quienes tienen estudios o experiencia en conducta animal.</li>
                <li><a href="/traslado" class="text-accent-600 hover:underline font-medium">Traslado de mascotas</a>: llevas mascotas al veterinario, a la peluquería o al aeropuerto.</li>
                <li>Fotografía y retratos: un nicho creativo que ha crecido mucho.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Qué necesitas para partir</h3>
            <ol class="list-decimal list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Experiencia real con animales.</strong> No hace falta un título para pasear o cuidar, pero sí saber manejar a un perro nervioso, reconocer señales de estrés y reaccionar ante una emergencia.</li>
                <li><strong>Un espacio seguro</strong>, si vas a recibir mascotas: cerrado, limpio y sin riesgos de escape.</li>
                <li><strong>Tiempo ordenado.</strong> Los tutores valoran la puntualidad más que casi cualquier otra cosa.</li>
                <li><strong>Buenas fotos.</strong> Tu espacio, tú con animales y los paseos que haces. Es lo primero que mira un tutor.</li>
                <li><strong>Formalidad.</strong> Si vas a trabajar de forma regular, infórmate en el Servicio de Impuestos Internos sobre cómo emitir boletas por tus servicios.</li>
            </ol>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Cuánto se cobra en Chile</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Los precios varían según la comuna, la experiencia y lo que incluye el servicio. Como referencia, estos son los valores típicos de los servicios publicados hoy en Pawnecta:
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li><strong>Paseo de perros</strong>: alrededor de $4.500 por hora.</li>
                <li><strong>Cuidado y hospedaje</strong>: alrededor de $9.000 por noche.</li>
            </ul>
            <blockquote class="border-l-4 border-accent-600 bg-accent-50 p-4 text-slate-700 my-6 rounded-r-lg">
                <p class="italic">Un consejo: no partas con el precio más bajo. Un precio muy barato genera desconfianza. Es mejor un precio razonable con una descripción clara de lo que incluye.</p>
            </blockquote>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Cómo conseguir tus primeros clientes</h3>
            <ol class="list-decimal list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>Parte por tu círculo: vecinos, compañeros de trabajo y el grupo de tu edificio o condominio.</li>
                <li>Pide una evaluación a cada cliente. Las primeras reseñas son las que más cuestan y las que más pesan.</li>
                <li>Envía fotos durante el servicio. Es lo que más tranquiliza a un tutor y lo que hace que vuelva.</li>
                <li>Sé claro con tus condiciones: horarios, tamaños de mascota que aceptas, comunas que cubres y qué pasa si hay una cancelación.</li>
                <li>Publica tu servicio donde los tutores ya están buscando.</li>
            </ol>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Cómo te ayuda Pawnecta</h3>
            <p class="mb-6 text-base leading-relaxed text-slate-600">
                Pawnecta es una plataforma chilena que conecta tutores con proveedores de servicios para mascotas. Publicar es gratis y no cobraremos comisión: lo que cobras queda entre tú y el tutor.
            </p>
            <ul class="list-disc list-inside mb-6 text-base leading-relaxed text-slate-600 space-y-2">
                <li>Publicas tu servicio en pocos minutos y lo completas después.</li>
                <li>Los tutores te encuentran por categoría y comuna.</li>
                <li>Recibes solicitudes de reserva y mensajes en tu panel.</li>
                <li>Puedes verificar tu identidad para mostrar un sello de confianza en tu ficha.</li>
            </ul>

            <h3 class="text-xl font-bold text-slate-800 mt-8 mb-4">Preguntas frecuentes</h3>
            <div class="space-y-6 mb-6">
                <div>
                    <p class="font-semibold text-slate-800 mb-2">¿Necesito estudios para cuidar mascotas?</p>
                    <p class="text-base leading-relaxed text-slate-600">Para paseo, cuidado y guardería no se exige un título, pero la experiencia y las evaluaciones marcan la diferencia. Para peluquería, adiestramiento y etología, la formación es importante.</p>
                </div>
                <div>
                    <p class="font-semibold text-slate-800 mb-2">¿Puedo hacerlo solo los fines de semana?</p>
                    <p class="text-base leading-relaxed text-slate-600">Sí. Tú defines tu disponibilidad y las comunas donde trabajas.</p>
                </div>
                <div>
                    <p class="font-semibold text-slate-800 mb-2">¿Cuánto cuesta publicar en Pawnecta?</p>
                    <p class="text-base leading-relaxed text-slate-600">Nada. Publicar es gratis y no hay comisión por reserva.</p>
                </div>
            </div>
        `
    }
];

export const BLOG_POSTS = RAW_POSTS.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
