// =========================================================
// BLOQUE 1: IMPORTS Y MAPA DE ÍCONOS SOCIALES
// =========================================================

import { MessageCircle } from 'lucide-react' // Ícono para el canal de WhatsApp
import { Logo } from './Logo' // Logo de Grupo Dental Alba
import { FacebookIcon, InstagramIcon } from './SocialIcons' // Íconos vectoriales de redes sociales
import { locationMapsUrl, locations, navLinks, socialLinks } from './siteData' // Datos de navegación, sedes y redes

const socialIcons = {
  whatsapp: MessageCircle,
  instagram: InstagramIcon,
  facebook: FacebookIcon,
} // Relación entre id de red social/canal y su componente de ícono

// =========================================================
// BLOQUE 2: COMPONENTE DE PIE DE PÁGINA
// =========================================================

// Muestra el footer público con logo, redes sociales, enlaces rápidos y datos de ambas sedes.
export function SiteFooter() {
  const year = new Date().getFullYear() // Año actual para el aviso de derechos reservados

  return (
    <footer id="contacto" className="scroll-mt-24 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-24 md:px-8 md:pt-16 md:pb-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.25fr_0.8fr_1fr_1fr] lg:gap-12">
          {/* Columna 1: Logo y redes sociales */}
          <div>
            <Logo tagline={false} />
            <ul className="mt-6 flex items-center gap-2">
              {socialLinks.map((social) => {
                const Icon = socialIcons[social.id]
                if (!Icon) return null

                return (
                  <li key={social.id}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className="landing-shadow-soft flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#1E3A5F]/40 hover:text-[#1E3A5F] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40"
                    >
                      <Icon className="size-[18px]" />
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Columna 2: Enlaces rápidos */}
          <nav aria-label="Links rápidos">
            <h3 className="font-landing-display text-sm font-semibold text-slate-900">
              Links rápidos
            </h3>
            <ul className="mt-4 space-y-2.5">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm text-slate-600 transition-colors hover:text-[#1E3A5F]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#consulta"
                  className="text-sm font-medium text-[#1E3A5F] underline-offset-4 transition-colors hover:underline"
                >
                  Solicitar turno
                </a>
              </li>
            </ul>
          </nav>

          {/* Columnas 3 y 4: Información de ambas sedes */}
          {locations.map((location) => (
            <div key={location.id}>
              <h3 className="font-landing-display text-sm font-semibold text-slate-900">
                {location.name}
              </h3>
              <address className="mt-4 space-y-2 text-sm leading-relaxed text-slate-600 not-italic">
                <p>
                  <a
                    href={locationMapsUrl(location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#1E3A5F]"
                  >
                    {location.address}
                  </a>
                </p>
                <p>
                  <a href={location.phoneHref} className="transition-colors hover:text-[#1E3A5F]">
                    {location.phone}
                  </a>
                </p>
                {location.hours.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </address>
            </div>
          ))}
        </div>

        {/* Barra inferior de derechos reservados */}
        <div className="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Grupo Dental Alba. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  )
}