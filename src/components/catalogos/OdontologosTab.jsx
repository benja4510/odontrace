// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useCallback, useEffect, useMemo, useState } from 'react' // Hooks de React para estado, efectos y optimización
import { Loader2, Pencil, Power, Stethoscope, Trash2 } from 'lucide-react' // Íconos de la interfaz
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import CatalogoToolbar from './CatalogoToolbar' // Molde: barra con buscador, Actualizar y "+ Nuevo"
import CatalogoModal from './CatalogoModal' // Molde: ventana emergente con formulario
import CatalogoConfirmModal from './CatalogoConfirmModal' // Molde: cartel rojo para confirmar eliminación
import EstadoBadge from './EstadoBadge' // Molde: etiqueta visual Activo / Inactivo
import ErrorAlert from './ErrorAlert' // Molde: banner rojo de error
import { formatSupabaseError } from './utils' // Traduce errores técnicos de Supabase a mensajes claros
import {
  getFieldInputClass, // Cambia el borde del input si tiene error
  validarSoloTexto, // Valida que solo contenga letras
  validarTelefono, // Valida formato de teléfono
} from '../../utils/validaciones'

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

// Columnas que devuelve Supabase (incluye el nombre de la sucursal relacionada)
const SELECT_ODONTOLOGOS =
  'id, nombre, apellido, matricula, especialidad, telefono, sucursal_id, activo, sucursales(nombre)'

// Estado inicial vacío para el formulario al crear un odontólogo nuevo
const EMPTY_FORM = {
  nombre: '',
  apellido: '',
  matricula: '',
  especialidad: '',
  telefono: '',
  sucursal_id: '',
  activo: true,
}

// Clases base de Tailwind compartidas por todos los inputs
const INPUT_BASE_CLASS =
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500'

// Clases de input en estado normal (sin error)
const INPUT_CLASS = getFieldInputClass(INPUT_BASE_CLASS, false)

// Ejecuta todas las validaciones de los campos antes de guardar en Supabase
function validateOdontologoForm(form) {
  const errors = {}
  const nombreError = validarSoloTexto(form.nombre, {
    requerido: true,
    etiqueta: 'El nombre',
  })
  if (nombreError) errors.nombre = nombreError

  const apellidoError = validarSoloTexto(form.apellido, {
    requerido: true,
    etiqueta: 'El apellido',
  })
  if (apellidoError) errors.apellido = apellidoError

  const especialidadError = validarSoloTexto(form.especialidad, {
    requerido: false,
    etiqueta: 'La especialidad',
  })
  if (especialidadError) errors.especialidad = especialidadError

  const telefonoError = validarTelefono(form.telefono, { requerido: false })
  if (telefonoError) errors.telefono = telefonoError

  return errors
}

// Ordena alfabéticamente la lista por apellido y luego por nombre
function sortOdontologos(list) {
  return [...list].sort((a, b) => {
    const byApellido = (a.apellido ?? '').localeCompare(b.apellido ?? '', 'es')
    if (byApellido !== 0) return byApellido
    return (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es')
  })
}

export default function OdontologosTab() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  // Listas principales, indicadores de carga, error general y búsqueda
  const [items, setItems] = useState([]) // Lista de odontólogos traída de Supabase
  const [sucursales, setSucursales] = useState([]) // Lista de sucursales para el desplegable
  const [loading, setLoading] = useState(true) // Muestra el spinner mientras carga la tabla
  const [loadingSucursales, setLoadingSucursales] = useState(false) // Indica carga de sucursales en el select
  const [error, setError] = useState(null) // Error general arriba de la tabla
  const [search, setSearch] = useState('') // Texto escrito en el buscador

  // Estados del modal de alta / edición
  const [modalOpen, setModalOpen] = useState(false) // Abre o cierra CatalogoModal
  const [editingItem, setEditingItem] = useState(null) // null = crea nuevo; con objeto = edita
  const [form, setForm] = useState(EMPTY_FORM) // Valores actuales de los inputs
  const [fieldErrors, setFieldErrors] = useState({}) // Errores rojos debajo de cada campo
  const [saving, setSaving] = useState(false) // Desactiva botones mientras se guarda
  const [modalError, setModalError] = useState(null) // Error general dentro del modal

  // Guarda el id del odontólogo cuyo estado activo/inactivo se está actualizando
  const [togglingId, setTogglingId] = useState(null)

  // Estados del modal de confirmación de borrado
  const [deleteTarget, setDeleteTarget] = useState(null) // Odontólogo seleccionado para eliminar
  const [deleting, setDeleting] = useState(false) // Indica si se está ejecutando el DELETE
  const [deleteError, setDeleteError] = useState(null) // Error mostrado dentro del modal de borrado

  // Trae las sucursales desde Supabase (al abrir el modal o pulsar Actualizar)
  const fetchSucursales = useCallback(async () => {
    setLoadingSucursales(true)
    const { data, error: sucError } = await supabase
      .from('sucursales')
      .select('id, nombre, activa')
      .order('nombre', { ascending: true })

    if (sucError) {
      setError((prev) => prev ?? formatSupabaseError(sucError))
    } else {
      setSucursales(data ?? [])
    }
    setLoadingSucursales(false)
  }, [])

  // Trae los odontólogos desde Supabase (al pulsar Actualizar)
  const fetchOdontologos = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: fetchError } = await supabase
      .from('odontologos')
      .select(SELECT_ODONTOLOGOS)
      .order('apellido', { ascending: true })
      .order('nombre', { ascending: true })

    if (fetchError) {
      setError(formatSupabaseError(fetchError))
    } else {
      setItems(data ?? [])
    }
    setLoading(false)
  }, [])

  // Carga inicial automática de odontólogos y sucursales al entrar a la pestaña
  useEffect(() => {
    let active = true // Evita actualizar el estado si se sale de la pestaña antes de la respuesta
    supabase
      .from('odontologos')
      .select(SELECT_ODONTOLOGOS)
      .order('apellido', { ascending: true })
      .order('nombre', { ascending: true })
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError(formatSupabaseError(fetchError))
        } else {
          setItems(data ?? [])
        }
        setLoading(false)
      })

    supabase
      .from('sucursales')
      .select('id, nombre, activa')
      .order('nombre', { ascending: true })
      .then(({ data, error: sucError }) => {
        if (!active) return
        if (sucError) {
          setError((prev) => prev ?? formatSupabaseError(sucError))
        } else {
          setSucursales(data ?? [])
        }
      })

    return () => {
      active = false
    }
  }, [])

  // Filtra la tabla en memoria solo cuando cambia la lista o el texto de búsqueda
  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return items
    return items.filter((item) =>
      [
        item.nombre,
        item.apellido,
        `${item.apellido ?? ''} ${item.nombre ?? ''}`,
        `${item.nombre ?? ''} ${item.apellido ?? ''}`,
        item.matricula,
        item.especialidad,
        item.telefono,
        item.sucursales?.nombre,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [items, search])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Abre el modal vacío para dar de alta un nuevo odontólogo
  function openCreateModal() {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setModalError(null)
    fetchSucursales()
    setModalOpen(true)
  }

  // Abre el modal precargado con los datos del odontólogo seleccionado para editar
  function openEditModal(item) {
    setEditingItem(item)
    setForm({
      nombre: item.nombre ?? '',
      apellido: item.apellido ?? '',
      matricula: item.matricula ?? '',
      especialidad: item.especialidad ?? '',
      telefono: item.telefono ?? '',
      sucursal_id: item.sucursal_id != null ? String(item.sucursal_id) : '',
      activo: Boolean(item.activo),
    })
    setFieldErrors({})
    setModalError(null)
    fetchSucursales()
    setModalOpen(true)
  }

  // Actualiza un campo y valida su formato en vivo mientras el usuario escribe
  function handleFieldChange(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
    let errorMsg = null
    if (field === 'nombre') {
      errorMsg = validarSoloTexto(value, { requerido: false, etiqueta: 'El nombre' })
    } else if (field === 'apellido') {
      errorMsg = validarSoloTexto(value, {
        requerido: false,
        etiqueta: 'El apellido',
      })
    } else if (field === 'especialidad') {
      errorMsg = validarSoloTexto(value, {
        requerido: false,
        etiqueta: 'La especialidad',
      })
    } else if (field === 'telefono') {
      errorMsg = validarTelefono(value, { requerido: false })
    }
    setFieldErrors((prev) => ({ ...prev, [field]: errorMsg }))
  }

  // Valida y guarda en Supabase (INSERT si es nuevo, UPDATE si está editando)
  async function handleSubmit(e) {
    e.preventDefault() // Evita la recarga de la página al enviar el formulario
    const validationErrors = validateOdontologoForm(form)
    const nombre = form.nombre.trim()
    const apellido = form.apellido.trim()
    const matricula = form.matricula.trim()

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      setModalError(null)
      return
    }

    if (!matricula) {
      setModalError('La matrícula es obligatoria.')
      return
    }

    setFieldErrors({})
    setSaving(true)
    setModalError(null)

    const payload = {
      nombre,
      apellido,
      matricula,
      especialidad: form.especialidad.trim() || null,
      telefono: form.telefono.trim() || null,
      sucursal_id: form.sucursal_id ? Number(form.sucursal_id) : null,
      activo: form.activo,
    }

    const query = editingItem
      ? supabase
          .from('odontologos')
          .update(payload)
          .eq('id', editingItem.id)
          .select(SELECT_ODONTOLOGOS)
      : supabase.from('odontologos').insert([payload]).select(SELECT_ODONTOLOGOS)

    const { data, error: saveError } = await query

    if (saveError) {
      setModalError(formatSupabaseError(saveError))
      setSaving(false)
      return
    }

    if (!data || data.length === 0) {
      setModalError(
        'No se pudo guardar el odontólogo. Verificá que el registro exista y que tengas permisos (RLS) en Supabase.',
      )
      setSaving(false)
      return
    }

    // Actualiza la lista en pantalla sin tener que volver a consultar toda la tabla
    const saved = data[0]
    setItems((prev) =>
      sortOdontologos(
        editingItem
          ? prev.map((row) => (row.id === saved.id ? saved : row))
          : [...prev, saved],
      ),
    )

    setSaving(false)
    setModalOpen(false)
  }

  // Baja lógica: alterna el campo activo entre true y false en Supabase
  async function handleToggleActivo(item) {
    setTogglingId(item.id)
    setError(null)

    const { data, error: toggleError } = await supabase
      .from('odontologos')
      .update({ activo: !item.activo })
      .eq('id', item.id)
      .select(SELECT_ODONTOLOGOS)

    if (toggleError) {
      setError(formatSupabaseError(toggleError))
    } else if (!data || data.length === 0) {
      setError(
        'No se pudo cambiar el estado del odontólogo. Verificá los permisos (RLS) en Supabase.',
      )
    } else {
      const updated = data[0]
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
    }

    setTogglingId(null)
  }

  // Guarda el odontólogo elegido y abre el modal rojo de confirmación
  function openDeleteModal(item) {
    setDeleteTarget(item)
    setDeleteError(null)
  }

  // Eliminación física: borra definitivamente el registro en Supabase
  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)

    const { data, error: delError } = await supabase
      .from('odontologos')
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

    // Quita el odontólogo borrado de la lista en pantalla
    setItems((prev) => prev.filter((row) => row.id !== deleteTarget.id))
    setDeleting(false)
    setDeleteTarget(null)
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-4">
      {/* Barra superior reutilizable con buscador, botón Actualizar y "+ Nuevo odontólogo" */}
      <CatalogoToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, matrícula, especialidad o sucursal..."
        newButtonLabel="Nuevo odontólogo"
        onNew={openCreateModal}
        onRefresh={() => {
          fetchOdontologos()
          fetchSucursales()
        }}
        loading={loading}
      />

      {/* Alerta roja general (solo se renderiza si error tiene texto) */}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Tabla de odontólogos */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Profesional</th>
                <th className="px-5 py-3.5">Matrícula</th>
                <th className="px-5 py-3.5">Especialidad</th>
                <th className="px-5 py-3.5">Sucursal</th>
                <th className="px-5 py-3.5">Teléfono</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {/* Muestra spinner de carga, estado vacío o las filas con .map() */}
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500 dark:text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1E3A5F] dark:text-sky-400" />
                      <span>Cargando odontólogos...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <Stethoscope className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {search
                        ? 'No se encontraron odontólogos con ese criterio'
                        : 'Todavía no hay odontólogos registrados'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {search
                        ? 'Probá con otro término o limpiá el buscador.'
                        : 'Hacé clic en "Nuevo odontólogo" para cargar el primero.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/60"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                      {item.apellido}, {item.nombre}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                      {item.matricula}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {item.especialidad || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {item.sucursales?.nombre || 'Sin asignar'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {item.telefono || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <EstadoBadge activo={Boolean(item.activo)} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {/* Botón Activar / Desactivar (baja lógica) */}
                        <button
                          type="button"
                          onClick={() => handleToggleActivo(item)}
                          disabled={togglingId === item.id}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-50 ${
                            item.activo
                              ? 'text-slate-500 hover:bg-amber-50 hover:text-amber-700 dark:text-slate-400 dark:hover:bg-amber-500/15 dark:hover:text-amber-400'
                              : 'text-slate-500 hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300'
                          }`}
                          title={
                            item.activo ? 'Desactivar odontólogo' : 'Activar odontólogo'
                          }
                          aria-label={
                            item.activo ? 'Desactivar odontólogo' : 'Activar odontólogo'
                          }
                        >
                          {togglingId === item.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Power className="h-4 w-4" />
                          )}
                        </button>
                        {/* Botón Editar */}
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300"
                          title="Editar odontólogo"
                          aria-label="Editar odontólogo"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {/* Botón Eliminar (baja física) */}
                        <button
                          type="button"
                          onClick={() => openDeleteModal(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                          title="Eliminar odontólogo"
                          aria-label="Eliminar odontólogo"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {/* Pie de tabla con el contador de resultados mostrados */}
        {!loading && filteredItems.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            Mostrando {filteredItems.length} de {items.length}{' '}
            {items.length === 1 ? 'odontólogo' : 'odontólogos'}
          </div>
        )}
      </div>

      {/* Modal reutilizable de alta/edición (props afuera, campos del formulario como children) */}
      <CatalogoModal
        open={modalOpen}
        title={editingItem ? 'Editar odontólogo' : 'Nuevo odontólogo'}
        subtitle={
          editingItem
            ? 'Actualizá los datos del profesional seleccionado.'
            : 'Registrá un nuevo profesional y asignale una sucursal.'
        }
        submitLabel={editingItem ? 'Guardar cambios' : 'Añadir odontólogo'}
        saving={saving}
        error={modalError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      >
        {/* Fila 1: Nombre y Apellido */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="odo-nombre"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Nombre *
            </label>
            <input
              id="odo-nombre"
              type="text"
              required
              value={form.nombre}
              onChange={(e) => handleFieldChange('nombre', e.target.value)}
              placeholder="Ej.: Laura"
              aria-invalid={Boolean(fieldErrors.nombre)}
              aria-describedby={fieldErrors.nombre ? 'odo-nombre-error' : undefined}
              className={getFieldInputClass(
                INPUT_BASE_CLASS,
                Boolean(fieldErrors.nombre),
              )}
            />
            {fieldErrors.nombre && (
              <p id="odo-nombre-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.nombre}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="odo-apellido"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Apellido *
            </label>
            <input
              id="odo-apellido"
              type="text"
              required
              value={form.apellido}
              onChange={(e) => handleFieldChange('apellido', e.target.value)}
              placeholder="Ej.: Gómez"
              aria-invalid={Boolean(fieldErrors.apellido)}
              aria-describedby={
                fieldErrors.apellido ? 'odo-apellido-error' : undefined
              }
              className={getFieldInputClass(
                INPUT_BASE_CLASS,
                Boolean(fieldErrors.apellido),
              )}
            />
            {fieldErrors.apellido && (
              <p id="odo-apellido-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.apellido}
              </p>
            )}
          </div>
        </div>

        {/* Fila 2: Matrícula y Teléfono */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="odo-matricula"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Matrícula *
            </label>
            <input
              id="odo-matricula"
              type="text"
              required
              value={form.matricula}
              onChange={(e) => setForm((f) => ({ ...f, matricula: e.target.value }))}
              placeholder="Ej.: MN 45678"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="odo-telefono"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Teléfono
            </label>
            <input
              id="odo-telefono"
              type="text"
              value={form.telefono}
              onChange={(e) => handleFieldChange('telefono', e.target.value)}
              placeholder="Ej.: +54 9 380 462 0158"
              aria-invalid={Boolean(fieldErrors.telefono)}
              aria-describedby={
                fieldErrors.telefono ? 'odo-telefono-error' : undefined
              }
              className={getFieldInputClass(
                INPUT_BASE_CLASS,
                Boolean(fieldErrors.telefono),
              )}
            />
            {fieldErrors.telefono && (
              <p id="odo-telefono-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.telefono}
              </p>
            )}
          </div>
        </div>

        {/* Campo Especialidad */}
        <div>
          <label
            htmlFor="odo-especialidad"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Especialidad
          </label>
          <input
            id="odo-especialidad"
            type="text"
            value={form.especialidad}
            onChange={(e) => handleFieldChange('especialidad', e.target.value)}
            placeholder="Ej.: Ortodoncia, Endodoncia, Implantología"
            aria-invalid={Boolean(fieldErrors.especialidad)}
            aria-describedby={
              fieldErrors.especialidad ? 'odo-especialidad-error' : undefined
            }
            className={getFieldInputClass(
              INPUT_BASE_CLASS,
              Boolean(fieldErrors.especialidad),
            )}
          />
          {fieldErrors.especialidad && (
            <p id="odo-especialidad-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.especialidad}
            </p>
          )}
        </div>

        {/* Selector de Sucursal */}
        <div>
          <label
            htmlFor="odo-sucursal"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Sucursal{sucursales.length > 0 ? ' *' : ''}
          </label>
          <select
            id="odo-sucursal"
            required={sucursales.length > 0}
            value={form.sucursal_id}
            onChange={(e) => setForm((f) => ({ ...f, sucursal_id: e.target.value }))}
            disabled={loadingSucursales}
            className={`${INPUT_CLASS} cursor-pointer disabled:bg-slate-50 dark:disabled:bg-slate-800/50`}
          >
            <option value="">
              {loadingSucursales
                ? 'Cargando sucursales...'
                : sucursales.length === 0
                  ? 'No hay sucursales cargadas'
                  : 'Seleccioná una sucursal'}
            </option>
            {sucursales.map((suc) => (
              <option key={suc.id} value={suc.id}>
                {suc.nombre}
                {!suc.activa ? ' (Inactiva)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Checkbox de estado activo */}
        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.activo}
            onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 accent-[#1E3A5F] text-[#1E3A5F] focus:ring-[#1E3A5F] dark:border-slate-600 dark:bg-slate-800 dark:accent-sky-400"
          />
          <span>Odontólogo activo</span>
        </label>
      </CatalogoModal>

      {/* Modal rojo de confirmación antes de eliminar */}
      <CatalogoConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar odontólogo"
        description={`¿Querés eliminar a "${
          deleteTarget ? `${deleteTarget.apellido}, ${deleteTarget.nombre}` : ''
        }"? Esta acción no se puede deshacer.`}
        loading={deleting}
        error={deleteError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}