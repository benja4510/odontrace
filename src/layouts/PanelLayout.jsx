// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useEffect, useRef, useState } from 'react' // Hooks de React para estado, refs y efectos
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom' // Navegación y salida de rutas del panel
import {
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  ClipboardList,
  FileText,
  Home,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  ScanLine,
  Sun,
  Users,
} from 'lucide-react' // Íconos de navegación, tema y notificaciones
import { supabase } from '../supabaseClient' // Cliente de Supabase Auth
import { useSede } from '../context/SedeContext' // Contexto de sucursal activa y lista de sedes
import { useTheme } from '../context/ThemeContext' // Contexto global de modo claro/oscuro
import { usePedidosRadiologicosPendientes } from '../utils/usePedidosRadiologicosPendientes' // Hook de pedidos pendientes por sede

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES
// =========================================================

const NAV_ITEMS = [
  { to: '/panel', label: 'Inicio', icon: Home, end: true },
  { to: '/panel/pacientes', label: 'Pacientes', icon: Users },
  { to: '/panel/turnos', label: 'Turnos', icon: Calendar },
  { to: '/panel/historia-clinica', label: 'Historia Clínica', icon: FileText },
  { to: '/panel/facturacion', label: 'Facturación', icon: Receipt },
  { to: '/panel/catalogos', label: 'Catálogos', icon: ClipboardList },
] // Navegación principal del panel administrativo/clínico

const SIDEBAR_WIDTH_KEY = 'odontrace_sidebar_width' // Clave para persistir ancho del sidebar en escritorio
const DEFAULT_SIDEBAR_WIDTH = 256 // Ancho inicial en px
const MIN_SIDEBAR_WIDTH = 210 // Ancho mínimo al redimensionar
const MAX_SIDEBAR_WIDTH = 360 // Ancho máximo al redimensionar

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
    const raw = window.localStorage.getItem(SIDEBAR_WIDTH_KEY)
    const parsed = Number(raw)
    if (Number.isFinite(parsed) && parsed >= MIN_SIDEBAR_WIDTH && parsed <= MAX_SIDEBAR_WIDTH) {
      return parsed
    }
  } catch {
    // Ignora restricciones de storage en modo privado
  }
  return DEFAULT_SIDEBAR_WIDTH
}

// =========================================================
// BLOQUE 3: COMPONENTE PRINCIPAL
// =========================================================

export default function PanelLayout() {
  const { sede, sedes, setSede } = useSede() // Sucursal activa del contexto global
  const { isDark, toggleTheme } = useTheme() // Modo claro/oscuro sincronizado con el panel
  const navigate = useNavigate() // Navegación programática hacia el legajo
  const location = useLocation() // Ruta actual para cerrar menús al cambiar de pantalla

  const [sidebarWidth, setSidebarWidth] = useState(getInitialSidebarWidth) // Ancho persistente del sidebar
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false) // Colapso opcional en escritorio
  const [notifOpen, setNotifOpen] = useState(false) // Estado del popover de la campanita
  const [userEmail, setUserEmail] = useState('') // Correo de la sesión activa
  const [userRole, setUserRole] = useState('recepcion') // Rol leído desde public.perfiles

  const resizingRef = useRef(false) // Marca si el usuario está arrastrando el borde del sidebar
  const notifContainerRef = useRef(null) // Referencia para detectar clics fuera de la campanita

  const {
    pedidos: pedidosPendientes,
    count: pendientesCount,
    loading: loadingPedidos,
  } = usePedidosRadiologicosPendientes(sede)

  // Carga sesión y rol del usuario actual para mostrar contexto en el layout.
  useEffect(() => {
    let active = true

    async function cargarSesion() {
      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user
      if (!active || !user) return

      setUserEmail(user.email || '')

      const { data: perfil } = await supabase
        .from('perfiles')
        .select('rol')
        .eq('id', user.id)
        .maybeSingle()

      if (active && perfil?.rol) {
        setUserRole(perfil.rol)
      }
    }

    cargarSesion()
    return () => {
      active = false
    }
  }, [])

  // Cierra el popover de notificaciones al cambiar de ruta o hacer clic afuera.
  useEffect(() => {
    setNotifOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!notifOpen) return

    function handleClickOutside(event) {
      if (notifContainerRef.current && !notifContainerRef.current.contains(event.target)) {
        setNotifOpen(false)
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setNotifOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [notifOpen])

  // Maneja el redimensionamiento horizontal del sidebar en escritorio.
  useEffect(() => {
    function handleMouseMove(event) {
      if (!resizingRef.current) return
      const nextWidth = Math.min(
        MAX_SIDEBAR_WIDTH,
        Math.max(MIN_SIDEBAR_WIDTH, event.clientX),
      )
      setSidebarWidth(nextWidth)
    }

    function handleMouseUp() {
      if (!resizingRef.current) return
      resizingRef.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      try {
        window.localStorage.setItem(SIDEBAR_WIDTH_KEY, String(sidebarWidth))
      } catch {
        // Ignora errores de persistencia
      }
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [sidebarWidth])

  function startResizeSidebar() {
    if (sidebarCollapsed) return
    resizingRef.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  function handleAbrirEstudioEnLegajo(pedido) {
    setNotifOpen(false)
    navigate('/panel/historia-clinica', {
      state: {
        pacienteId: pedido.paciente_id,
        tab: 'estudios',
      },
    })
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  const effectiveSidebarWidth = sidebarCollapsed ? 76 : sidebarWidth
  const listaSedes = Array.isArray(sedes) && sedes.length > 0 ? sedes : [sede].filter(Boolean)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Sidebar persistente en escritorio (oscuro en claro y oscuro para coherencia visual) */}
        <aside
          style={{ width: `${effectiveSidebarWidth}px` }}
          className="relative hidden shrink-0 flex-col border-r border-slate-800 bg-slate-900 text-slate-100 md:flex"
        >
          <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
            <div className="min-w-0">
              <p className="truncate font-serif text-base font-bold tracking-tight text-white">
                {sidebarCollapsed ? 'GDA' : 'Grupo Dental Alba'}
              </p>
              {!sidebarCollapsed && (
                <p className="truncate text-[11px] text-slate-400">
                  Odontrace · {userRole}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="flex-1 space-y-1 p-3" aria-label="Navegación principal">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#1E3A5F] text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-slate-800 p-3">
            {!sidebarCollapsed && userEmail && (
              <p className="mb-2 truncate px-2 text-[11px] text-slate-400">{userEmail}</p>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && <span>Cerrar sesión</span>}
            </button>
          </div>

          {/* Tirador para redimensionar el ancho del sidebar */}
          <div
            role="separator"
            aria-orientation="vertical"
            onMouseDown={startResizeSidebar}
            className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize bg-transparent transition-colors hover:bg-sky-500/50"
          />
        </aside>

        {/* Contenedor principal */}
        <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
          {/* Header superior */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
                <Building2 className="h-4 w-4 shrink-0 text-[#1E3A5F] dark:text-sky-400" />
                <div className="relative flex items-center">
                  <select
                    aria-label="Seleccionar sede activa"
                    value={sede || ''}
                    onChange={(event) => setSede(event.target.value)}
                    className="appearance-none bg-transparent pr-6 text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100"
                  >
                    {listaSedes.map((nombreSede) => (
                      <option
                        key={nombreSede}
                        value={nombreSede}
                        className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {nombreSede}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-slate-500" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Campanita de pedidos radiológicos pendientes para la sede activa */}
              <div ref={notifContainerRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Pedidos radiológicos pendientes"
                  title="Pedidos radiológicos pendientes"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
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
                    aria-label="Pedidos pendientes de otras sedes"
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-50 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 px-2.5 py-2 dark:border-slate-800">
                      <div className="flex items-center gap-1.5">
                        <ScanLine className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          Pedidos para {sede || 'sede'}
                        </p>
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
                        No hay estudios pendientes para esta sede.
                      </p>
                    ) : (
                      <ul className="mt-1 max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                        {pedidosPendientes.map((pedido) => {
                          const apellido = pedido.pacientes?.apellido || 'Paciente'
                          const nombre = pedido.pacientes?.nombre || ''
                          return (
                            <li key={pedido.id}>
                              <button
                                type="button"
                                onClick={() => handleAbrirEstudioEnLegajo(pedido)}
                                className="flex w-full flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                              >
                                <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                                  {apellido}, {nombre}
                                </span>
                                <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                  {formatTipoEstudio(pedido.tipo_estudio)} · Desde{' '}
                                  {pedido.sede_origen}
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Botón de alternancia claro/oscuro */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
                title={isDark ? 'Modo claro' : 'Modo oscuro'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {/* Contenido de cada ruta del panel */}
          <main className="min-w-0 flex-1 px-4 py-5 sm:px-6">
            <Outlet context={{ userRole, userEmail }} />
          </main>
        </div>
      </div>

      {/* Barra inferior fija en móvil */}
      <nav
        aria-label="Navegación móvil"
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-slate-800 bg-slate-900 px-1 py-1.5 text-slate-300 md:hidden"
      >
        {NAV_ITEMS.slice(0, 5).map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex min-w-0 flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium ${
                isActive ? 'bg-[#1E3A5F] text-white' : 'text-slate-300'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}