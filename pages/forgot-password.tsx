import React, { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import Image from "next/image";
import * as Sentry from "@sentry/nextjs";
import { Mail, Loader2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "").trim();

    if (!email) {
      setMessage({ type: "error", text: "Por favor ingresa tu correo." });
      return;
    }

    try {
      setLoading(true);

      // Sprint fix-forgot-pw (2026-12-04) — antes se usaba
      // `supabase.auth.resetPasswordForEmail()` que delegaba el envío al
      // SMTP interno de Supabase (sin AUDIT_INBOX redirect en staging,
      // sin Sentry capture ante fail, sin dominio verificado). Ahora el
      // endpoint server genera el link via admin + envía por lib/resend.
      const response = await fetch("/api/auth/send-recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (response.ok) {
        // 200: éxito o email no registrado. Copy anti-enumeration
        // idéntico en ambos casos — el usuario no sabe si su email
        // existe (previene enumeration attacks).
        setMessage({
          type: "success",
          text: "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.",
        });
      } else if (response.status === 400) {
        // Entrada inválida (email malformado al parsing Zod del server).
        setMessage({ type: "error", text: "El correo no tiene un formato válido." });
      } else {
        // 502/5xx/otros: fallo global del servicio. NO revela existencia
        // del email porque este estado afecta a cualquier solicitud por
        // igual. El operador verá el Sentry capture del server-side.
        const err = new Error(`send-recovery non-2xx: ${response.status}`);
        Sentry.captureException(err, {
          tags: { subsystem: 'forgot-password', http_status: String(response.status) },
        });
        setMessage({
          type: "error",
          text: "Tuvimos un problema procesando tu solicitud. Intenta de nuevo en unos minutos o escríbenos a contacto@pawnecta.com.",
        });
      }
    } catch (err) {
      // Fallo de red (sin conexión, timeout, DNS, etc.) — también afecta
      // a cualquier solicitud por igual; no revela existencia.
      Sentry.captureException(err, {
        tags: { subsystem: 'forgot-password', stage: 'fetch-catch' },
      });
      setMessage({
        type: "error",
        text: "No pudimos conectar con el servidor. Verifica tu conexión e intenta de nuevo.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head>
        <title>Recuperar Contraseña | Pawnecta</title>
        <meta name="description" content="Recupera el acceso a tu cuenta de Pawnecta. Te enviaremos un enlace para restablecer tu contraseña." />
      </Head>

      <div className="min-h-screen bg-slate-50 flex flex-col">
        {/* Mini header */}
        <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between max-w-7xl mx-auto w-full">
          <Link href="/">
            <Image src="/pawnecta_logo_final-trans.png" alt="Pawnecta" width={110} height={32} className="h-7 w-auto" />
          </Link>
          <Link href="/login" className="text-sm font-semibold text-slate-600 hover:text-accent-600 transition-colors">
            ← Volver al inicio de sesión
          </Link>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 w-full max-w-md shadow-sm">
            <Link href="/login" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-accent-600 transition-colors mb-4">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Volver
            </Link>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">Recuperar contraseña</h1>
              <p className="text-sm text-slate-500">
                Ingresa tu correo y te enviaremos un enlace para restablecerla.
              </p>
            </div>

            {/* Sprint form-post (2026-09-08) — ver pages/api/noop.ts. */}
            <form onSubmit={handleSubmit} method="post" action="/api/noop" className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="email" className="text-sm font-medium text-slate-700 block">
                  Correo
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                    <Mail size={18} />
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="tu@correo.com"
                    autoComplete="off"
                    required
                    className="w-full h-12 pl-10 pr-4 border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-accent-600 focus:bg-white text-sm text-slate-900"
                  />
                </div>
              </div>

              {message && (
                <div
                  className={`p-4 rounded-lg text-sm font-medium border ${message.type === "error"
                      ? "bg-danger-50 text-danger-700 border-danger-200"
                      : "bg-success-50 text-success-800 border-success-200"
                    }`}
                  role="alert"
                >
                  {message.text}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 bg-accent-600 hover:bg-accent-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                disabled={loading}
              >
                {loading ? <><Loader2 size={18} className="animate-spin" /> Enviando...</> : "Enviar enlace"}
              </button>

              <div className="flex items-center justify-between mt-2 text-sm text-slate-500">
                <Link href="/login" className="hover:text-accent-600 hover:underline">
                  Iniciar sesión
                </Link>
                <Link href="/register" className="hover:text-accent-600 hover:underline">
                  Crear cuenta
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
