// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react' // Hooks de React para estado, efectos, refs y filtros memorizados
import { useLocation, useNavigate } from 'react-router-dom' // Lectura de state desde notificaciones o Inicio
import {
  AlertTriangle, // Ícono de alerta para alergias del paciente
  Calendar, // Ícono de fecha en evoluciones y turnos asociados
  ClipboardList, // Ícono de la pestaña Anamnesis
  FileText, // Ícono de evoluciones clínicas
  Loader2, // Spinner animado durante la carga
  Pencil, // Ícono del botón Editar
  Phone, // Ícono de teléfono en el resumen del paciente
  Plus, // Ícono del botón Nueva evolución
  RefreshCw, // Ícono del botón Actualizar
  ScanLine, // Ícono de la pestaña Estudios
  Search, // Lupa del buscador de pacientes
  ShieldCheck, // Ícono de obra social
  Stethoscope, // Ícono de odontólogo y pestaña odontograma
  UserSearch, // Ícono para el estado inicial sin paciente seleccionado
  X, // Cruz para limpiar la búsqueda
} from 'lucide-react'
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import ErrorAlert from '../../components/catalogos/ErrorAlert' // Banner de error reutilizado
import { formatSupabaseError } from '../../components/catalogos/utils' // Formatea errores exactos de Supabase
import OdontogramaPanel from '../../components/historia/OdontogramaPanel' // Panel interactivo de react-advanced-odontogram
import AnamnesisTab from '../../components/historia/AnamnesisTab' // Ficha editable de anamnesis del paciente
import EstudiosClinicosTab from '../../components/historia/EstudiosClinicosTab' // Pestaña de radiografías y pedidos inter-sede
import EvolucionFormModal, {
  SELECT_HISTORIAS, // Consulta relacional compartida para historias_clinicas
} from '../../components/historia/EvolucionFormModal'
import {
  formatFechaGrupo, // Formatea fechas de día en español
  formatHora, // Formatea horas locales HH:mm
  getLocalDateKey, // Obtiene clave de fecha local YYYY-MM-DD
} from '../../components/turnos/constants'

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const SELECT_PACIENTES_HC =
  'id, dni, nombre, apellido, fecha_nacimiento, telefono, email, obra_social_id, numero_afiliado, alergias, odontograma, obras_sociales(id, nombre, plan)' // Datos de pacientes incluyendo odontograma jsonb y obra social

const SELECT_ODONTOLOGOS_HC =
  'id, nombre, apellido, matricula, especialidad, activo' // Datos de odontólogos para el modal de evoluciones

const SELECT_TURNOS_PACIENTE =
  'id, paciente_id, odontologo_id, tratamiento_id, fecha_hora, estado, tratamientos(nombre)' // Turnos del paciente seleccionado para vincular opcionalmente

const VALID_TABS = new Set(['odontograma', 'evoluciones', 'anamnesis', 'estudios'])

// Convierte una fecha "YYYY-MM-DD" en Date local evitando desfases de zona horaria.
function parseLocalDate(dateString) {
  if (!dateString) return null
  const [year, month, day] = String(dateString).split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

// Calcula la edad del paciente en años a partir de su fecha de nacimiento.
function calcularEdad(dateString) {
  const birth = parseLocalDate(dateString)
  if (!birth) return null
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1
  }
  return age >= 0 ? age : null
}

// Genera las iniciales de nombre y apellido para el avatar del paciente.
function getInitials(nombre, apellido) {
  const first = (nombre ?? '').trim().charAt(0)
  const last = (apellido ?? '').trim().charAt(0)
  return `${first}${last}`.toUpperCase() || 'P'
}

// Ordena las evoluciones clínicas en orden cronológico inverso (más reciente primero).
function sortEvolucionesDesc(list) {
  return [...list].sort((a, b) => {
    const timeA = a.fecha ? new Date(a.fecha).getTime() : 0
    const timeB = b.fecha ? new Date(b.fecha).getTime() : 0
    return timeB - timeA
  })
}

// Página principal del módulo de Historia Clínica con odontograma, evoluciones, anamnesis y estudios.
export default function HistoriaClinicaPage() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const location = useLocation()
  const navigate = useNavigate()
  const pendingPacienteIdRef = useRef(
    location.state?.pacienteId ? String(location.state.pacienteId) : '',
  )

  const [pacientes, setPacientes] = useState([]) // Lista completa de pacientes cargada desde Supabase
  const [odontologos, setOdontologos] = useState([]) // Lista de odontólogos para el formulario de evolución
  const [loadingBase, setLoadingBase] = useState(true) // Estado de carga inicial de pacientes y odontólogos

  const [searchPaciente, setSearchPaciente] = useState('') // Texto de búsqueda para filtrar pacientes
  const [selectedPacienteId, setSelectedPacienteId] = useState(() =>
    location.state?.pacienteId ? String(location.state.pacienteId) : '',
  ) // Id del paciente actualmente seleccionado

  const [activeTab, setActiveTab] = useState(() => {
    const requested = location.state?.tab
    return VALID_TABS.has(requested) ? requested : 'odontograma'
  }) // Pestaña activa: "odontograma", "evoluciones", "anamnesis" o "estudios"

  const [evoluciones, setEvoluciones] = useState([]) // Evoluciones clínicas del paciente seleccionado
  const [turnosPaciente, setTurnosPaciente] = useState([]) // Turnos del paciente seleccionado para vincular
  const [loadingPacienteData, setLoadingPacienteData] = useState(false) // Carga de evoluciones y turnos del paciente

  const [error, setError] = useState(null) // Mensaje de error general de la pantalla

  const [formOpen, setFormOpen] = useState(false) // Controla si el modal de evolución está abierto
  const [editingEvolucion, setEditingEvolucion] = useState(null) // Evolución en edición (null si es alta nueva)

  // Consume location.state una sola vez cuando se entra desde la campanita o la tarjeta de Inicio.
  useEffect(() => {
    const state = location.state
    if (!state?.pacienteId && !state?.tab) return

    if (state.pacienteId) {
      const idStr = String(state.pacienteId)
      pendingPacienteIdRef.current = idStr
      setSelectedPacienteId(idStr)
      setLoadingPacienteData(true)
    }

    if (VALID_TABS.has(state.tab)) {
      setActiveTab(state.tab)
    }

    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  // Busca el objeto completo del paciente seleccionado a partir de su id.
  const selectedPaciente = useMemo(
    () => pacientes.find((pac) => String(pac.id) === selectedPacienteId) ?? null,
    [pacientes, selectedPacienteId],
  )

  // Filtra el selector de pacientes por nombre, apellido o DNI según el texto buscado.
  const filteredPacientes = useMemo(() => {
    const query = searchPaciente.trim().toLowerCase()
    if (!query) return pacientes
    return pacientes.filter((pac) =>
      [
        pac.nombre,
        pac.apellido,
        `${pac.apellido ?? ''} ${pac.nombre ?? ''}`,
        `${pac.nombre ?? ''} ${pac.apellido ?? ''}`,
        pac.dni,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [pacientes, searchPaciente])

  // Carga los datos base (pacientes y odontólogos) cuando el usuario pulsa Actualizar.
  const fetchBaseData = useCallback(async () => {
    setLoadingBase(true)
    setError(null)

    const [pacientesRes, odontologosRes] = await Promise.all([
      supabase
        .from('pacientes')
        .select(SELECT_PACIENTES_HC)
        .order('apellido', { ascending: true })
        .order('nombre', { ascending: true }),
      supabase
        .from('odontologos')
        .select(SELECT_ODONTOLOGOS_HC)
        .order('activo', { ascending: false })
        .order('apellido', { ascending: true })
        .order('nombre', { ascending: true }),
    ])

    if (pacientesRes.error) {
      setError(formatSupabaseError(pacientesRes.error))
    } else {
      setPacientes(pacientesRes.data ?? [])
    }

    if (odontologosRes.error) {
      setError((prev) => prev ?? formatSupabaseError(odontologosRes.error))
    } else {
      setOdontologos(odontologosRes.data ?? [])
    }

    setLoadingBase(false)
  }, [])

  // Vuelve a traer las evoluciones y turnos del paciente seleccionado cuando se pulsa Actualizar.
  const fetchPacienteDetalle = useCallback(async (pacienteId) => {
    if (!pacienteId) return
    setLoadingPacienteData(true)

    const [hcRes, turnosRes] = await Promise.all([
      supabase
        .from('historias_clinicas')
        .select(SELECT_HISTORIAS)
        .eq('paciente_id', Number(pacienteId))
        .order('fecha', { ascending: false }),
      supabase
        .from('turnos')
        .select(SELECT_TURNOS_PACIENTE)
        .eq('paciente_id', Number(pacienteId))
        .order('fecha_hora', { ascending: false }),
    ])

    if (hcRes.error) {
      setError((prev) => prev ?? formatSupabaseError(hcRes.error))
    } else {
      setEvoluciones(sortEvolucionesDesc(hcRes.data ?? []))
    }

    if (turnosRes.error) {
      setError((prev) => prev ?? formatSupabaseError(turnosRes.error))
    } else {
      setTurnosPaciente(turnosRes.data ?? [])
    }

    setLoadingPacienteData(false)
  }, [])

  // Carga la lista de pacientes y odontólogos automáticamente al montar la página.
  useEffect(() => {
    let active = true

    Promise.all([
      supabase
        .from('pacientes')
        .select(SELECT_PACIENTES_HC)
        .order('apellido', { ascending: true })
        .order('nombre', { ascending: true }),
      supabase
        .from('odontologos')
        .select(SELECT_ODONTOLOGOS_HC)
        .order('activo', { ascending: false })
        .order('apellido', { ascending: true })
        .order('nombre', { ascending: true }),
    ]).then(([pacientesRes, odontologosRes]) => {
      if (!active) return
      if (pacientesRes.error) {
        setError(formatSupabaseError(pacientesRes.error))
      } else {
        const lista = pacientesRes.data ?? []
        setPacientes(lista)
        if (pendingPacienteIdRef.current) {
          const idToSelect = pendingPacienteIdRef.current
          pendingPacienteIdRef.current = ''
          if (lista.some((p) => String(p.id) === idToSelect)) {
            setSelectedPacienteId(idToSelect)
          }
        }
      }
      if (odontologosRes.error) {
        setError((prev) => prev ?? formatSupabaseError(odontologosRes.error))
      } else {
        setOdontologos(odontologosRes.data ?? [])
      }
      setLoadingBase(false)
    })

    return () => {
      active = false
    }
  }, [])

  // Carga las evoluciones clínicas y turnos cada vez que cambia el paciente seleccionado.
  useEffect(() => {
    if (!selectedPacienteId) return
    let active = true

    Promise.all([
      supabase
        .from('historias_clinicas')
        .select(SELECT_HISTORIAS)
        .eq('paciente_id', Number(selectedPacienteId))
        .order('fecha', { ascending: false }),
      supabase
        .from('turnos')
        .select(SELECT_TURNOS_PACIENTE)
        .eq('paciente_id', Number(selectedPacienteId))
        .order('fecha_hora', { ascending: false }),
    ]).then(([hcRes, turnosRes]) => {
      if (!active) return
      if (hcRes.error) {
        setError((prev) => prev ?? formatSupabaseError(hcRes.error))
      } else {
        setEvoluciones(sortEvolucionesDesc(hcRes.data ?? []))
      }
      if (turnosRes.error) {
        setError((prev) => prev ?? formatSupabaseError(turnosRes.error))
      } else {
        setTurnosPaciente(turnosRes.data ?? [])
      }
      setLoadingPacienteData(false)
    })

    return () => {
      active = false
    }
  }, [selectedPacienteId])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Cambia el paciente activo preparando el estado de carga para sus evoluciones y turnos.
  function handleSelectPaciente(nuevoId) {
    setSelectedPacienteId(nuevoId)
    setError(null)
    if (!nuevoId) {
      setEvoluciones([])
      setTurnosPaciente([])
      setLoadingPacienteData(false)
    } else {
      setLoadingPacienteData(true)
    }
  }

  // Sincroniza el odontograma recién guardado en la lista local de pacientes.
  function handleOdontogramaSaved(pacienteId, nuevoOdontograma) {
    setPacientes((prev) =>
      prev.map((pac) =>
        pac.id === pacienteId ? { ...pac, odontograma: nuevoOdontograma } : pac,
      ),
    )
  }

  // Refleja en la cabecera del legajo las alergias actualizadas desde Anamnesis.
  function handleAnamnesisSaved(pacienteId, nuevasAlergias) {
    setPacientes((prev) =>
      prev.map((pac) =>
        pac.id === pacienteId ? { ...pac, alergias: nuevasAlergias || null } : pac,
      ),
    )
  }

  // Abre el modal vacío para cargar una nueva evolución clínica del paciente actual.
  function handleOpenCreateEvolucion() {
    setEditingEvolucion(null)
    setFormOpen(true)
  }

  // Abre el modal en modo edición con los datos de una evolución existente.
  function handleOpenEditEvolucion(evolucion) {
    setEditingEvolucion(evolucion)
    setFormOpen(true)
  }

  // Inserta o reemplaza la evolución en la lista local ordenada de más reciente a más antigua.
  function handleEvolucionSaved(savedEvolucion, isEditing) {
    setEvoluciones((prev) =>
      sortEvolucionesDesc(
        isEditing
          ? prev.map((row) => (row.id === savedEvolucion.id ? savedEvolucion : row))
          : [...prev, savedEvolucion],
      ),
    )
    setFormOpen(false)
    setEditingEvolucion(null)
    setActiveTab('evoluciones')
  }

  // Refresca tanto las listas base como el detalle del paciente seleccionado.
  function handleRefreshAll() {
    fetchBaseData()
    if (selectedPacienteId) {
      fetchPacienteDetalle(selectedPacienteId)
    }
  }

  const edadPaciente = selectedPaciente
    ? calcularEdad(selectedPaciente.fecha_nacimiento)
    : null

  const tieneAlergias = Boolean(
    selectedPaciente?.alergias && selectedPaciente.alergias.trim(),
  )

  const obraSocialTexto = selectedPaciente?.obras_sociales?.nombre
    ? `${selectedPaciente.obras_sociales.nombre}${
        selectedPaciente.obras_sociales.plan
          ? ` — ${selectedPaciente.obras_sociales.plan}`
          : ''
      }`
    : 'Particular / Sin obra social'

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="min-w-0 space-y-6">
      {/* Encabezado principal con título, actualizar y botón Nueva evolución */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Historia Clínica
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Odontograma interactivo, evoluciones, anamnesis y estudios por paciente.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={loadingBase || loadingPacienteData}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title="Recargar datos"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingBase || loadingPacienteData ? 'animate-spin' : ''}`}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateEvolucion}
            disabled={!selectedPaciente}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva evolución</span>
          </button>
        </div>
      </div>

      {/* Buscador y selector de paciente */}
      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">
          <div className="relative min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchPaciente}
              onChange={(e) => setSearchPaciente(e.target.value)}
              placeholder="Filtrar pacientes por nombre, apellido o DNI..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
            />
            {searchPaciente && (
              <button
                type="button"
                onClick={() => setSearchPaciente('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                aria-label="Limpiar búsqueda de paciente"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={selectedPacienteId}
            onChange={(e) => handleSelectPaciente(e.target.value)}
            disabled={loadingBase}
            aria-label="Seleccionar paciente"
            className="h-10 w-full min-w-0 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition-colors hover:border-slate-300 focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:focus:border-sky-400 dark:focus:ring-sky-400/20 dark:disabled:bg-slate-800/50"
          >
            <option value="">
              {loadingBase
                ? 'Cargando pacientes...'
                : filteredPacientes.length === 0
                  ? 'Sin coincidencias'
                  : `Seleccioná un paciente (${filteredPacientes.length})`}
            </option>
            {filteredPacientes.map((pac) => (
              <option key={pac.id} value={String(pac.id)}>
                {pac.apellido}, {pac.nombre} — DNI {pac.dni}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Alerta de error general si falla una consulta */}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Estado inicial sin paciente seleccionado */}
      {!selectedPaciente ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <UserSearch className="mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-base font-medium text-slate-800 dark:text-slate-100">
            Seleccioná un paciente para ver su Historia Clínica
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Vas a poder consultar y editar su odontograma interactivo, registrar
            evoluciones clínicas, completar anamnesis y vincular estudios radiológicos.
          </p>
        </div>
      ) : (
        <div className="min-w-0 space-y-6">
          {/* Cabecera resumen del paciente seleccionado */}
          <div className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eef3f8] text-base font-semibold text-[#1E3A5F] ring-1 ring-inset ring-[#1E3A5F]/20 dark:bg-[#1E3A5F]/35 dark:text-sky-300 dark:ring-sky-400/30">
                  {getInitials(selectedPaciente.nombre, selectedPaciente.apellido)}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {selectedPaciente.apellido}, {selectedPaciente.nombre}
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      DNI {selectedPaciente.dni}
                    </span>
                    {edadPaciente !== null && (
                      <span>· {edadPaciente} años</span>
                    )}
                    {selectedPaciente.telefono && (
                      <span className="inline-flex items-center gap-1">
                        · <Phone className="h-3 w-3" />
                        {selectedPaciente.telefono}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="inline-flex max-w-full min-w-0 items-center gap-2 self-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:self-auto dark:border-slate-700 dark:bg-slate-800">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#1E3A5F] dark:text-sky-400" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                    {obraSocialTexto}
                  </p>
                  {selectedPaciente.numero_afiliado && (
                    <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      Afiliado: {selectedPaciente.numero_afiliado}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Alerta destacada en ámbar si el paciente tiene alergias */}
            {tieneAlergias && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="min-w-0">
                  <p className="font-semibold text-amber-900 dark:text-amber-200">
                    Alerta de alergias
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-amber-800 dark:text-amber-100/90">
                    {selectedPaciente.alergias}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Pestañas: Odontograma, Evoluciones clínicas, Anamnesis y Estudios */}
          <div className="min-w-0 overflow-x-auto border-b border-slate-200 dark:border-slate-800">
            <nav
              className="-mb-px flex gap-2"
              role="tablist"
              aria-label="Secciones de la historia clínica"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'odontograma'}
                onClick={() => setActiveTab('odontograma')}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'odontograma'
                    ? 'border-[#1E3A5F] text-[#1E3A5F] dark:border-sky-400 dark:text-sky-300'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Stethoscope
                  className={`h-4 w-4 ${activeTab === 'odontograma' ? 'text-[#1E3A5F] dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'}`}
                />
                <span>Odontograma</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'evoluciones'}
                onClick={() => setActiveTab('evoluciones')}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'evoluciones'
                    ? 'border-[#1E3A5F] text-[#1E3A5F] dark:border-sky-400 dark:text-sky-300'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <FileText
                  className={`h-4 w-4 ${activeTab === 'evoluciones' ? 'text-[#1E3A5F] dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'}`}
                />
                <span>Evoluciones clínicas</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    activeTab === 'evoluciones'
                      ? 'bg-[#eef3f8] text-[#1E3A5F] dark:bg-[#1E3A5F]/35 dark:text-sky-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {evoluciones.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'anamnesis'}
                onClick={() => setActiveTab('anamnesis')}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'anamnesis'
                    ? 'border-[#1E3A5F] text-[#1E3A5F] dark:border-sky-400 dark:text-sky-300'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <ClipboardList
                  className={`h-4 w-4 ${activeTab === 'anamnesis' ? 'text-[#1E3A5F] dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'}`}
                />
                <span>Anamnesis</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'estudios'}
                onClick={() => setActiveTab('estudios')}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'estudios'
                    ? 'border-[#1E3A5F] text-[#1E3A5F] dark:border-sky-400 dark:text-sky-300'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <ScanLine
                  className={`h-4 w-4 ${activeTab === 'estudios' ? 'text-[#1E3A5F] dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'}`}
                />
                <span>Estudios</span>
              </button>
            </nav>
          </div>

          {/* Contenido de la pestaña activa */}
          {activeTab === 'odontograma' ? (
            <OdontogramaPanel
              paciente={selectedPaciente}
              onOdontogramaSaved={handleOdontogramaSaved}
            />
          ) : activeTab === 'anamnesis' ? (
            <AnamnesisTab
              paciente={selectedPaciente}
              onSaved={handleAnamnesisSaved}
            />
          ) : activeTab === 'estudios' ? (
            <EstudiosClinicosTab paciente={selectedPaciente} />
          ) : (
            <div className="min-w-0 space-y-4">
              {loadingPacienteData ? (
                <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  <div className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#1E3A5F] dark:text-sky-400" />
                    <span>Cargando evoluciones clínicas...</span>
                  </div>
                </div>
              ) : evoluciones.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Todavía no hay evoluciones clínicas registradas
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Hacé clic en &quot;Nueva evolución&quot; para cargar la primera atención.
                  </p>
                </div>
              ) : (
                evoluciones.map((evo) => (
                  <article
                    key={evo.id}
                    className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                  >
                    {/* Cabecera de la evolución: fecha, profesional y edición */}
                    <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          <Calendar className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                          <span>
                            {formatFechaGrupo(getLocalDateKey(evo.fecha))} ·{' '}
                            {formatHora(evo.fecha)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span>
                            Prof.:{' '}
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {evo.odontologos
                                ? `${evo.odontologos.apellido}, ${evo.odontologos.nombre}`
                                : 'No especificado'}
                            </span>
                            {evo.odontologos?.matricula
                              ? ` (${evo.odontologos.matricula})`
                              : ''}
                          </span>
                          {evo.turnos && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Turno:{' '}
                              {evo.turnos.tratamientos?.nombre || 'Consulta'} ·{' '}
                              {formatHora(evo.turnos.fecha_hora)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="inline-flex shrink-0 items-center gap-1 self-end sm:self-start">
                        <button
                          type="button"
                          onClick={() => handleOpenEditEvolucion(evo)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300"
                          title="Editar evolución"
                          aria-label="Editar evolución"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Cuerpo clínico con los cuatro campos */}
                    <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          Motivo de consulta
                        </dt>
                        <dd className="mt-1 whitespace-pre-line text-slate-800 dark:text-slate-200">
                          {evo.motivo_consulta || '—'}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          Diagnóstico
                        </dt>
                        <dd className="mt-1 whitespace-pre-line text-slate-800 dark:text-slate-200">
                          {evo.diagnostico || '—'}
                        </dd>
                      </div>

                      <div className="sm:col-span-2">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          Evolución
                        </dt>
                        <dd className="mt-1 whitespace-pre-line text-slate-800 dark:text-slate-200">
                          {evo.evolucion || '—'}
                        </dd>
                      </div>

                      <div className="sm:col-span-2">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          Indicaciones
                        </dt>
                        <dd className="mt-1 whitespace-pre-line text-slate-700 dark:text-slate-300">
                          {evo.indicaciones || '—'}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal de alta / edición de evoluciones clínicas */}
      <EvolucionFormModal
        open={formOpen}
        pacienteId={selectedPaciente?.id}
        evolucion={editingEvolucion}
        odontologos={odontologos}
        turnosPaciente={turnosPaciente}
        onClose={() => {
          setFormOpen(false)
          setEditingEvolucion(null)
        }}
        onSaved={handleEvolucionSaved}
      />
    </div>
  )
}