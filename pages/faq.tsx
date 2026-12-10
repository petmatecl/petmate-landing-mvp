import Head from "next/head";
import { useState } from "react";
import { ChevronDown, ChevronUp, HelpCircle, Search } from "lucide-react";

const faqs = [
    {
        question: "¿Necesito crear una cuenta para buscar servicios?",
        answer: "No. Puedes explorar todos los servicios y perfiles sin registrarte. Solo necesitas una cuenta cuando quieras contactar a un proveedor o dejar una evaluación."
    },
    {
        question: "¿Usar Pawnecta tiene costo?",
        answer: "No. Buscar, contactar y reservar es gratis. Solo pagas el servicio, directo a quien lo presta."
    },
    {
        question: "¿Cómo sé que los proveedores son de confianza?",
        answer: "Los proveedores pueden verificar su identidad subiendo su RUT y foto de carnet — los verificados muestran el badge de identidad verificada en su ficha. Además, solo pueden escribir evaluaciones los usuarios que contactaron al proveedor, y cada evaluación pasa por moderación antes de publicarse."
    },
    {
        question: "¿Cómo contacto a un proveedor?",
        answer: "Cada proveedor elige cómo quiere ser contactado: por chat interno de Pawnecta, WhatsApp o teléfono. Verás los botones disponibles directamente en su perfil."
    },
    {
        question: "¿Pawnecta procesa los pagos?",
        answer: "Por ahora no. El pago se coordina directamente entre tú y el proveedor, como ambos prefieran (transferencia, efectivo, etc.). Pawnecta facilita la conexión."
    },
    {
        question: "¿Puedo dejar una evaluación después del servicio?",
        answer: "Sí, y te lo agradecemos. Las evaluaciones ayudan a otros dueños a elegir mejor. Solo puedes evaluar proveedores con los que hayas tenido contacto en la plataforma. Cada evaluación pasa por moderación antes de publicarse."
    },
    {
        question: "¿Cuánto cuesta publicar en Pawnecta?",
        answer: "Publicar es completamente gratis. Puedes crear tu perfil y publicar tus servicios sin pagar nada. En el futuro ofreceremos opciones de mayor visibilidad para quienes quieran destacarse, pero la presencia básica siempre será gratuita."
    },
    {
        question: "¿Cómo se va a financiar Pawnecta?",
        answer: "Pawnecta no cobra comisión ni participa de tus pagos. Nos financiaremos con publicidad de marcas relacionadas con mascotas y con opciones voluntarias para destacar tu ficha. Publicar y recibir clientes seguirá siendo gratis."
    },
    {
        question: "¿Cómo me registro como proveedor?",
        answer: "Ve a Registrarse y elige 'Quiero ofrecer servicios'. Completa el formulario y confirma tu correo — tu cuenta queda activa de inmediato y puedes publicar tus servicios. Si quieres el badge de identidad verificada en tu ficha, sube tu RUT y foto de carnet desde tu panel: revisamos las verificaciones apenas podamos."
    },
    {
        question: "¿Qué servicios puedo publicar?",
        answer: "Cualquier servicio relacionado con el cuidado animal: hospedaje, cuidado a domicilio, paseos, peluquería canina o felina, veterinaria a domicilio, adiestramiento y guardería diurna. Si ofreces algo distinto, contáctanos y lo evaluamos."
    },
    {
        question: "¿Puedo publicar más de un servicio?",
        answer: "Sí. Desde tu panel puedes crear tantos servicios como quieras, cada uno con su propia descripción, fotos, precio y disponibilidad."
    },
    {
        question: "¿Quién ve mis datos de contacto?",
        answer: "Tú decides. Al configurar tu perfil eliges si mostrar tu WhatsApp, teléfono o email públicamente. También puedes optar por recibir contacto solo a través del chat interno de Pawnecta, sin exponer ningún dato personal."
    }
];

export default function FAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);
    const [query, setQuery] = useState("");

    const filteredFaqs = query.trim() === ""
        ? faqs.map((faq, index) => ({ ...faq, originalIndex: index }))
        : faqs
            .map((faq, index) => ({ ...faq, originalIndex: index }))
            .filter(faq =>
                faq.question.toLowerCase().includes(query.toLowerCase()) ||
                faq.answer.toLowerCase().includes(query.toLowerCase())
            );

    const toggleFAQ = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <>
            <Head>
                <title>Preguntas Frecuentes | Pawnecta</title>
                <meta name="description" content="Resuelve tus dudas sobre Pawnecta. Aprende cómo conectamos tutores con cuidadores de confianza en Chile." />
                <link rel="canonical" href="https://www.pawnecta.com/faq" />
                <meta property="og:type" content="website" />
                <meta property="og:url" content="https://www.pawnecta.com/faq" />
                <meta property="og:title" content="Preguntas Frecuentes | Pawnecta" />
                <meta property="og:description" content="Resuelve tus dudas sobre Pawnecta." />
                <meta property="og:image" content="https://www.pawnecta.com/og-image.jpg" />
                <meta property="og:locale" content="es_CL" />
                <meta property="og:site_name" content="Pawnecta" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content="Preguntas Frecuentes | Pawnecta" />
                <meta name="twitter:description" content="Resuelve tus dudas sobre Pawnecta." />
                <meta name="twitter:image" content="https://www.pawnecta.com/og-image.jpg" />
            </Head>

            <div className="flex-grow py-12 px-4 sm:px-6 lg:px-8 font-sans text-slate-900">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-12">
                        <div className="inline-flex items-center justify-center p-3 bg-accent-100 text-accent-600 rounded-full mb-4">
                            <HelpCircle size={32} />
                        </div>
                        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">
                            Preguntas Frecuentes
                        </h1>
                        <p className="text-lg text-slate-600">
                            Todo lo que necesitas saber sobre Pawnecta y el cuidado de tu mascota.
                        </p>
                    </div>

                    {/* Buscador */}
                    <div className="relative mb-8">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
                        <label htmlFor="faq-search" className="sr-only">Buscar en preguntas frecuentes</label>
                        <input
                            id="faq-search"
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Busca una pregunta o palabra clave..."
                            className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-2xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-accent-600 focus:border-accent-600 placeholder:text-slate-500 transition-colors"
                        />
                    </div>

                    <div className="space-y-4">
                        {filteredFaqs.length === 0 ? (
                            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
                                <p className="text-slate-500 text-sm mb-3">
                                    No se encontraron preguntas que coincidan con &ldquo;{query}&rdquo;
                                </p>
                                <button
                                    onClick={() => setQuery("")}
                                    className="text-sm text-accent-700 hover:text-accent-800 font-medium underline underline-offset-2"
                                >
                                    Limpiar búsqueda
                                </button>
                            </div>
                        ) : filteredFaqs.map((faq) => {
                            const index = faq.originalIndex;
                            return (
                            <div
                                key={index}
                                className={`bg-white rounded-2xl border transition-all duration-300 overflow-hidden ${openIndex === index
                                    ? "border-accent-600 shadow-md"
                                    : "border-slate-300 hover:border-accent-600"
                                    }`}
                            >
                                <button
                                    id={`faq-button-${index}`}
                                    aria-expanded={openIndex === index}
                                    aria-controls={`faq-panel-${index}`}
                                    onClick={() => toggleFAQ(index)}
                                    className="w-full flex items-center justify-between p-5 text-left focus:outline-none"
                                >
                                    <span className={`text-lg font-semibold ${openIndex === index ? "text-accent-700" : "text-slate-900"}`}>
                                        {faq.question}
                                    </span>
                                    {openIndex === index ? (
                                        <ChevronUp className="text-accent-600 transition-transform" />
                                    ) : (
                                        <ChevronDown className="text-slate-500 transition-transform" />
                                    )}
                                </button>
                                <div
                                    id={`faq-panel-${index}`}
                                    role="region"
                                    aria-labelledby={`faq-button-${index}`}
                                    className={`px-5 pb-5 text-slate-600 leading-relaxed transition-all duration-300 ease-in-out ${openIndex === index ? "block opacity-100" : "hidden opacity-0"
                                        }`}
                                >
                                    {faq.answer}
                                </div>
                            </div>
                            );
                        })}
                    </div>

                    <div className="mt-12 text-center bg-white p-8 rounded-2xl border-2 border-slate-300 shadow-sm">
                        <h3 className="text-xl font-semibold text-slate-900 tracking-tight mb-2">¿No encontraste la respuesta?</h3>
                        <p className="text-slate-600 mb-6">Estamos aquí para ayudarte. Contáctanos directamente.</p>
                        <a
                            href="mailto:contacto@pawnecta.com"
                            className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-xl text-white bg-accent-600 hover:bg-accent-700 transition w-full sm:w-auto"
                        >
                            Contactar Soporte
                        </a>
                    </div>
                </div>
            </div>
        </>
    );
}
