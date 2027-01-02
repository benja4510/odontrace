// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect, useState } from 'react' // Hooks para estado del menú "Más" y cierre por ruta/Escape
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom' // Utilidades de navegación y rutas anidadas
import logoGDA from '../assets/logoGDA.jpg' // Logo de Grupo Dental Alba
import {
  Bell, // Ícono de notificaciones
  CalendarDays, // Ícono de Turnos
  ChevronDown, // Flecha desplegable del selector de sedes
  FileText, // Ícono de Historia Clínica
  FolderCog, // Ícono de Catálogos
  LayoutDashboard, // Ícono de Inicio
  LayoutGrid, // Ícono de Más en la barra inferior móvil
  LogOut, // Ícono de Salir
  MapPin, // Ícono de sede en el selector superior
  Moon, // Ícono para activar modo oscuro
  Receipt, // Ícono de Facturación
  Sun, // Ícono para activar modo claro
  Users, // Ícono de Pacientes
  X, // Ícono para cerrar el menú "Más"
} from 'lucide-react'
import { useSede } from '../context/SedeContext' // Contexto global de sede activa
import { useTheme } from '../context/ThemeContext' // Contexto global de modo claro/oscuro

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const NAV_ITEMS = [
  { to: '/panel', label: 'Inicio', icon: LayoutDashboard, end: true },
  { to: '/panel/pacientes', label: 'Pacientes', icon: Users },
  { to: '/panel/turnos', label: 'Turnos', icon: CalendarDays },
  { to: '/panel/historia-clinica', label: 'Historia Clínica', icon: FileText },
  { to: '/panel/facturacion', label: 'Facturación', icon: Receipt },
  { to: '/panel/catalogos', label: 'Catálogos', icon: FolderCog },
] // Opciones del menú lateral y fuente del breadcrumb dinámico

const MOBILE_PRIMARY_ITEMS = [
  { to: '/panel', label: 'Inicio', icon: LayoutDashboard, end: true },
  { to: '/panel/pacientes', label: 'Pacientes', icon: Users },
  { to: '/panel/turnos', label: 'Turnos', icon: CalendarDays },
  { to: '/panel/historia-clinica', label: 'Historia', icon: FileText },
] // 4 accesos directos de la barra inferior móvil (< 768 px); el 5.º es "Más"

const MOBILE_MORE_ROUTES = ['/panel/facturacion', '/panel/catalogos'] // Rutas agrupadas dentro del menú "Más"

const ROLE_LABELS = {
  admin: 'Administrador',
  odontologo: 'Odontología',
  recepcion: 'Recepción',
} // Etiquetas legibles para el encabezado del menú "Más"

// Layout principal del panel con sidebar oscuro, header superior, barra inferior móvil y área de contenido.
export default function PanelLayout({ rol = 'admin', onLogout }) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const [moreOpen, setMoreOpen] = useState(false) // Controla si el menú "Más" está abierto en móvil
  const { sede, setSede, sedes } = useSede() // Sede activa seleccionada y lista de sedes
  const { isDark, toggleTheme } = useTheme() // Estado del tema global y función para alternarlo
  const location = useLocation() // Ruta actual para calcular el breadcrumb y el estado activo

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/' // Quita barras finales para comparar rutas
  const currentItem =
    NAV_ITEMS.find((item) =>
      item.end ? normalizedPath === item.to : normalizedPath.startsWith(item.to),
    ) ?? NAV_ITEMS[0] // Sección actual mostrada en el breadcrumb

  const canFacturacion = rol === 'admin' || rol === 'recepcion' // Permiso para ver Facturación en "Más"
  const canCatalogos = rol === 'admin' // Permiso para ver Catálogos en "Más"
  const isMoreActive = MOBILE_MORE_ROUTES.some((route) =>
    normalizedPath.startsWith(route),
  ) // Resalta "Más" si la ruta actual pertenece a Facturación o Catálogos

  // Cierra el menú "Más" automáticamente al cambiar de ruta.
  useEffect(() => {
    setMoreOpen(false)
  }, [location.pathname])

  // Permite cerrar el menú "Más" con la tecla Escape.
  useEffect(() => {
    if (!moreOpen) return

    function handleKeyDown(event) {
      if (event.key === 'Escape') setMoreOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [moreOpen])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Cierra el menú "Más" en móvil.
  function handleCloseMore() {
    setMoreOpen(false)
  }

  // Ejecuta el cierre de sesión si se pasó un handler o navega a "/" por defecto.
  function handleExit() {
    setMoreOpen(false)
    if (onLogout) {
      onLogout()
    }
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Sidebar izquierdo (solo escritorio >= 768 px; sin cambios respecto al original) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 shrink-0 flex-col bg-slate-900 text-white transition-transform duration-200 ease-in-out md:flex lg:static lg:translate-x-0 dark:border-r dark:border-slate-800">
        {/* Logo de Odontrace / Grupo Dental Alba */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link to="/panel" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-slate-800">
              <img
                src={logoGDA}
                alt="Grupo Dental Alba"
                className="h-full w-full object-cover mix-blend-screen"
              />
            </span>

            <div className="leading-tight">
              <p className="text-base font-semibold tracking-tight text-white">
                Odontrace
              </p>
              <p className="text-xs text-slate-400">Grupo Dental Alba</p>
            </div>
          </Link>
        </div>

        {/* Enlaces de navegación lateral */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menú principal">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#1E3A5F] text-white shadow-sm ring-1 ring-inset ring-sky-300/20'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Pie del sidebar: usuario y botón salir */}
        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-sky-300">
              DB
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium text-white">
                Dr. Benjamín
              </p>
              <p className="truncate text-xs text-slate-400">
                {ROLE_LABELS[rol] ?? 'Administrador'}
              </p>
            </div>
          </div>

          <Link
            to="/"
            onClick={handleExit}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Salir</span>
          </Link>
        </div>
      </aside>

      {/* Contenedor derecho con header y área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header superior */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 transition-colors sm:gap-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          {/* Izquierda: breadcrumb dinámico */}
          <div className="flex min-w-0 items-center gap-2">
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate text-slate-500 sm:inline dark:text-slate-400">
                Grupo Dental Alba
              </span>
              <span className="hidden text-slate-300 sm:inline dark:text-slate-600">/</span>
              <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                {currentItem.label}
              </span>
            </nav>
          </div>

          {/* Derecha: selector de sedes, botón de tema y campana */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {/* Selector de sedes: el select ocupa toda la cápsula para que cualquier clic (incluidos los íconos) lo despliegue */}
            <div className="relative h-9 rounded-full border border-slate-200 bg-white transition-colors hover:border-slate-300 focus-within:border-[#1E3A5F] focus-within:ring-2 focus-within:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600 dark:focus-within:border-sky-400 dark:focus-within:ring-sky-400/20">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E3A5F] dark:text-sky-400"
                aria-hidden="true"
              />
              <select
                value={sede}
                onChange={(e) => setSede(e.target.value)}
                aria-label="Seleccionar sede"
                className="odontrace-sede-select h-full w-full max-w-[230px] cursor-pointer appearance-none truncate pl-9 pr-8 text-sm font-medium text-slate-700 outline-none sm:max-w-none dark:text-slate-100"
              >
                {sedes.map((nombreSede) => (
                  <option
                    key={nombreSede}
                    value={nombreSede}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {nombreSede}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-400"
                aria-hidden="true"
              />
            </div>

            {/* Botón de cambio entre modo claro y modo oscuro */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
              aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Botón de notificaciones */}
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              aria-label="Notificaciones"
              title="Notificaciones"
            >
              <Bell className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Área principal donde se renderiza cada módulo (con espacio inferior en < 768 px para la barra fija) */}
        <main className="min-w-0 flex-1 overflow-x-hidden bg-slate-50 p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] transition-colors sm:p-6 md:pb-6 dark:bg-slate-950">
          <Outlet />
        </main>
      </div>

      {/* Menú desplegable "Más" en móvil (< 768 px) */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-slate-950/50 backdrop-blur-[1px] md:hidden"
          onClick={handleCloseMore}
          role="dialog"
          aria-modal="true"
          aria-label="Más opciones del panel"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-2xl border-t border-slate-200 bg-white px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />

            {/* Identidad Odontrace + logo Grupo Dental Alba + rol */}
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-900">
                  <img
                    src={logoGDA}
                    alt="Grupo Dental Alba"
                    className="h-full w-full object-cover mix-blend-screen"
                  />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Odontrace
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    Grupo Dental Alba · {ROLE_LABELS[rol] ?? 'Administrador'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseMore}
                aria-label="Cerrar menú Más"
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-1">
              {canFacturacion && (
                <NavLink
                  to="/panel/facturacion"
                  onClick={handleCloseMore}
                  className={({ isActive }) =>
                    `flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#1E3A5F] text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Receipt className="h-5 w-5 shrink-0" />
                  <span>Facturación</span>
                </NavLink>
              )}

              {canCatalogos && (
                <NavLink
                  to="/panel/catalogos"
                  onClick={handleCloseMore}
                  className={({ isActive }) =>
                    `flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#1E3A5F] text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <FolderCog className="h-5 w-5 shrink-0" />
                  <span>Catálogos</span>
                </NavLink>
              )}

              <Link
                to="/"
                onClick={handleExit}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
              >
                <LogOut className="h-5 w-5 shrink-0" />
                <span>Salir</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Barra de navegación fija inferior en móvil (< 768 px) */}
      <nav
        aria-label="Navegación principal móvil"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-1.5 pt-1 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-between gap-0.5">
          {MOBILE_PRIMARY_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors select-none ${
                  isActive
                    ? 'text-[#1E3A5F] dark:text-sky-300'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                      isActive
                        ? 'bg-[#1E3A5F] text-white dark:bg-sky-400/20 dark:text-sky-300'
                        : 'bg-transparent'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="leading-none">{label}</span>
                </>
              )}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            aria-expanded={moreOpen}
            aria-haspopup="dialog"
            className={`flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors select-none ${
              moreOpen || isMoreActive
                ? 'text-[#1E3A5F] dark:text-sky-300'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                moreOpen || isMoreActive
                  ? 'bg-[#1E3A5F] text-white dark:bg-sky-400/20 dark:text-sky-300'
                  : 'bg-transparent'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </span>
            <span className="leading-none">Más</span>
          </button>
        </div>
      </nav>
    </div>
  )
}