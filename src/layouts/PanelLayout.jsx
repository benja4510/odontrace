// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect, useRef, useState } from 'react' // Hooks para estado, referencia de arrastre y efectos
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom' // Utilidades de navegación y rutas anidadas
import logoGDA from '../assets/logoGDA.jpg' // Logo de Grupo Dental Alba
import {
  ArrowUpRight, // Flecha para abrir el legajo desde notificaciones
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
  PanelLeftClose, // Ícono para compactar sidebar
  PanelLeftOpen, // Ícono para expandir sidebar
  Receipt, // Ícono de Facturación
  ScanLine, // Ícono de pedidos radiológicos
  Sun, // Ícono para activar modo claro
  Users, // Ícono de Pacientes
  X, // Ícono para cerrar el menú "Más"
} from 'lucide-react'
import { useSede } from '../context/SedeContext' // Contexto global de sede activa
import { useTheme } from '../context/ThemeContext' // Contexto global de modo claro/oscuro
import { usePedidosRadiologicosPendientes } from '../utils/usePedidosRadiologicosPendientes' // Hook de pedidos pendientes por sede

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const SIDEBAR_STORAGE_KEY = 'odontrace-sidebar-width'
const SIDEBAR_MIN_COMPACT = 72 // Ancho en modo compacto (solo íconos)
const SIDEBAR_SNAP_THRESHOLD = 140 // Si arrastrás por debajo, colapsa a compacto
const SIDEBAR_DEFAULT_WIDTH = 256 // Ancho estándar (equivalente a w-64)
const SIDEBAR_MAX_WIDTH = 320 // Ancho máximo arrastrable

const NAV_ITEMS = [
  { to: '/panel', label: 'Inicio', icon: LayoutDashboard, end: true },
  { to: '/panel/pacientes', label: 'Pacientes', icon: Users },
  { to: '/panel/turnos', label: 'Turnos', icon: CalendarDays },
  { to: '/panel/historia-clinica', label: 'Historia Clínica', icon: FileText },
  { to: '/panel/facturacion', label: 'Facturación', icon: Receipt },
  { to: '/panel/catalogos', label: 'Catálogos', icon: FolderCog },
]

const MOBILE_PRIMARY_ITEMS = [
  { to: '/panel', label: 'Inicio', icon: LayoutDashboard, end: true },
  { to: '/panel/pacientes', label: 'Pacientes', icon: Users },
  { to: '/panel/turnos', label: 'Turnos', icon: CalendarDays },
  { to: '/panel/historia-clinica', label: 'Historia', icon: FileText },
]

const MOBILE_MORE_ROUTES = ['/panel/facturacion', '/panel/catalogos']

const ROLE_LABELS = {
  admin: 'Administrador',
  odontologo: 'Odontología',
  recepcion: 'Recepción',
}

function formatTipoEstudio(tipo) {
  switch (tipo) {
    case 'panoramica':
      return 'Panorámica'
    case 'periapical_rvg':
      return 'Periapical RVG'
    case 'cbct':
      return 'CBCT / Tomografía'
    default:
      return 'Otro adjunto'
  }
}

function getInitialSidebarWidth() {
  try {
    const saved = Number(localStorage.getItem(SIDEBAR_STORAGE_KEY))
    if (Number.isFinite(saved) && saved >= SIDEBAR_MIN_COMPACT && saved <= SIDEBAR_MAX_WIDTH) {
      return saved
    }
  } catch {
    // Si localStorage no está disponible, usa el ancho por defecto
  }
  return SIDEBAR_DEFAULT_WIDTH
}

// Layout principal del panel con sidebar arrastrable/compacto en escritorio y barra inferior en móvil.
export default function PanelLayout({ rol = 'admin', onLogout }) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const [moreOpen, setMoreOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState(getInitialSidebarWidth)
  const [isResizing, setIsResizing] = useState(false)
  const lastExpandedWidthRef = useRef(
    sidebarWidth > SIDEBAR_SNAP_THRESHOLD ? sidebarWidth : SIDEBAR_DEFAULT_WIDTH,
  )
  const notifRef = useRef(null)

  const { sede, setSede, sedes } = useSede()
  const { isDark, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  const {
    pedidos: pedidosPendientes,
    count: pendientesCount,
    loading: loadingPedidos,
  } = usePedidosRadiologicosPendientes(sede)

  const isCompact = sidebarWidth <= SIDEBAR_MIN_COMPACT + 8

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/'
  const currentItem =
    NAV_ITEMS.find((item) =>
      item.end ? normalizedPath === item.to : normalizedPath.startsWith(item.to),
    ) ?? NAV_ITEMS[0]

  const canFacturacion = rol === 'admin' || rol === 'recepcion'
  const canCatalogos = rol === 'admin'
  const isMoreActive = MOBILE_MORE_ROUTES.some((route) =>
    normalizedPath.startsWith(route),
  )

  // Persiste el ancho del sidebar en localStorage.
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(Math.round(sidebarWidth)))
    } catch {
      // Sin persistencia si el navegador la bloquea
    }
    if (sidebarWidth > SIDEBAR_SNAP_THRESHOLD) {
      lastExpandedWidthRef.current = sidebarWidth
    }
  }, [sidebarWidth])

  // Maneja el arrastre del borde derecho del sidebar.
  useEffect(() => {
    if (!isResizing) return

    function handleMouseMove(event) {
      const x = event.clientX
      if (x < SIDEBAR_SNAP_THRESHOLD) {
        setSidebarWidth(SIDEBAR_MIN_COMPACT)
      } else {
        setSidebarWidth(Math.min(Math.max(x, SIDEBAR_SNAP_THRESHOLD + 24), SIDEBAR_MAX_WIDTH))
      }
    }

    function handleMouseUp() {
      setIsResizing(false)
    }

    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing])

  // Cierra el menú "Más" y el popover de notificaciones al cambiar de ruta.
  useEffect(() => {
    setMoreOpen(false)
    setNotifOpen(false)
  }, [location.pathname])

  // Permite cerrar el menú "Más" y el popover de notificaciones con Escape o clic afuera.
  useEffect(() => {
    if (!moreOpen && !notifOpen) return

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMoreOpen(false)
        setNotifOpen(false)
      }
    }

    function handleClickOutside(event) {
      if (notifOpen && notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [moreOpen, notifOpen])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  function handleCloseMore() {
    setMoreOpen(false)
  }

  function handleExit() {
    setMoreOpen(false)
    if (onLogout) {
      onLogout()
    }
  }

  function handleToggleCompact() {
    if (isCompact) {
      setSidebarWidth(lastExpandedWidthRef.current || SIDEBAR_DEFAULT_WIDTH)
    } else {
      setSidebarWidth(SIDEBAR_MIN_COMPACT)
    }
  }

  function handleAbrirPedido(pedido) {
    setNotifOpen(false)
    navigate('/panel/historia-clinica', {
      state: {
        pacienteId: pedido.paciente_id,
        tab: 'estudios',
      },
    })
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Sidebar izquierdo en escritorio (>= 768 px): arrastrable y colapsable */}
      <aside
        style={{ width: `${sidebarWidth}px` }}
        className={`odontrace-sidebar relative shrink-0 flex-col bg-slate-900 text-white md:sticky md:top-0 md:h-screen dark:border-r dark:border-slate-800 ${
          isResizing ? '' : 'transition-[width] duration-200 ease-in-out'
        }`}
      >
        {/* Logo de Odontrace / Grupo Dental Alba */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-slate-800 ${
            isCompact ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link
            to="/panel"
            title={isCompact ? 'Odontrace — Grupo Dental Alba' : undefined}
            className={`flex min-w-0 items-center ${isCompact ? '' : 'gap-3'}`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-800">
              <img
                src={logoGDA}
                alt="Grupo Dental Alba"
                className="h-full w-full object-cover mix-blend-screen"
              />
            </span>

            {!isCompact && (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-base font-semibold tracking-tight text-white">
                  Odontrace
                </p>
                <p className="truncate text-xs text-slate-400">
                  Grupo Dental Alba
                </p>
              </div>
            )}
          </Link>

          {!isCompact && (
            <button
              type="button"
              onClick={handleToggleCompact}
              title="Compactar barra lateral"
              aria-label="Compactar barra lateral"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Botón de expandir cuando está en modo compacto */}
        {isCompact && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={handleToggleCompact}
              title="Expandir barra lateral"
              aria-label="Expandir barra lateral"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Enlaces de navegación lateral */}
        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          aria-label="Menú principal"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={isCompact ? label : undefined}
              aria-label={isCompact ? label : undefined}
              className={({ isActive }) =>
                `flex items-center rounded-lg text-sm font-medium transition-colors ${
                  isCompact ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#1E3A5F] text-white shadow-sm ring-1 ring-inset ring-sky-300/20'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!isCompact && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Pie del sidebar: usuario y botón salir */}
        <div className={`border-t border-slate-800 ${isCompact ? 'p-3' : 'p-4'}`}>
          <div
            className={`flex items-center ${isCompact ? 'justify-center' : 'gap-3 px-1'}`}
            title={isCompact ? `Dr. Benjamín (${ROLE_LABELS[rol] ?? 'Administrador'})` : undefined}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-sky-300">
              DB
            </div>
            {!isCompact && (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-medium text-white">
                  Dr. Benjamín
                </p>
                <p className="truncate text-xs text-slate-400">
                  {ROLE_LABELS[rol] ?? 'Administrador'}
                </p>
              </div>
            )}
          </div>

          <Link
            to="/"
            onClick={handleExit}
            title={isCompact ? 'Salir' : undefined}
            aria-label={isCompact ? 'Salir' : undefined}
            className={`mt-4 flex w-full items-center justify-center rounded-lg border border-slate-700 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white ${
              isCompact ? 'p-2' : 'gap-2 px-3 py-2'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Salir</span>}
          </Link>
        </div>

        {/* Control deslizante (handle) para arrastrar el ancho del sidebar */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar barra lateral"
          title="Arrastrá para ajustar el ancho (doble clic para compactar o expandir)"
          onMouseDown={() => setIsResizing(true)}
          onDoubleClick={handleToggleCompact}
          className={`absolute inset-y-0 right-0 z-10 w-2 cursor-col-resize transition-colors hover:bg-sky-400/50 ${
            isResizing ? 'bg-sky-400/80' : 'bg-transparent'
          }`}
        />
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

            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                aria-label="Pedidos radiológicos pendientes"
                aria-expanded={notifOpen}
                title="Pedidos radiológicos pendientes"
              >
                <Bell className="h-4 w-4" />
                {pendientesCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                    {pendientesCount > 9 ? '9+' : pendientesCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Pedidos radiológicos pendientes"
                  className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 px-2.5 py-2 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <ScanLine className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        Pedidos para {sede}
                      </span>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                      {pendientesCount}
                    </span>
                  </div>

                  {loadingPedidos ? (
                    <p className="px-2.5 py-4 text-xs text-slate-500 dark:text-slate-400">
                      Consultando pedidos...
                    </p>
                  ) : pedidosPendientes.length === 0 ? (
                    <p className="px-2.5 py-4 text-xs text-slate-500 dark:text-slate-400">
                      No hay pedidos pendientes para esta sede.
                    </p>
                  ) : (
                    <ul className="mt-1 max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {pedidosPendientes.map((pedido) => (
                        <li key={pedido.id}>
                          <button
                            type="button"
                            onClick={() => handleAbrirPedido(pedido)}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {pedido.pacientes?.apellido}, {pedido.pacientes?.nombre}
                              </p>
                              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {formatTipoEstudio(pedido.tipo_estudio)} · Desde {pedido.sede_origen}
                              </p>
                            </div>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Área principal donde se renderiza cada módulo */}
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