// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useCallback, useEffect, useState } from 'react' // Hooks de React para consultas y estado
import { useNavigate, useOutletContext } from 'react-router-dom' // Navegación hacia el legajo y rol desde PanelLayout
import {
  ArrowUpRight,
  Calendar,
  FileText,
  Loader2,
  Receipt,
  RefreshCw,
  ScanLine,
  Users,
} from 'lucide-react' // Íconos del panel de Inicio
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import { useSede } from '../../context/SedeContext' // Contexto de sucursal activa
import { usePedidosRadiologicosPendientes } from '../../utils/usePedidosRadiologicosPendientes' // Hook de pedidos pendientes por sede
import ErrorAlert from '../../components/catalogos/ErrorAlert' // Banner de error reutilizado
import { formatSupabaseError } from '../../components/catalogos/utils' // Formateador de errores de Supabase

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES
// =========================================================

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

function formatMoneda(monto) {
  const valor = Number(monto) || 0
  return valor.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  })
}

// =========================================================
// BLOQUE 3: COMPONENTE PRINCIPAL
// =========================================================

export default function DashboardPage() {
  const { sede } = useSede() // Sede activa del contexto global
  const navigate = useNavigate() // Navegación hacia Historia Clínica o módulos
  const outletContext = useOutletContext() || {} // Contexto provisto por PanelLayout

  const userRole = outletContext.userRole || 'admin'

  const [metrics, setMetrics] = useState({
    pacientes: 0,
    turnosHoy: 0,
    historias: 0,
    ingresosMes: 0,
  }) // Indicadores resumidos del panel
  const [loadingMetrics, setLoadingMetrics] = useState(false) // Carga de métricas
  const [error, setError] = useState(null) // Error de consulta

  const {
    pedidos: pedidosPendientes,
    count: pendientesCount,
    loading: loadingPedidos,
    refrescar: refrescarPedidos,
  } = usePedidosRadiologicosPendientes(sede)

  const cargarMetricas = useCallback(async () => {
    setLoadingMetrics(true)
    setError(null)

    const ahora = new Date()
    const inicioDia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()).toISOString()
    const finDia = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate() + 1,
    ).toISOString()
    const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1).toISOString()

    const [pacientesRes, turnosRes, historiasRes, pagosRes] = await Promise.all([
      supabase.from('pacientes').select('id', { count: 'exact', head: true }),
      supabase
        .from('turnos')
        .select('id', { count: 'exact', head: true })
        .gte('fecha_hora', inicioDia)
        .lt('fecha_hora', finDia),
      supabase.from('historias_clinicas').select('id', { count: 'exact', head: true }),
      supabase.from('pagos').select('monto').gte('fecha_pago', inicioMes),
    ])

    const primerError =
      pacientesRes.error || turnosRes.error || historiasRes.error || pagosRes.error

    if (primerError) {
      setError(formatSupabaseError(primerError))
    } else {
      const sumaPagos = (pagosRes.data || []).reduce(
        (acc, fila) => acc + (Number(fila.monto) || 0),
        0,
      )
      setMetrics({
        pacientes: pacientesRes.count ?? 0,
        turnosHoy: turnosRes.count ?? 0,
        historias: historiasRes.count ?? 0,
        ingresosMes: sumaPagos,
      })
    }

    setLoadingMetrics(false)
  }, [])

  useEffect(() => {
    cargarMetricas()
  }, [cargarMetricas, sede])

  function handleAbrirLegajoEstudios(pedido) {
    navigate('/panel/historia-clinica', {
      state: {
        pacienteId: pedido.paciente_id,
        tab: 'estudios',
      },
    })
  }

  return (
    <div className="min-w-0 space-y-5">
      {/* Encabezado de Inicio */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Inicio · Grupo Dental Alba
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Sede activa: <strong className="font-semibold text-slate-700 dark:text-slate-200">{sede || 'Sin sede'}</strong> · Perfil: {userRole}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            cargarMetricas()
            refrescarPedidos()
          }}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingMetrics || loadingPedidos ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </section>

      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Indicadores principales */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Pacientes</span>
            <Users className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {loadingMetrics ? '—' : metrics.pacientes}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Turnos hoy</span>
            <Calendar className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {loadingMetrics ? '—' : metrics.turnosHoy}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Historias clínicas</span>
            <FileText className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {loadingMetrics ? '—' : metrics.historias}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Facturación del mes</span>
            <Receipt className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {loadingMetrics ? '—' : formatMoneda(metrics.ingresosMes)}
          </p>
        </article>
      </section>

      {/* Tarjeta de interoperabilidad: pedidos radiológicos pendientes para la sede activa */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1E3A5F]/10 text-[#1E3A5F] dark:bg-sky-500/15 dark:text-sky-400">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pedidos radiológicos pendientes ({sede || 'sede activa'})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tocá un pedido para abrir directo el legajo del paciente en la pestaña Estudios.
              </p>
            </div>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
            {pendientesCount} {pendientesCount === 1 ? 'pendiente' : 'pendientes'}
          </span>
        </div>

        {loadingPedidos ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Cargando pedidos radiológicos...</span>
          </div>
        ) : pedidosPendientes.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            No hay pedidos radiológicos pendientes enviados desde otras sedes.
          </div>
        ) : (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {pedidosPendientes.slice(0, 6).map((pedido) => {
              const apellido = pedido.pacientes?.apellido || 'Paciente'
              const nombre = pedido.pacientes?.nombre || ''

              return (
                <button
                  key={pedido.id}
                  type="button"
                  onClick={() => handleAbrirLegajoEstudios(pedido)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-left transition-colors hover:border-[#1E3A5F]/40 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-sky-500/40 dark:hover:bg-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {apellido}, {nombre}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {formatTipoEstudio(pedido.tipo_estudio)} · Origen: {pedido.sede_origen}
                    </p>
                    {pedido.notas && (
                      <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-300">
                        {pedido.notas}
                      </p>
                    )}
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}