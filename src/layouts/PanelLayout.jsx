// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useState } from 'react' // Hook para abrir y cerrar el menú lateral en móvil
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom' // Utilidades de navegación y rutas anidadas
import logoGDA from '../assets/logoGDA.jpg' // Logo de Grupo Dental Alba
import {
  Bell, // Ícono de notificaciones
  CalendarDays, // Ícono de Turnos
  ChevronDown, // Flecha desplegable del selector de sedes
  FileText, // Ícono de Historia Clínica
  FolderCog, // Ícono de Catálogos
  LayoutDashboard, // Ícono de Inicio
  LogOut, // Ícono de Salir
  MapPin, // Ícono de sede en el selector superior
  Menu, // Ícono hamburguesa para móvil
  Moon, // Ícono para activar modo oscuro
  Receipt, // Ícono de Facturación
  Sun, // Ícono para activar modo claro
  Users, // Ícono de Pacientes
  X, // Ícono para cerrar menú móvil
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

// Layout principal del panel con sidebar oscuro, header superior y área de contenido.
export default function PanelLayout() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const [sidebarOpen, setSidebarOpen] = useState(false) // Controla si el menú lateral móvil está desplegado
  const { sede, setSede, sedes } = useSede() // Sede activa seleccionada y lista de sedes
  const { isDark, toggleTheme } = useTheme() // Estado del tema global y función para alternarlo
  const location = useLocation() // Ruta actual para calcular el breadcrumb

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/' // Quita barras finales para comparar rutas
  const currentItem =
    NAV_ITEMS.find((item) =>
      item.end ? normalizedPath === item.to : normalizedPath.startsWith(item.to),
    ) ?? NAV_ITEMS[0] // Sección actual mostrada en el breadcrumb

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Cierra el cajón lateral en móvil cuando el usuario navega o toca fuera.
  function handleCloseSidebar() {
    setSidebarOpen(false)
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Overlay oscuro para cerrar el menú en móvil */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 lg:hidden"
          onClick={handleCloseSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar izquierdo */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-slate-900 text-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 dark:border-r dark:border-slate-800 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo de Odontrace / Grupo Dental Alba */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link
            to="/panel"
            onClick={handleCloseSidebar}
            className="flex items-center gap-3"
          >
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
          <button
            type="button"
            onClick={handleCloseSidebar}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Enlaces de navegación lateral */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menú principal">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={handleCloseSidebar}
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
              <p className="truncate text-xs text-slate-400">Administrador</p>
            </div>
          </div>

          <Link
            to="/"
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
          {/* Izquierda: botón menú móvil y breadcrumb dinámico */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>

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

        {/* Área principal donde se renderiza cada módulo */}
        <main className="min-w-0 flex-1 overflow-x-hidden bg-slate-50 p-4 transition-colors sm:p-6 dark:bg-slate-950">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
