// components/Footer.tsx
import Link from "next/link";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { SOCIAL_LINKS } from "../lib/socialLinks";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">

      {/* BANDA PRINCIPAL — 3 columnas */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">

        {/* Brand */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="relative block">
              {/* Sprint home-carrusel punto 0 (2026-11-12 URGENTE): fix de
                  cls-footer que deformó el logo porque asumió aspect 130/36
                  cuando el PNG real es 1045×185 (ratio 5.65). Fix correcto:
                  width/height intrínsecos reales + `style aspectRatio` que
                  reserva espacio pre-load (evita CLS sin depender de
                  intrinsic size que no está disponible con `loading="lazy"`)
                  + `w-auto` deja al browser calcular el width desde el CSS
                  height × aspect correcto. */}
              <Image
                src="/pawnecta_logo_final-trans.png"
                alt="Pawnecta"
                width={1045}
                height={185}
                className="h-8 sm:h-9 w-auto"
                style={{ aspectRatio: '1045 / 185' }}
              />
            </Link>
          </div>
          <p className="text-sm text-slate-500 leading-relaxed">
            Conectamos tutores con cuidadores de confianza en Chile.
          </p>
          {/* Dirección física removida del footer publico por razon de
              privacidad — vive solo en /terminos y /privacidad como dato
              del responsable legal. "Interactive SpA" (nombre legal) se
              mantiene porque no expone direccion ni info personal. */}
          <p className="text-xs text-slate-500 leading-relaxed">
            Interactive SpA
          </p>
        </div>

        {/* Servicios */}
        {/* Sprint fix-footer-links (2026-11-20): removidos `hospedaje` + `etologia`
            porque no existen como slugs activos en `categorias_servicio` (prod).
            Verificado via MCP supabase-prod-ro — 9 categorías activas:
            adiestramiento, cuidado, fotografia, guarderia, paseos, peluqueria,
            retratos, traslado, veterinario. Cuidado absorbió el concepto de
            "hospedaje" (nombre display: "Cuidado y Hospedaje"). */}
        <div>
          <h3 className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-4">Servicios</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li><Link href="/explorar?categoria=cuidado" className="hover:text-accent-600 transition-colors">Cuidado y Hospedaje</Link></li>
            <li><Link href="/explorar?categoria=guarderia" className="hover:text-accent-600 transition-colors">Guardería diurna</Link></li>
            <li><Link href="/explorar?categoria=paseos" className="hover:text-accent-600 transition-colors">Paseador de perros</Link></li>
            <li><Link href="/explorar?categoria=peluqueria" className="hover:text-accent-600 transition-colors">Peluquería</Link></li>
            <li><Link href="/explorar?categoria=adiestramiento" className="hover:text-accent-600 transition-colors">Adiestramiento</Link></li>
            <li><Link href="/explorar?categoria=veterinario" className="hover:text-accent-600 transition-colors">Veterinario a domicilio</Link></li>
            <li><Link href="/explorar?categoria=fotografia" className="hover:text-accent-600 transition-colors">Fotografía de mascotas</Link></li>
            <li><Link href="/explorar?categoria=retratos" className="hover:text-accent-600 transition-colors">Retratos de mascotas</Link></li>
            <li><Link href="/explorar?categoria=traslado" className="hover:text-accent-600 transition-colors">Traslado</Link></li>
          </ul>
        </div>

        {/* Pawnecta + Contacto fusionado */}
        <div>
          <h3 className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-4">Pawnecta</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li><Link href="/quienes-somos" className="hover:text-accent-600 transition-colors">Quiénes somos</Link></li>
            <li><Link href="/faq" className="hover:text-accent-600 transition-colors">Preguntas frecuentes</Link></li>
            <li><Link href="/blog" className="hover:text-accent-600 transition-colors">Blog</Link></li>
            <li><Link href="/register?rol=proveedor" className="hover:text-accent-600 transition-colors">Publicar mi servicio</Link></li>
            <li><Link href="mailto:contacto@pawnecta.com" className="hover:text-accent-600 transition-colors">contacto@pawnecta.com</Link></li>
          </ul>
        </div>

      </div>

      {/* DIRECTORIO SEO — colapsable */}
      <div className="border-t border-slate-300 py-12 mt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <details className="group">
            <summary className="cursor-pointer list-none flex items-center justify-between [&::-webkit-details-marker]:hidden text-xs font-medium text-slate-500 uppercase tracking-widest hover:text-accent-600 transition-colors">
              <span>Explorar por categoría y comuna</span>
              <ChevronDown size={20} className="text-slate-500 transition-transform group-open:rotate-180" />
            </summary>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 mt-8">

              {/* Cuidado y Hospedaje — sprint fix-footer-links (2026-11-20):
                  reemplazó el bloque `hospedaje` (slug obsoleto, categoría
                  fusionada en `cuidado`). */}
              <div>
                <Link href="/explorar?categoria=cuidado" className="text-sm font-semibold text-accent-700 hover:text-accent-600 mb-4 block">Cuidado y Hospedaje</Link>
                <ul className="space-y-3 text-[13px] text-slate-500">
                  <li><Link href="/explorar?categoria=cuidado&comuna=Providencia" className="hover:text-accent-600 transition-colors">Providencia</Link></li>
                  <li><Link href="/explorar?categoria=cuidado&comuna=Las Condes" className="hover:text-accent-600 transition-colors">Las Condes</Link></li>
                  <li><Link href="/explorar?categoria=cuidado&comuna=Ñuñoa" className="hover:text-accent-600 transition-colors">Ñuñoa</Link></li>
                  <li><Link href="/explorar?categoria=cuidado&comuna=Vitacura" className="hover:text-accent-600 transition-colors">Vitacura</Link></li>
                  <li><Link href="/explorar?categoria=cuidado&comuna=Santiago" className="hover:text-accent-600 transition-colors">Santiago Centro</Link></li>
                </ul>
              </div>

              {/* Guardería — sprint fix-footer-links (2026-11-20): reemplazó
                  el bloque `domicilio` (slug obsoleto, no existe reemplazo
                  semántico directo; guarderia es categoría activa con
                  demanda real). */}
              <div>
                <Link href="/explorar?categoria=guarderia" className="text-sm font-semibold text-accent-700 hover:text-accent-600 mb-4 block">Guardería Diurna</Link>
                <ul className="space-y-3 text-[13px] text-slate-500">
                  <li><Link href="/explorar?categoria=guarderia&comuna=Providencia" className="hover:text-accent-600 transition-colors">Providencia</Link></li>
                  <li><Link href="/explorar?categoria=guarderia&comuna=Las Condes" className="hover:text-accent-600 transition-colors">Las Condes</Link></li>
                  <li><Link href="/explorar?categoria=guarderia&comuna=Ñuñoa" className="hover:text-accent-600 transition-colors">Ñuñoa</Link></li>
                  <li><Link href="/explorar?categoria=guarderia&comuna=La Florida" className="hover:text-accent-600 transition-colors">La Florida</Link></li>
                  <li><Link href="/explorar?categoria=guarderia&comuna=Maipú" className="hover:text-accent-600 transition-colors">Maipú</Link></li>
                </ul>
              </div>

              {/* Paseos */}
              <div>
                <Link href="/explorar?categoria=paseos" className="text-sm font-semibold text-accent-700 hover:text-accent-600 mb-4 block">Paseadores</Link>
                <ul className="space-y-3 text-[13px] text-slate-500">
                  <li><Link href="/explorar?categoria=paseos&comuna=Providencia" className="hover:text-accent-600 transition-colors">Providencia</Link></li>
                  <li><Link href="/explorar?categoria=paseos&comuna=Las Condes" className="hover:text-accent-600 transition-colors">Las Condes</Link></li>
                  <li><Link href="/explorar?categoria=paseos&comuna=Ñuñoa" className="hover:text-accent-600 transition-colors">Ñuñoa</Link></li>
                  <li><Link href="/explorar?categoria=paseos&comuna=Santiago" className="hover:text-accent-600 transition-colors">Santiago Centro</Link></li>
                  <li><Link href="/explorar?categoria=paseos&comuna=Macul" className="hover:text-accent-600 transition-colors">Macul</Link></li>
                </ul>
              </div>

              {/* Peluquería */}
              <div>
                <Link href="/explorar?categoria=peluqueria" className="text-sm font-semibold text-accent-700 hover:text-accent-600 mb-4 block">Peluquería</Link>
                <ul className="space-y-3 text-[13px] text-slate-500">
                  <li><Link href="/explorar?categoria=peluqueria&comuna=Providencia" className="hover:text-accent-600 transition-colors">Providencia</Link></li>
                  <li><Link href="/explorar?categoria=peluqueria&comuna=Las Condes" className="hover:text-accent-600 transition-colors">Las Condes</Link></li>
                  <li><Link href="/explorar?categoria=peluqueria&comuna=Ñuñoa" className="hover:text-accent-600 transition-colors">Ñuñoa</Link></li>
                  <li><Link href="/explorar?categoria=peluqueria&comuna=Peñalolén" className="hover:text-accent-600 transition-colors">Peñalolén</Link></li>
                  <li><Link href="/explorar?categoria=peluqueria&comuna=La Reina" className="hover:text-accent-600 transition-colors">La Reina</Link></li>
                </ul>
              </div>

              {/* Veterinario */}
              <div>
                <Link href="/explorar?categoria=veterinario" className="text-sm font-semibold text-accent-700 hover:text-accent-600 mb-4 block">Veterinarios</Link>
                <ul className="space-y-3 text-[13px] text-slate-500">
                  <li><Link href="/explorar?categoria=veterinario&comuna=Providencia" className="hover:text-accent-600 transition-colors">Providencia</Link></li>
                  <li><Link href="/explorar?categoria=veterinario&comuna=Las Condes" className="hover:text-accent-600 transition-colors">Las Condes</Link></li>
                  <li><Link href="/explorar?categoria=veterinario&comuna=Ñuñoa" className="hover:text-accent-600 transition-colors">Ñuñoa</Link></li>
                  <li><Link href="/explorar?categoria=veterinario&comuna=San Miguel" className="hover:text-accent-600 transition-colors">San Miguel</Link></li>
                  <li><Link href="/explorar?categoria=veterinario&comuna=Santiago" className="hover:text-accent-600 transition-colors">Santiago Centro</Link></li>
                </ul>
              </div>

              {/* Adiestramiento */}
              <div>
                <Link href="/explorar?categoria=adiestramiento" className="text-sm font-semibold text-accent-700 hover:text-accent-600 mb-4 block">Adiestramiento</Link>
                <ul className="space-y-3 text-[13px] text-slate-500">
                  <li><Link href="/explorar?categoria=adiestramiento&comuna=Providencia" className="hover:text-accent-600 transition-colors">Providencia</Link></li>
                  <li><Link href="/explorar?categoria=adiestramiento&comuna=Las Condes" className="hover:text-accent-600 transition-colors">Las Condes</Link></li>
                  <li><Link href="/explorar?categoria=adiestramiento&comuna=Ñuñoa" className="hover:text-accent-600 transition-colors">Ñuñoa</Link></li>
                  <li><Link href="/explorar?categoria=adiestramiento&comuna=Lo Barnechea" className="hover:text-accent-600 transition-colors">Lo Barnechea</Link></li>
                  <li><Link href="/explorar?categoria=adiestramiento&comuna=Vitacura" className="hover:text-accent-600 transition-colors">Vitacura</Link></li>
                </ul>
              </div>

            </div>
          </details>
        </div>
      </div>

      {/* BANDA INFERIOR — copyright + legal + social en una fila.
          Sprint RRSS-ICONS (2026-11-24): pb-28 lg:pb-24 para dejar
          espacio al FeedbackWidget flotante (bottom-24 mobile +
          w-12 h-12 ≈ 144px clearance; bottom-6 lg + h~40px ≈ 70px).
          Sin padding, el bubble flotante tapa los icons al fin del
          scroll. */}
      {/* Sprint HOME-GRATIS-AMBOS (2026-12-09): línea de compromiso explícita.
          Copy aprobado PO — no modificar sin GO. */}
      <div className="border-t border-slate-200 bg-slate-50 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-slate-600">
            Pawnecta es gratis para tutores y proveedores. Sin comisiones.
          </p>
        </div>
      </div>

      <div className="border-t border-slate-200 py-5 pb-28 lg:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">© 2026 Pawnecta. Todos los derechos reservados.</p>
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <Link href="/terminos" className="hover:text-accent-600 transition-colors">Términos y Condiciones</Link>
            <span className="text-slate-300">·</span>
            <Link href="/privacidad" className="hover:text-accent-600 transition-colors">Política de Privacidad</Link>
            <span className="text-slate-300">·</span>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('open-cookie-settings'))}
              className="hover:text-accent-600 transition-colors text-left"
            >
              Configurar cookies
            </button>
          </div>
          <div className="flex items-center gap-2">
            {SOCIAL_LINKS.map(({ name, href, Icon }) => (
              <Link
                key={name}
                href={href}
                aria-label={name}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-accent-50 hover:text-accent-600 hover:border-accent-600 transition-all"
              >
                <Icon size={18} className="shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>

    </footer>
  );
}

export default Footer;
