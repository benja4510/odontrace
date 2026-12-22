import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import logoGDA from '../assets/logoGDA.jpg'
import {
  Bell,
  CalendarDays,
  FileText,
  FolderCog,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Receipt,
  Users,
  X,
} from 'lucide-react'
import { useSede } from '../context/SedeContext'

const NAV_ITEMS = [
  { to: '/panel', label: 'Inicio', icon: LayoutDashboard, end: true },
  { to: '/panel/pacientes', label: 'Pacientes', icon: Users },
  { to: '/panel/turnos', label: 'Turnos', icon: CalendarDays },
  { to: '/panel/historia-clinica', label: 'Historia Clínica', icon: FileText },
  { to: '/panel/facturacion', label: 'Facturación', icon: Receipt },
  { to: '/panel/catalogos', label: 'Catálogos', icon: FolderCog },
]

export default function PanelLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { sede, setSede, sedes } = useSede()
  const location = useLocation()

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/'
  const currentItem =
    NAV_ITEMS.find((item) =>
      item.end ? normalizedPath === item.to : normalizedPath.startsWith(item.to),
    ) ?? NAV_ITEMS[0]

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Overlay móvil */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar izquierdo */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-slate-900 text-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link
            to="/panel"
            onClick={() => setSidebarOpen(false)}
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
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navegación */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menú principal">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Pie del sidebar: usuario y salir */}
        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-teal-400">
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

      {/* Contenedor derecho */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header superior */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate text-slate-500 sm:inline">
                Grupo Dental Alba
              </span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="truncate font-medium text-slate-900">
                {currentItem.label}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="relative flex items-center">
              <MapPin className="pointer-events-none absolute left-2.5 h-4 w-4 text-teal-600" />
              <select
                value={sede}
                onChange={(e) => setSede(e.target.value)}
                aria-label="Seleccionar sede"
                className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white pl-8 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              >
                {sedes.map((nombreSede) => (
                  <option key={nombreSede} value={nombreSede}>
                    {nombreSede}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              aria-label="Notificaciones"
            >
              <Bell className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Área principal */}
        <main className="flex-1 bg-slate-50 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
