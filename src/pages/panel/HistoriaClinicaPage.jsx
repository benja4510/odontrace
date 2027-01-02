// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useCallback, useEffect, useMemo, useState } from 'react' // Hooks de React para estado, memos y efectos
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom' // Lectura de state desde campanita/Inicio y rol del layout
import {
  Activity,
  FileImage,
  Plus,
  Search,
  Sparkles,
  UserRound,
} from 'lucide-react' // Íconos de pestañas, paciente y acciones clínicas
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import { useSede } from '../../context/SedeContext' // Contexto de sucursal activa
import OdontogramaPanel from '../../components/historia/OdontogramaPanel' // Odontograma interactivo
import EvolucionFormModal from '../../components/historia/EvolucionFormModal' // Modal de nueva evolución clínica
import EstudiosClinicosTab from '../../components/historia/EstudiosClinicosTab' // Pestaña de radiografías y pedidos inter-sede
import ErrorAlert from '../../components/catalogos/ErrorAlert' // Banner de error reutilizado
import { formatSupabaseError } from '../../components/catalogos/utils' // Formatea errores de Supabase

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES
// =========================================================

const TABS = [
  { id: 'odontograma', label: 'Odontograma', icon: Sparkles },
  { id: 'evoluciones', label: 'Evoluciones clínicas', icon: Activity },
  { id: 'estudios', label: 'Estudios', icon: FileImage },
] // Pestañas del legajo clínico

function formatFechaHora(isoString) {
  if (!isoString) return 'Sin fecha'
  const fecha = new Date(isoString)
  if (Number.isNaN(fecha.getTime())) return isoString
  return fecha.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function normalizarIdPaciente(valor) {
  if (valor === undefined || valor === null || valor === '') return null
  const num = Number(valor)
  return Number.isNaN(num) ? valor : num
}

// =========================================================
// BLOQUE 3: COMPONENTE PRINCIPAL
// =========================================================

export default function HistoriaClinicaPage() {
  const location = useLocation() // Recibe { pacienteId, tab } al navegar desde la campanita o Inicio
  const navigate = useNavigate() // Permite limpiar location.state tras consumirlo
  const outletContext = useOutletContext() || {} // Contexto compartido por PanelLayout
  const { sede } = useSede() // Sucursal activa del panel

  const userRole = outletContext.userRole || 'admin'

  const [pacientes, setPacientes] = useState([]) // Lista de pacientes para el selector
  const [busqueda, setBusqueda] = useState('') // Filtro rápido por apellido, nombre o DNI
  const [pacienteId, setPacienteId] = useState(() =>
    normalizarIdPaciente(location.state?.pacienteId),
  ) // Paciente actualmente seleccionado en el legajo
  const [activeTab, setActiveTab] = useState(() => {
    const requestedTab = location.state?.tab
    return TABS.some((t) => t.id === requestedTab) ? requestedTab : 'odontograma'
  }) // Pestaña activa del legajo

  const [evoluciones, setEvoluciones] = useState([]) // Historial de evoluciones clínicas del paciente
  const [odontologos, setOdontologos] = useState([]) // Catálogo para mostrar nombre del profesional
  const [loadingPacientes, setLoadingPacientes] = useState(false) // Carga de pacientes
  const [loadingEvoluciones, setLoadingEvoluciones] = useState(false) // Carga de evoluciones
  const [modalEvolucionOpen, setModalEvolucionOpen] = useState(false) // Control del modal de evolución
  const [error, setError] = useState(null) // Error general de consulta o guardado

  // Consume location.state una sola vez al llegar desde notificaciones o tarjetas de Inicio.
  useEffect(() => {
    const state = location.state
    if (!state || (!state.pacienteId && !state.tab)) return

    if (state.pacienteId !== undefined && state.pacienteId !== null) {
      setPacienteId(normalizarIdPaciente(state.pacienteId))
    }

    if (state.tab && TABS.some((t) => t.id === state.tab)) {
      setActiveTab(state.tab)
    }

    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  // Carga pacientes y catálogo de odontólogos.
  useEffect(() => {
    let active = true

    async function cargarCatalogos() {
      setLoadingPacientes(true)
      setError(null)

      const [pacientesRes, odontologosRes] = await Promise.all([
        supabase
          .from('pacientes')
          .select('id, dni, nombre, apellido, telefono, alergias, odontograma, activo')
          .order('apellido', { ascending: true })
          .order('nombre', { ascending: true }),
        supabase
          .from('odontologos')
          .select('id, nombre, apellido, matricula')
          .order('apellido', { ascending: true }),
      ])

      if (!active) return

      if (pacientesRes.error) {
        setError(formatSupabaseError(pacientesRes.error))
      } else {
        const lista = pacientesRes.data || []
        setPacientes(lista)
        setPacienteId((prevId) => {
          if (prevId !== null && prevId !== undefined) return prevId
          return lista[0]?.id ?? null
        })
      }

      if (!odontologosRes.error) {
        setOdontologos(odontologosRes.data || [])
      }

      setLoadingPacientes(false)
    }

    cargarCatalogos()
    return () => {
      active = false
    }
  }, [])

  const cargarEvoluciones = useCallback(async (idPaciente) => {
    const normalized = normalizarIdPaciente(idPaciente)
    if (!normalized) {
      setEvoluciones([])
      return
    }

    setLoadingEvoluciones(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('historias_clinicas')
      .select('id, paciente_id, odontologo_id, turno_id, fecha, motivo_consulta, diagnostico, evolucion, indicaciones')
      .eq('paciente_id', normalized)
      .order('fecha', { ascending: false })

    if (fetchError) {
      setError(formatSupabaseError(fetchError))
      setEvoluciones([])
    } else {
      setEvoluciones(data || [])
    }

    setLoadingEvoluciones(false)
  }, [])

  useEffect(() => {
    cargarEvoluciones(pacienteId)
  }, [pacienteId, cargarEvoluciones])

  const pacienteSeleccionado = useMemo(
    () => pacientes.find((p) => String(p.id) === String(pacienteId)) || null,
    [pacientes, pacienteId],
  )

  const pacientesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return pacientes
    return pacientes.filter((p) => {
      const texto = `${p.apellido || ''} ${p.nombre || ''} ${p.dni || ''}`.toLowerCase()
      return texto.includes(q)
    })
  }, [pacientes, busqueda])

  const mapaOdontologos = useMemo(() => {
    const map = new Map()
    for (const od of odontologos) {
      map.set(String(od.id), `${od.apellido}, ${od.nombre}`)
    }
    return map
  }, [odontologos])

  function handleOdontogramaSaved(savedPatientId, nuevoOdontograma) {
    setPacientes((prev) =>
      prev.map((p) =>
        String(p.id) === String(savedPatientId) ? { ...p, odontograma: nuevoOdontograma } : p,
      ),
    )
  }

  return (
    <div className="min-w-0 space-y-5">
      {/* Encabezado y selector de paciente */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              Historia Clínica
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Legajo integral en {sede || 'la sede activa'} · Odontograma, evoluciones y estudios radiológicos.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:w-[540px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por apellido, nombre o DNI..."
                aria-label="Buscar paciente"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 focus:border-[#1E3A5F] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                aria-label="Seleccionar paciente"
                disabled={loadingPacientes || pacientesFiltrados.length === 0}
                value={pacienteId ?? ''}
                onChange={(e) => setPacienteId(normalizarIdPaciente(e.target.value))}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm font-medium text-slate-900 focus:border-[#1E3A5F] focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {pacientesFiltrados.length === 0 ? (
                  <option value="">Sin pacientes disponibles</option>
                ) : (
                  pacientesFiltrados.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.apellido}, {p.nombre} {p.dni ? `· DNI ${p.dni}` : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        </div>

        {pacienteSeleccionado && (
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <span>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Paciente:
              </strong>{' '}
              {pacienteSeleccionado.apellido}, {pacienteSeleccionado.nombre}
            </span>
            {pacienteSeleccionado.dni && (
              <span>
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  DNI:
                </strong>{' '}
                {pacienteSeleccionado.dni}
              </span>
            )}
            <span>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Alergias:
              </strong>{' '}
              {pacienteSeleccionado.alergias || 'Sin registros'}
            </span>
          </div>
        )}
      </section>

      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Pestañas del legajo clínico */}
      <div
        role="tablist"
        aria-label="Secciones de la historia clínica"
        className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#1E3A5F] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {/* Contenido de la pestaña activa */}
      {!pacienteSeleccionado ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          {loadingPacientes
            ? 'Cargando legajos de pacientes...'
            : 'Seleccioná un paciente para ver su historia clínica.'}
        </div>
      ) : activeTab === 'odontograma' ? (
        <OdontogramaPanel
          paciente={pacienteSeleccionado}
          onOdontogramaSaved={handleOdontogramaSaved}
        />
      ) : activeTab === 'evoluciones' ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Evoluciones clínicas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Registro cronológico de diagnósticos, prácticas e indicaciones.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalEvolucionOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white hover:bg-[#162c47]"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva evolución</span>
            </button>
          </div>

          {loadingEvoluciones ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Cargando evoluciones...
            </div>
          ) : evoluciones.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No hay evoluciones registradas para este paciente.
            </div>
          ) : (
            <div className="space-y-3">
              {evoluciones.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.motivo_consulta || 'Consulta clínica'}
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatFechaHora(item.fecha)}
                      {item.odontologo_id
                        ? ` · ${mapaOdontologos.get(String(item.odontologo_id)) || 'Profesional'}`
                        : ''}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3 dark:text-slate-300">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        Diagnóstico:{' '}
                      </span>
                      {item.diagnostico || '—'}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        Evolución:{' '}
                      </span>
                      {item.evolucion || '—'}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        Indicaciones:{' '}
                      </span>
                      {item.indicaciones || '—'}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {modalEvolucionOpen && (
            <EvolucionFormModal
              paciente={pacienteSeleccionado}
              odontologos={odontologos}
              onClose={() => setModalEvolucionOpen(false)}
              onSaved={() => {
                setModalEvolucionOpen(false)
                cargarEvoluciones(pacienteSeleccionado.id)
              }}
            />
          )}
        </section>
      ) : (
        <EstudiosClinicosTab paciente={pacienteSeleccionado} rol={userRole} />
      )}
    </div>
  )
}