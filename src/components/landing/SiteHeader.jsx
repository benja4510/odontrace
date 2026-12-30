// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useEffect, useState } from 'react' // Hooks para el menú móvil y listeners de teclado/resize
import { CalendarCheck, ChevronRight, Clock, LogIn, MapPin, Menu, Phone, X } from 'lucide-react' // Íconos de barra superior, botones y menú
import { Logo } from './Logo' // Logo vectorial de Grupo Dental Alba
import { LandingButton } from './LandingButton' // Botón/enlace reutilizable de la landing
import { navLinks } from './siteData' // Enlaces de navegación principal

// =========================================================
// BLOQUE 2: COMPONENTE DE CABECERA FIJA
// =========================================================

// Renderiza la barra superior fija de la landing pública con navegación y acceso al panel /panel.
export function SiteHeader() {
  const [open, setOpen] = useState(false) // Estado que controla el menú desplegable en móvil

  // Cierra el menú móvil al presionar Escape o al agrandar la ventana a escritorio.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  // =========================================================
  // BLOQUE 3: RETURN / JSX
  // =========================================================

  return (
    <header className="landing-shadow-soft fixed inset-x-0 top-0 z-50 border-b border-slate-200 bg-white text-slate-900">
      {/* Barra superior informativa */}
      <div className="bg-[#1E3A5F] text-white/90">
        <div className="mx-auto flex h-9 w-full max-w-5xl items-center justify-between gap-4 px-5 text-xs">
          {/* Izquierda: teléfono + horario */}
          <div className="flex shrink-0 items-center gap-4">
            <a
              href="tel:+543804665350"
              className="inline-flex items-center gap-1.5 font-medium text-white transition-colors hover:text-sky-200"
            >
              <Phone className="size-3.5 text-sky-300" aria-hidden="true" />
              (0380) 466-5350
            </a>
            <span className="inline-flex items-center gap-1.5 text-white/80 max-lg:sr-only">
              <Clock className="size-3.5 text-sky-300" aria-hidden="true" />
              Lun a Vie · Atención con turno
            </span>
          </div>

          {/* Derecha: sedes + redes */}
          <div className="flex min-w-0 items-center gap-3">
            <a
              href="#sucursales"
              className="flex min-w-0 items-center gap-1.5 truncate transition-colors hover:text-white max-md:sr-only"
            >
              <MapPin className="size-3.5 shrink-0 text-sky-300" aria-hidden="true" />
              <span className="truncate">
                Bazán y Bustos 155 · Av. Ángel Vicente Peñaloza 463
              </span>
            </a>

            {/* Botones circulares de redes */}
            <div className="flex shrink-0 items-center gap-1.5">
              <a
                href="https://wa.me/5493804665350?text=Hola,%20quisiera%20hacer%20una%20consulta"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="flex size-6 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
              >
                <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.05L2.5 22l5.09-1.03A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.18 8.18 0 0 1-4.17-1.14l-.3-.18-3.02.61.64-2.94-.2-.31a8.2 8.2 0 1 1 7.05 3.96Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.17-.29.19-.53.06a6.7 6.7 0 0 1-1.98-1.22 7.43 7.43 0 0 1-1.37-1.7c-.14-.25-.02-.38.1-.5.12-.11.25-.29.38-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.17 0-.43.06-.66.31-.22.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.17 1.73 2.64 4.2 3.7.59.26 1.05.41 1.4.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.66-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.47-.28Z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/grupodentalalba"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex size-6 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
              >
                <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23a3.7 3.7 0 0 1-.9 1.38 3.7 3.7 0 0 1-1.38.9c-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.21 8.8 2.2 12 2.2Zm0 1.62c-3.15 0-3.52.01-4.76.07-.95.04-1.46.2-1.8.33-.45.18-.77.38-1.11.72-.34.34-.54.66-.72 1.11-.13.34-.29.85-.33 1.8-.06 1.24-.07 1.61-.07 4.76s.01 3.52.07 4.76c.04.95.2 1.46.33 1.8.18.45.38.77.72 1.11.34.34.66.54 1.11.72.34.13.85.29 1.8.33 1.24.06 1.61.07 4.76.07s3.52-.01 4.76-.07c.95-.04 1.46-.2 1.8-.33.45-.18.77-.38 1.11-.72.34-.34.54-.66.72-1.11.13-.34.29-.85.33-1.8.06-1.24.07-1.61.07-4.76s-.01-3.52-.07-4.76c-.04-.95-.2-1.46-.33-1.8a3 3 0 0 0-.72-1.11 3 3 0 0 0-1.11-.72c-.34-.13-.85-.29-1.8-.33-1.24-.06-1.61-.07-4.76-.07Zm0 3.05a5.13 5.13 0 1 1 0 10.26 5.13 5.13 0 0 1 0-10.26Zm0 8.46a3.33 3.33 0 1 0 0-6.66 3.33 3.33 0 0 0 0 6.66Zm6.53-8.66a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0Z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/grupodentalalba"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex size-6 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
              >
                <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.87.24-1.46 1.5-1.46H16.7V3.9A23 23 0 0 0 14.3 3.8c-2.38 0-4 1.45-4 4.1V10H7.6v3h2.7v8h3.2Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Barra principal de navegación */}
      <div className="mx-auto grid h-20 w-full max-w-[1440px] grid-cols-[1fr_auto] items-center gap-6 px-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-10 xl:px-12">
        {/* Izquierda: Logo corrido hacia los links (mismo respiro que la derecha) */}
        <div className="flex items-center justify-self-start lg:justify-self-end lg:pr-2">
          <Logo tagline={false} className="shrink-0" />
        </div>

        {/* Centro: Navegación principal centrada (sin usar .hidden por conflicto con el CSS del odontograma) */}
        <nav
          aria-label="Navegación principal"
          className="landing-header-desktop justify-self-center"
        >
          <ul className="flex items-center gap-7 xl:gap-10">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="relative text-sm font-medium whitespace-nowrap text-slate-700 transition-colors after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-0 after:rounded-full after:bg-[#1E3A5F] after:transition-all after:duration-300 hover:text-[#162C47] hover:after:w-full focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40 focus-visible:outline-none"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Derecha: Botones de acción en escritorio (>= 1024px) y menú hamburguesa en móvil */}
        <div className="flex shrink-0 items-center justify-self-end lg:justify-self-start lg:pl-2">
          <div className="landing-header-desktop shrink-0 items-center gap-2 xl:gap-2.5">
            <LandingButton
              to="/login"
              variant="outline"
              className="h-10 rounded-full border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 shadow-md shadow-slate-900/10 transition-all hover:border-[#1E3A5F]/40 hover:bg-slate-50 hover:text-[#162C47] hover:shadow-lg hover:shadow-slate-900/15 xl:px-4"
            >
              <LogIn className="size-4 text-[#1E3A5F]" aria-hidden="true" />
              Ingresar al sistema
            </LandingButton>
            <LandingButton
              href="#consulta"
              className="h-10 rounded-full bg-[#1E3A5F] px-4 text-sm font-semibold text-white shadow-md shadow-[#1E3A5F]/30 transition-all hover:bg-[#162C47] hover:shadow-lg hover:shadow-[#1E3A5F]/40 xl:px-5"
            >
              <CalendarCheck className="size-4" aria-hidden="true" />
              Solicitar turno
            </LandingButton>
          </div>

          {/* Botón hamburguesa solo visible en móvil / tablet (< lg) */}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            className="landing-shadow-soft flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 transition-colors hover:border-[#1E3A5F]/30 hover:text-[#1E3A5F] focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40 focus-visible:outline-none lg:hidden"
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Menú desplegable móvil */}
      {open ? (
        <div
          id="menu-movil"
          className="landing-shadow-card border-t border-slate-200 bg-white px-6 pt-4 pb-6 lg:hidden"
        >
          <nav aria-label="Navegación móvil">
            <ul className="flex flex-col">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-2xl px-3 py-3 text-base font-medium text-slate-900 transition-colors hover:bg-slate-50"
                  >
                    {link.label}
                    <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-200 pt-5">
            <LandingButton
              to="/login"
              variant="outline"
              onClick={() => setOpen(false)}
              className="h-12 w-full rounded-full border-slate-200 bg-white text-sm font-medium text-slate-900 hover:bg-slate-50"
            >
              <LogIn className="size-4 text-[#1E3A5F]" aria-hidden="true" />
              Ingresar al sistema
            </LandingButton>
            <LandingButton
              href="#consulta"
              onClick={() => setOpen(false)}
              className="h-12 w-full rounded-full text-sm font-semibold"
            >
              <CalendarCheck className="size-4" aria-hidden="true" />
              Solicitar turno
            </LandingButton>
          </div>
        </div>
      ) : null}
    </header>
  )
}