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
        <div className="flex h-9 w-full items-center justify-between gap-4 px-5 text-xs lg:px-6 xl:px-10">
          {/* Izquierda: sedes */}
          <a
            href="#sucursales"
            className="flex min-w-0 items-center gap-1.5 truncate transition-colors hover:text-white"
          >
            <MapPin className="size-3.5 shrink-0 text-sky-300" aria-hidden="true" />
            <span className="hidden md:inline">
              2 sedes en La Rioja:{' '}
              <strong className="font-medium text-white">Bazán y Bustos 155</strong> ·{' '}
              <strong className="font-medium text-white">Av. Peñaloza 463</strong>
            </span>
            <span className="md:hidden">2 sedes en La Rioja</span>
          </a>

          {/* Derecha: horario + teléfono */}
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden items-center gap-1.5 text-white/80 lg:inline-flex">
              <Clock className="size-3.5 text-sky-300" aria-hidden="true" />
              Lun a Vie · Atención con turno
            </span>
            <a
              href="tel:+543804665350"
              className="inline-flex items-center gap-1.5 font-medium text-white transition-colors hover:text-sky-200"
            >
              <Phone className="size-3.5 text-sky-300" aria-hidden="true" />
              0380 466-5350
            </a>
          </div>
        </div>
      </div>

      {/* Barra principal de navegación */}
      <div className="flex h-20 w-full items-center justify-between gap-4 px-5 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-4 lg:px-6 xl:px-10">
        {/* Izquierda: Logo principal sin subtítulo */}
        <Logo tagline={false} className="shrink-0 justify-self-start" />

        {/* Centro: Navegación principal centrada (sin usar .hidden por conflicto con el CSS del odontograma) */}
        <nav
          aria-label="Navegación principal"
          className="landing-header-desktop justify-self-center"
        >
          <ul className="flex items-center gap-4 xl:gap-7">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="relative whitespace-nowrap text-sm font-medium text-slate-700 transition-colors after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-0 after:rounded-full after:bg-[#1E3A5F] after:transition-all after:duration-300 hover:text-[#162C47] hover:after:w-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Derecha: Botones de acción en escritorio (>= 1024px) y menú hamburguesa en móvil */}
        <div className="flex shrink-0 items-center justify-self-end">
          <div className="landing-header-desktop shrink-0 items-center gap-2 xl:gap-2.5">
            <LandingButton
              to="/login"
              variant="outline"
              className="landing-shadow-soft h-10 rounded-full border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 hover:border-[#1E3A5F]/40 hover:bg-slate-50 hover:text-[#162C47] xl:px-4"
            >
              <LogIn className="size-4 text-[#1E3A5F]" aria-hidden="true" />
              Ingresar al sistema
            </LandingButton>
            <LandingButton
              href="#consulta"
              className="landing-shadow-soft h-10 rounded-full bg-[#1E3A5F] px-4 text-sm font-semibold text-white hover:bg-[#162C47] xl:px-5"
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
            className="landing-shadow-soft flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 transition-colors hover:border-[#1E3A5F]/30 hover:text-[#1E3A5F] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40 lg:hidden"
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