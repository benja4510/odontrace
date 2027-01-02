// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect, useMemo, useState } from 'react' // Hooks para carga paralela y métricas memorizadas
import { Link, useNavigate } from 'react-router-dom' // Navegación interna hacia Turnos, Facturación e Historia Clínica
import {
  ArrowRight, // Flecha discreta para enlaces a otros módulos
  ArrowUpRight, // Flecha para abrir el legajo desde un pedido pendiente
  CalendarCheck2, // Ícono del acceso rápido a Turnos
  CalendarClock, // Ícono de la tarjeta Turnos de hoy
  Clock, // Ícono de la tarjeta Por cobrar
  CreditCard, // Ícono de la sección Ingresos por método
  Receipt, // Ícono de acceso rápido y movimientos de caja
  RefreshCw, // Ícono del botón Actualizar
  ScanLine, // Ícono de pedidos radiológicos pendientes
  Users, // Ícono de la tarjeta Pacientes activos
  Wallet, // Ícono de la tarjeta Ingresos del mes
} from 'lucide-react'
import { supabase } from '../../supabaseClient' // Cliente de Supabase conectado al proyecto
import { useSede } from '../../context/SedeContext' // Contexto global con la sede activa del header
import { usePedidosRadiologicosPendientes } from '../../utils/usePedidosRadiologicosPendientes' // Hook de pedidos pendientes por sede
import ErrorAlert from '../../components/catalogos/ErrorAlert' // Banner accesible para mostrar errores amigables
import { formatARS, formatSupabaseError } from '../../components/catalogos/utils' // Helpers de moneda ARS y errores

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const METODOS_RESUMEN = [
  { value: 'efectivo', label: 'Efectivo', barClass: 'bg-[#1B3A5C] dark:bg-sky-500' },
  { value: 'transferencia', label: 'Transferencia', barClass: 'bg-slate-600 dark:bg-slate-400' },
  { value: 'debito', label: 'Débito', barClass: 'bg-indigo-600 dark:bg-indigo-400' },
  { value: 'credito', label: 'Crédito', barClass: 'bg-violet-600 dark:bg-violet-400' },
  { value: 'obra_social', label: 'Obra Social', barClass: 'bg-amber-600 dark:bg-amber-400' },
] // Orden, etiquetas y color de barra por método de pago (valores en minúsculas)

const METODO_LABELS = Object.fromEntries(METODOS_RESUMEN.map((item) => [item.value, item.label])) // Diccionario de etiquetas legibles

const ESTADO_PAGO_META = {
  pagado: {
    label: 'Pagado',
    className:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  },
  pendiente: {
    label: 'Pendiente',
    className:
      'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  },
  anulado: {
    label: 'Anulado',
    className:
      'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30',
  },
} // Etiqueta y estilo de badge para cada estado de pago en minúsculas

const ESTADO_TURNO_CLASS = {
  pendiente:
    'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  confirmado:
    'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  'en sala':
    'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
  atendido:
    'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  cancelado:
    'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30',
} // Estilo de badge por estado de turno normalizado

// Capitaliza la primera letra de una etiqueta de estado (ej.: "confirmado" -> "Confirmado").
function formatEstadoLabel(value, fallback = 'Sin estado') {
  const clean = String(value || '').trim()
  if (!clean) return fallback
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

// Normaliza texto simple para comparar nombres de sede y estados sin distinguir mayúsculas.
function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
}

// Normaliza un método de pago (minúsculas, sin tildes y espacios a guion bajo).
function normalizeMetodo(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
}

// Traduce la clave del tipo de estudio radiológico a una etiqueta legible.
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

// Obtiene fecha actual, etiqueta es-AR y límites locales del día y del mes.
function buildTodayMeta() {
  const now = new Date()
  const rawLabel = now.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1)

  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  return {
    label,
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate(),
    startOfDayISO: startOfDay.toISOString(),
    endOfDayISO: endOfDay.toISOString(),
  }
}

// Extrae año y mes de un valor fecha_pago (date o timestamptz) sin desfase horario.
function getYearMonth(value) {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month] = value.split('-').map(Number)
    return { year, month: month - 1 }
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null
  return { year: parsed.getFullYear(), month: parsed.getMonth() }
}

// Formatea fecha_pago en DD/MM/YYYY evitando saltos de zona horaria para tipo date.
function formatFechaPago(value) {
  if (!value) return '—'
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-')
    return `${day}/${month}/${year}`
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// Formatea la hora local de un turno (HH:mm).
function formatHoraTurno(isoString) {
  if (!isoString) return '—'
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
}

// Devuelve el nombre completo de una persona relacionada (paciente u odontólogo).
function formatFullName(person, fallback = 'Sin asignar') {
  if (!person) return fallback
  const nombre = `${person.apellido || ''}${person.apellido && person.nombre ? ', ' : ''}${person.nombre || ''}`.trim()
  return nombre || fallback
}

// Pantalla ejecutiva de inicio del panel Odontrace filtrada por la sede activa.
export default function DashboardPage() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const navigate = useNavigate()
  const { sede } = useSede() // Nombre de la sede activa seleccionada en el header
  const {
    pedidos: pedidosPendientes,
    count: pendientesCount,
    refrescar: refrescarPedidos,
  } = usePedidosRadiologicosPendientes(sede)

  const [todayMeta] = useState(() => buildTodayMeta()) // Fecha y límites temporales del día actual
  const [sucursales, setSucursales] = useState([]) // Lista de sucursales para mapear sede -> sucursal_id
  const [turnosHoy, setTurnosHoy] = useState([]) // Turnos agendados para el día de hoy
  const [pagos, setPagos] = useState([]) // Movimientos de caja para KPIs, barras y últimos 5 pagos
  const [pacientesCount, setPacientesCount] = useState(0) // Total de pacientes registrados
  const [loading, setLoading] = useState(true) // Controla el skeleton de carga inicial y recarga
  const [error, setError] = useState('') // Mensaje amigable en español si falla alguna consulta
  const [reloadTick, setReloadTick] = useState(0) // Contador para volver a consultar datos bajo demanda

  // Carga en paralelo sucursales, turnos de hoy, pacientes (conteo) y pagos.
  useEffect(() => {
    let active = true

    // Ejecuta las consultas necesarias contra Supabase y consolida cualquier error amigable.
    async function loadDashboard() {
      setLoading(true)
      setError('')

      const [sucursalesRes, turnosRes, pacientesRes, pagosRes] = await Promise.all([
        supabase.from('sucursales').select('id, nombre, activa').order('nombre', { ascending: true }),
        supabase
          .from('turnos')
          .select(
            'id, sucursal_id, fecha_hora, estado, pacientes(id, nombre, apellido), odontologos(id, nombre, apellido), tratamientos(nombre)',
          )
          .gte('fecha_hora', todayMeta.startOfDayISO)
          .lte('fecha_hora', todayMeta.endOfDayISO)
          .order('fecha_hora', { ascending: true }),
        supabase.from('pacientes').select('id', { count: 'exact', head: true }),
        supabase
          .from('pagos')
          .select(
            'id, sucursal_id, monto, metodo_pago, estado, fecha_pago, pacientes(id, nombre, apellido)',
          )
          .order('fecha_pago', { ascending: false })
          .order('id', { ascending: false }),
      ])

      if (!active) return

      const firstError =
        sucursalesRes.error || turnosRes.error || pacientesRes.error || pagosRes.error
      if (firstError) {
        setError(formatSupabaseError(firstError))
      }

      if (!sucursalesRes.error) setSucursales(sucursalesRes.data || [])
      if (!turnosRes.error) setTurnosHoy(turnosRes.data || [])
      if (!pacientesRes.error) setPacientesCount(pacientesRes.count ?? 0)
      if (!pagosRes.error) setPagos(pagosRes.data || [])

      setLoading(false)
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [reloadTick, todayMeta.startOfDayISO, todayMeta.endOfDayISO])

  // Encuentra el registro de sucursal correspondiente a la sede activa del contexto.
  const sucursalActiva = useMemo(() => {
    const sedeNorm = normalizeText(sede)
    if (!sedeNorm || sucursales.length === 0) return null

    const exacta = sucursales.find((item) => normalizeText(item.nombre) === sedeNorm)
    if (exacta) return exacta

    return (
      sucursales.find((item) => {
        const nombreNorm = normalizeText(item.nombre)
        return nombreNorm.includes(sedeNorm) || sedeNorm.includes(nombreNorm)
      }) || null
    )
  }, [sucursales, sede])

  // Filtra los turnos de hoy según la sede activa.
  const turnosHoySede = useMemo(() => {
    if (!sucursalActiva) return turnosHoy
    return turnosHoy.filter((item) => Number(item.sucursal_id) === Number(sucursalActiva.id))
  }, [turnosHoy, sucursalActiva])

  // Filtra los pagos según la sede activa.
  const pagosSede = useMemo(() => {
    if (!sucursalActiva) return pagos
    return pagos.filter((item) => Number(item.sucursal_id) === Number(sucursalActiva.id))
  }, [pagos, sucursalActiva])

  // Calcula KPIs y desglose por método de pago del mes actual en cliente.
  const metricas = useMemo(() => {
    let pendientesHoy = 0
    let confirmadosHoy = 0

    for (const turno of turnosHoySede) {
      const estado = normalizeText(turno.estado)
      if (estado === 'pendiente') pendientesHoy += 1
      else if (estado === 'confirmado') confirmadosHoy += 1
    }

    let ingresosMes = 0
    let porCobrar = 0
    const porMetodo = Object.fromEntries(METODOS_RESUMEN.map((item) => [item.value, 0]))

    for (const pago of pagosSede) {
      const monto = Number(pago.monto) || 0
      const estado = normalizeText(pago.estado)

      if (estado === 'pendiente') {
        porCobrar += monto
      } else if (estado === 'pagado') {
        const ym = getYearMonth(pago.fecha_pago)
        const esMesActual =
          ym && ym.year === todayMeta.year && ym.month === todayMeta.month

        if (esMesActual) {
          ingresosMes += monto
          const metodoKey = normalizeMetodo(pago.metodo_pago)
          if (metodoKey in porMetodo) {
            porMetodo[metodoKey] += monto
          }
        }
      }
    }

    const barrasMetodo = METODOS_RESUMEN.map((item) => {
      const total = porMetodo[item.value] || 0
      const porcentaje = ingresosMes > 0 ? Math.round((total / ingresosMes) * 100) : 0
      return { ...item, total, porcentaje }
    })

    return {
      totalTurnosHoy: turnosHoySede.length,
      pendientesHoy,
      confirmadosHoy,
      ingresosMes,
      porCobrar,
      barrasMetodo,
    }
  }, [turnosHoySede, pagosSede, todayMeta.year, todayMeta.month])

  const ultimosPagos = useMemo(() => pagosSede.slice(0, 5), [pagosSede]) // Últimos 5 movimientos de caja de la sede
  const proximosTurnos = useMemo(() => turnosHoySede.slice(0, 6), [turnosHoySede]) // Vista compacta de la agenda del día

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Vuelve a consultar los datos del dashboard al presionar Actualizar.
  function handleRefresh() {
    setReloadTick((prev) => prev + 1)
    refrescarPedidos()
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-6">
      {/* Encabezado limpio con sede activa, fecha en español y accesos rápidos */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Panel de Control
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-200">{sede}</span>
            <span className="mx-2 text-slate-300 dark:text-slate-600">•</span>
            <span>{todayMeta.label}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            title="Actualizar datos del panel"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
          <Link
            to="/panel/turnos"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-[#1E3A5F]/40 hover:text-[#1E3A5F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:text-sky-300"
          >
            <CalendarCheck2 className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
            <span>Turnos</span>
          </Link>
          <Link
            to="/panel/facturacion"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-3.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47]"
          >
            <Receipt className="h-4 w-4" />
            <span>Facturación</span>
          </Link>
        </div>
      </div>

      {/* Alerta amigable si alguna consulta a Supabase falla */}
      {error && <ErrorAlert message={error} onClose={() => setError('')} />}

      {/* 4 tarjetas KPI principales */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: Turnos de hoy */}
        <div className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-[#1E3A5F]/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-400/40">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Turnos de hoy
              </p>
              {loading ? (
                <div className="mt-2.5 h-8 w-16 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
              ) : (
                <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {metricas.totalTurnosHoy}
                </p>
              )}
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-[#1E3A5F] dark:bg-[#1E3A5F]/35 dark:text-sky-300">
              <CalendarClock className="h-5 w-5" />
            </span>
          </div>
          {loading ? (
            <div className="mt-3 h-4 w-36 animate-pulse rounded bg-slate-100 dark:bg-slate-800/80" />
          ) : (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {metricas.pendientesHoy} pendiente{metricas.pendientesHoy === 1 ? '' : 's'}
              {' · '}
              {metricas.confirmadosHoy} confirmado{metricas.confirmadosHoy === 1 ? '' : 's'}
            </p>
          )}
        </div>

        {/* KPI 2: Pacientes registrados */}
        <div className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Pacientes registrados
              </p>
              {loading ? (
                <div className="mt-2.5 h-8 w-16 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
              ) : (
                <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {pacientesCount}
                </p>
              )}
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Users className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Total registrado en la clínica
          </p>
        </div>

        {/* KPI 3: Ingresos del mes */}
        <div className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-[#1E3A5F]/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-400/40">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Ingresos del mes
              </p>
              {loading ? (
                <div className="mt-2.5 h-8 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
              ) : (
                <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {formatARS(metricas.ingresosMes)}
                </p>
              )}
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Wallet className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Pagos acreditados en {sede}
          </p>
        </div>

        {/* KPI 4: Por cobrar */}
        <div className="group rounded-xl border border-amber-200/80 bg-white p-5 shadow-sm transition-colors hover:border-amber-300 dark:border-amber-900/50 dark:bg-slate-900 dark:hover:border-amber-800">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Por cobrar
              </p>
              {loading ? (
                <div className="mt-2.5 h-8 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
              ) : (
                <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-amber-700 dark:text-amber-400">
                  {formatARS(metricas.porCobrar)}
                </p>
              )}
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <Clock className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Movimientos pendientes de pago
          </p>
        </div>
      </div>

      {/* Bloque principal en 2 columnas: Agenda de hoy (2/3) + Ingresos por método (1/3) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Izquierda: Agenda de hoy */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Agenda de hoy
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Próximos turnos programados en {sede}
              </p>
            </div>
            <Link
              to="/panel/turnos"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#1E3A5F] transition-colors hover:text-[#162C47] dark:text-sky-400 dark:hover:text-sky-300"
            >
              <span>Ver agenda completa</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 p-5">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((row) => (
                  <div
                    key={row}
                    className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
                  />
                ))}
              </div>
            ) : proximosTurnos.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-6 py-12 text-center dark:border-slate-700">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                  <CalendarClock className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                  No hay turnos agendados para hoy
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Podés programar un turno desde la agenda cuando lo necesites.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {proximosTurnos.map((turno) => {
                  const estadoKey = normalizeText(turno.estado)
                  const badgeClass =
                    ESTADO_TURNO_CLASS[estadoKey] ||
                    'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300'

                  return (
                    <li
                      key={turno.id}
                      className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-xs font-semibold tabular-nums text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                          {formatHoraTurno(turno.fecha_hora)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {formatFullName(turno.pacientes, 'Paciente sin identificar')}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            Dr/a. {formatFullName(turno.odontologos)}
                            {turno.tratamientos?.nombre ? ` · ${turno.tratamientos.nombre}` : ''}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
                      >
                        {formatEstadoLabel(turno.estado)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Derecha: Resumen de ingresos por método con barras CSS puras */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-1">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Ingresos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pagos cobrados en el mes actual
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <CreditCard className="h-4 w-4" />
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-5 p-5">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="space-y-1.5">
                    <div className="h-3.5 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                    <div className="h-2.5 w-full animate-pulse rounded-full bg-slate-100 dark:bg-slate-800/80" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {metricas.barrasMetodo.map((item) => (
                  <div key={item.value} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {item.label}
                      </span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {formatARS(item.total)} · {item.porcentaje}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${item.barClass}`}
                        style={{ width: `${item.porcentaje}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Total mensual cobrado</span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {loading ? '—' : formatARS(metricas.ingresosMes)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Bloque inferior: Últimos 5 movimientos de caja de la sede */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Últimos movimientos de caja
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Movimientos recientes de caja en {sede}
            </p>
          </div>
          <Link
            to="/panel/facturacion"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#1E3A5F] transition-colors hover:text-[#162C47] dark:text-sky-400 dark:hover:text-sky-300"
          >
            <span>Ir a Facturación</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
              />
            ))}
          </div>
        ) : ultimosPagos.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Sin movimientos de caja registrados en esta sede
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Los pagos que cargues en Facturación aparecerán aquí automáticamente.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Paciente</th>
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-5 py-3">Método</th>
                  <th className="px-5 py-3">Monto</th>
                  <th className="px-5 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {ultimosPagos.map((pago) => {
                  const estadoKey = normalizeText(pago.estado)
                  const estadoMeta = ESTADO_PAGO_META[estadoKey] || {
                    label: pago.estado || 'Sin estado',
                    className:
                      'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300',
                  }
                  const metodoLabel =
                    METODO_LABELS[normalizeMetodo(pago.metodo_pago)] || pago.metodo_pago || '—'

                  return (
                    <tr
                      key={pago.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {formatFullName(pago.pacientes, 'Paciente sin identificar')}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600 dark:text-slate-300">
                        {formatFechaPago(pago.fecha_pago)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600 dark:text-slate-300">
                        {metodoLabel}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatARS(pago.monto)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${estadoMeta.className}`}
                        >
                          {estadoMeta.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Interoperabilidad: Pedidos radiológicos pendientes para la sede activa */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eef3f8] text-[#1E3A5F] dark:bg-[#1E3A5F]/35 dark:text-sky-300">
              <ScanLine className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Pedidos radiológicos pendientes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Solicitudes recibidas en {sede} desde otras sedes
              </p>
            </div>
          </div>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300">
            {pendientesCount}
          </span>
        </div>

        <div className="p-5">
          {pedidosPendientes.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No hay pedidos radiológicos pendientes para esta sede.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {pedidosPendientes.slice(0, 6).map((pedido) => (
                <button
                  key={pedido.id}
                  type="button"
                  onClick={() =>
                    navigate('/panel/historia-clinica', {
                      state: { pacienteId: pedido.paciente_id, tab: 'estudios' },
                    })
                  }
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {formatFullName(pedido.pacientes, 'Paciente sin identificar')}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {formatTipoEstudio(pedido.tipo_estudio)} · Origen: {pedido.sede_origen}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}