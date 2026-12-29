// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useCallback, useEffect, useMemo, useState } from 'react' // Hooks de React para estado, efectos y filtros memorizados
import {
  AlertTriangle, // Ícono de alerta para pacientes con alergias
  Eye, // Ícono del botón Ver ficha
  Loader2, // Spinner animado durante la carga
  Pencil, // Ícono del botón Editar
  Plus, // Ícono del botón Añadir paciente
  RefreshCw, // Ícono del botón Actualizar
  Search, // Lupa del buscador
  Trash2, // Ícono del botón Eliminar
  Users, // Ícono para el estado vacío
  X, // Cruz para limpiar la búsqueda
} from 'lucide-react'
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import CatalogoConfirmModal from '../../components/catalogos/CatalogoConfirmModal' // Modal de confirmación de borrado reutilizado
import ErrorAlert from '../../components/catalogos/ErrorAlert' // Banner de error reutilizado
import { formatSupabaseError } from '../../components/catalogos/utils' // Formatea errores exactos de Supabase
import PacienteFormModal from '../../components/pacientes/PacienteFormModal' // Modal de alta y edición de pacientes
import PacienteDetalleModal from '../../components/pacientes/PacienteDetalleModal' // Modal de ficha rápida de solo lectura

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const SELECT_PACIENTES =
  'id, dni, nombre, apellido, fecha_nacimiento, telefono, email, obra_social_id, numero_afiliado, alergias, created_at, obras_sociales(id, nombre, plan)' // Columnas y relación de obra social que pide a Supabase

const SIN_OBRA_SOCIAL_VALUE = 'sin-obra-social' // Valor especial del filtro para pacientes particulares

// Ordena alfabéticamente la lista de pacientes por apellido y luego por nombre.
function sortPacientes(list) {
  return [...list].sort((a, b) => {
    const byApellido = (a.apellido ?? '').localeCompare(b.apellido ?? '', 'es')
    if (byApellido !== 0) return byApellido
    return (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es')
  })
}

// Ordena las obras sociales poniendo primero las activas y luego por nombre.
function sortObrasSociales(list) {
  return [...list].sort((a, b) => {
    if (Boolean(a.activa) !== Boolean(b.activa)) return a.activa ? -1 : 1
    return (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es')
  })
}

// Página principal del módulo de Pacientes con listado, búsqueda, filtros y CRUD completo.
export default function PacientesPage() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const [pacientes, setPacientes] = useState([]) // Lista de pacientes traídos desde Supabase
  const [obrasSociales, setObrasSociales] = useState([]) // Lista de obras sociales para el filtro y el formulario
  const [loading, setLoading] = useState(true) // Controla el indicador de carga de la tabla
  const [error, setError] = useState(null) // Mensaje de error general mostrado arriba de la tabla

  const [search, setSearch] = useState('') // Texto de búsqueda por nombre, apellido o DNI
  const [obraSocialFilter, setObraSocialFilter] = useState('') // Filtro desplegable por obra social

  const [formOpen, setFormOpen] = useState(false) // Indica si el modal de alta/edición está abierto
  const [editingPaciente, setEditingPaciente] = useState(null) // Paciente en edición (null si es alta nueva)

  const [detallePaciente, setDetallePaciente] = useState(null) // Paciente abierto en la vista rápida de ficha

  const [deleteTarget, setDeleteTarget] = useState(null) // Paciente elegido para eliminar
  const [deleting, setDeleting] = useState(false) // Indica si se está ejecutando el DELETE
  const [deleteError, setDeleteError] = useState(null) // Error mostrado si falla la eliminación

  // Actualiza el listado de obras sociales desde Supabase cuando se abre el modal o se recarga.
  const fetchObrasSociales = useCallback(async () => {
    const { data, error: osError } = await supabase
      .from('obras_sociales')
      .select('id, nombre, plan, activa')
      .order('activa', { ascending: false })
      .order('nombre', { ascending: true })

    if (osError) {
      setError((prev) => prev ?? formatSupabaseError(osError))
    } else {
      setObrasSociales(sortObrasSociales(data ?? []))
    }
  }, [])

  // Vuelve a traer la lista de pacientes desde Supabase cuando el usuario pulsa Actualizar.
  const fetchPacientes = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: pacError } = await supabase
      .from('pacientes')
      .select(SELECT_PACIENTES)
      .order('apellido', { ascending: true })
      .order('nombre', { ascending: true })

    if (pacError) {
      setError(formatSupabaseError(pacError))
    } else {
      setPacientes(sortPacientes(data ?? []))
    }
    setLoading(false)
  }, [])

  // Carga pacientes y obras sociales automáticamente al montar la página.
  useEffect(() => {
    let active = true

    supabase
      .from('pacientes')
      .select(SELECT_PACIENTES)
      .order('apellido', { ascending: true })
      .order('nombre', { ascending: true })
      .then(({ data, error: pacError }) => {
        if (!active) return
        if (pacError) {
          setError(formatSupabaseError(pacError))
        } else {
          setPacientes(sortPacientes(data ?? []))
        }
        setLoading(false)
      })

    supabase
      .from('obras_sociales')
      .select('id, nombre, plan, activa')
      .order('activa', { ascending: false })
      .order('nombre', { ascending: true })
      .then(({ data, error: osError }) => {
        if (!active) return
        if (osError) {
          setError((prev) => prev ?? formatSupabaseError(osError))
        } else {
          setObrasSociales(sortObrasSociales(data ?? []))
        }
      })

    return () => {
      active = false
    }
  }, [])

  // Filtra los pacientes en memoria combinando el filtro de obra social y el texto buscado.
  const filteredPacientes = useMemo(() => {
    const query = search.trim().toLowerCase()

    return pacientes.filter((item) => {
      if (obraSocialFilter === SIN_OBRA_SOCIAL_VALUE) {
        if (item.obra_social_id != null) return false
      } else if (obraSocialFilter) {
        if (String(item.obra_social_id) !== obraSocialFilter) return false
      }

      if (!query) return true

      return [
        item.nombre,
        item.apellido,
        `${item.apellido ?? ''} ${item.nombre ?? ''}`,
        `${item.nombre ?? ''} ${item.apellido ?? ''}`,
        item.dni,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    })
  }, [pacientes, search, obraSocialFilter])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Abre el modal vacío para registrar un nuevo paciente refrescando antes las obras sociales.
  function handleOpenCreate() {
    setEditingPaciente(null)
    fetchObrasSociales()
    setFormOpen(true)
  }

  // Abre el modal de edición precargado con el paciente seleccionado (cerrando la ficha si estaba abierta).
  function handleOpenEdit(paciente) {
    setDetallePaciente(null)
    setEditingPaciente(paciente)
    fetchObrasSociales()
    setFormOpen(true)
  }

  // Actualiza el estado local cuando el modal termina de crear o editar un paciente con éxito.
  function handleSaved(savedPaciente, isEditing) {
    setPacientes((prev) =>
      sortPacientes(
        isEditing
          ? prev.map((row) => (row.id === savedPaciente.id ? savedPaciente : row))
          : [...prev, savedPaciente],
      ),
    )
    setFormOpen(false)
    setEditingPaciente(null)
  }

  // Guarda el paciente elegido y abre el modal de confirmación de borrado.
  function handleOpenDelete(paciente) {
    setDeleteTarget(paciente)
    setDeleteError(null)
  }

  // Elimina el paciente confirmado en Supabase y lo quita de la tabla local.
  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)

    const { data, error: delError } = await supabase
      .from('pacientes')
      .delete()
      .eq('id', deleteTarget.id)
      .select('id')

    if (delError) {
      setDeleteError(formatSupabaseError(delError))
      setDeleting(false)
      return
    }

    if (!data || data.length === 0) {
      setDeleteError(
        'No se eliminó ningún registro. Verificá los permisos (RLS) en Supabase o actualizá la lista.',
      )
      setDeleting(false)
      return
    }

    setPacientes((prev) => prev.filter((row) => row.id !== deleteTarget.id))
    setDeleting(false)
    setDeleteTarget(null)
  }

  const hayFiltrosActivos = Boolean(search.trim() || obraSocialFilter) // Permite adaptar el mensaje cuando la tabla queda vacía

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-6">
      {/* Encabezado con título, subtítulo y contador total */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Pacientes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Gestión de fichas, datos de contacto y cobertura de los pacientes.
          </p>
        </div>

        <div className="inline-flex items-center self-start rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 sm:self-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {loading
            ? 'Cargando...'
            : `${pacientes.length} ${
                pacientes.length === 1 ? 'paciente registrado' : 'pacientes registrados'
              }`}
        </div>
      </div>

      {/* Barra de búsqueda, filtro por obra social y botones de acción */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, apellido o DNI..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={obraSocialFilter}
            onChange={(e) => setObraSocialFilter(e.target.value)}
            aria-label="Filtrar por obra social"
            className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 sm:w-64 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
          >
            <option value="">Todas las obras sociales</option>
            <option value={SIN_OBRA_SOCIAL_VALUE}>
              Particular / Sin obra social
            </option>
            {obrasSociales.map((os) => (
              <option key={os.id} value={String(os.id)}>
                {os.nombre}
                {os.plan ? ` — ${os.plan}` : ''}
                {!os.activa ? ' (Inactiva)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              fetchPacientes()
              fetchObrasSociales()
            }}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title="Recargar datos"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47] sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            <span>Añadir paciente</span>
          </button>
        </div>
      </div>

      {/* Banner de error general */}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Tabla responsiva de pacientes */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Paciente</th>
                <th className="px-5 py-3.5">DNI</th>
                <th className="px-5 py-3.5">Obra Social</th>
                <th className="px-5 py-3.5">Teléfono</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {/* Estado de carga, estado vacío o listado de pacientes */}
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500 dark:text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1E3A5F] dark:text-sky-400" />
                      <span>Cargando pacientes...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPacientes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <Users className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {hayFiltrosActivos
                        ? 'No se encontraron pacientes con esos filtros'
                        : 'Todavía no hay pacientes registrados'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {hayFiltrosActivos
                        ? 'Probá con otro término de búsqueda o cambiá la obra social.'
                        : 'Hacé clic en "Añadir paciente" para cargar el primero.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredPacientes.map((item) => {
                  const tieneAlergias = Boolean(
                    item.alergias && item.alergias.trim(),
                  )
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/60"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetallePaciente(item)}
                            className="font-medium text-slate-900 transition-colors hover:text-[#1E3A5F] dark:text-slate-100 dark:hover:text-sky-300"
                          >
                            {item.apellido}, {item.nombre}
                          </button>
                          {tieneAlergias && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30"
                              title={`Alergias: ${item.alergias}`}
                            >
                              <AlertTriangle className="h-3 w-3" />
                              Alergia
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {item.dni}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        {item.obras_sociales?.nombre ? (
                          <div>
                            <span className="text-slate-900 dark:text-slate-100">
                              {item.obras_sociales.nombre}
                            </span>
                            {item.obras_sociales.plan && (
                              <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">
                                ({item.obras_sociales.plan})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Particular</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        {item.telefono || '—'}
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        {item.email || '—'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setDetallePaciente(item)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                            title="Ver ficha"
                            aria-label="Ver ficha"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300"
                            title="Editar paciente"
                            aria-label="Editar paciente"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(item)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                            title="Eliminar paciente"
                            aria-label="Eliminar paciente"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pie de tabla con el contador de resultados filtrados */}
        {!loading && filteredPacientes.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            Mostrando {filteredPacientes.length} de {pacientes.length}{' '}
            {pacientes.length === 1 ? 'paciente' : 'pacientes'}
          </div>
        )}
      </div>

      {/* Modal Alta / Edición */}
      <PacienteFormModal
        open={formOpen}
        paciente={editingPaciente}
        obrasSociales={obrasSociales}
        onClose={() => {
          setFormOpen(false)
          setEditingPaciente(null)
        }}
        onSaved={handleSaved}
      />

      {/* Modal Ficha / Detalle */}
      <PacienteDetalleModal
        open={Boolean(detallePaciente)}
        paciente={detallePaciente}
        onClose={() => setDetallePaciente(null)}
        onEdit={handleOpenEdit}
      />

      {/* Confirmación de eliminación */}
      <CatalogoConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar paciente"
        description={`¿Querés eliminar a "${
          deleteTarget ? `${deleteTarget.apellido}, ${deleteTarget.nombre}` : ''
        }" (DNI ${deleteTarget?.dni ?? ''})? Esta acción no se puede deshacer.`}
        loading={deleting}
        error={deleteError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
