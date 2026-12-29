// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useCallback, useEffect, useMemo, useState } from 'react' // Hooks de React para estado, efectos y filtrado memorizado
import { ClipboardList, Loader2, Pencil, Power, Trash2 } from 'lucide-react' // Íconos de tratamientos, carga, editar, estado y eliminar
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import CatalogoToolbar from './CatalogoToolbar' // Barra superior con buscador, actualizar y botón Nuevo
import CatalogoModal from './CatalogoModal' // Modal reutilizable de alta/edición
import CatalogoConfirmModal from './CatalogoConfirmModal' // Modal reutilizable de confirmación de borrado
import EstadoBadge from './EstadoBadge' // Etiqueta visual Activo / Inactivo
import ErrorAlert from './ErrorAlert' // Banner para mostrar errores de Supabase
import { formatARS, formatDuration, formatSupabaseError } from './utils' // Formateadores de moneda ARS, duración y errores
import { getFieldInputClass, validarSoloTexto } from '../../utils/validaciones' // Validación de texto y clases con borde rojo

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const EMPTY_FORM = {
  nombre: '',
  descripcion: '',
  precio: '',
  duracion_minutos: '',
  activo: true,
} // Valores iniciales del formulario al crear un tratamiento nuevo

const INPUT_BASE_CLASS =
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500' // Estilos base compartidos por los inputs

const INPUT_CLASS = getFieldInputClass(INPUT_BASE_CLASS, false) // Clases de input en estado normal (sin error)

// Pestaña de gestión CRUD para las prestaciones clínicas (tabla tratamientos).
export default function TratamientosTab() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const [items, setItems] = useState([]) // Lista de tratamientos traídos desde Supabase
  const [loading, setLoading] = useState(true) // Controla el spinner de carga inicial o recarga
  const [error, setError] = useState(null) // Mensaje de error general de la tabla
  const [search, setSearch] = useState('') // Texto escrito en el buscador rápido

  const [modalOpen, setModalOpen] = useState(false) // Indica si el modal de alta/edición está abierto
  const [editingItem, setEditingItem] = useState(null) // Tratamiento en edición (null si es alta nueva)
  const [form, setForm] = useState(EMPTY_FORM) // Valores actuales del formulario
  const [fieldErrors, setFieldErrors] = useState({}) // Errores de validación por campo
  const [saving, setSaving] = useState(false) // Bloquea el botón mientras guarda en Supabase
  const [modalError, setModalError] = useState(null) // Error de Supabase mostrado dentro del modal

  const [togglingId, setTogglingId] = useState(null) // Id del tratamiento cuyo estado se está cambiando

  const [deleteTarget, setDeleteTarget] = useState(null) // Tratamiento seleccionado para eliminar
  const [deleting, setDeleting] = useState(false) // Indica si se está ejecutando el DELETE
  const [deleteError, setDeleteError] = useState(null) // Error mostrado si falla la eliminación

  // Vuelve a pedir la lista de tratamientos a Supabase cuando el usuario pulsa Actualizar.
  const fetchTratamientos = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: fetchError } = await supabase
      .from('tratamientos')
      .select('id, nombre, descripcion, precio, duracion_minutos, activo')
      .order('nombre', { ascending: true })

    if (fetchError) {
      setError(formatSupabaseError(fetchError))
    } else {
      setItems(data ?? [])
    }
    setLoading(false)
  }, [])

  // Carga los tratamientos automáticamente al montar la pestaña.
  useEffect(() => {
    let active = true
    supabase
      .from('tratamientos')
      .select('id, nombre, descripcion, precio, duracion_minutos, activo')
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
    return () => {
      active = false
    }
  }, [])

  // Filtra los tratamientos en memoria por nombre o descripción según el buscador.
  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return items
    return items.filter((item) =>
      [item.nombre, item.descripcion]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [items, search])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Abre el modal vacío y limpio para registrar un nuevo tratamiento.
  function openCreateModal() {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setModalError(null)
    setModalOpen(true)
  }

  // Abre el modal precargando los datos del tratamiento seleccionado.
  function openEditModal(item) {
    setEditingItem(item)
    setForm({
      nombre: item.nombre ?? '',
      descripcion: item.descripcion ?? '',
      precio: item.precio != null ? String(item.precio) : '',
      duracion_minutos:
        item.duracion_minutos != null ? String(item.duracion_minutos) : '',
      activo: Boolean(item.activo),
    })
    setFieldErrors({})
    setModalError(null)
    setModalOpen(true)
  }

  // Actualiza el nombre y lo valida en vivo mientras el usuario escribe.
  function handleNombreChange(value) {
    setForm((f) => ({ ...f, nombre: value }))
    setFieldErrors((prev) => ({
      ...prev,
      nombre: validarSoloTexto(value, { requerido: false, etiqueta: 'El nombre' }),
    }))
  }

  // Valida nombre, precio y duración antes de ejecutar INSERT o UPDATE en Supabase.
  async function handleSubmit(e) {
    e.preventDefault()
    const nombreError = validarSoloTexto(form.nombre, {
      requerido: true,
      etiqueta: 'El nombre',
    })
    if (nombreError) {
      setFieldErrors({ nombre: nombreError })
      setModalError(null)
      return
    }

    const nombre = form.nombre.trim()
    setFieldErrors({})

    const precioValue = form.precio === '' ? 0 : Number(form.precio)
    if (Number.isNaN(precioValue) || precioValue < 0) {
      setModalError('Ingresá un precio válido mayor o igual a 0.')
      return
    }

    const duracionValue =
      form.duracion_minutos === '' ? null : parseInt(form.duracion_minutos, 10)
    if (
      duracionValue !== null &&
      (Number.isNaN(duracionValue) || duracionValue <= 0)
    ) {
      setModalError('Ingresá una duración válida en minutos (mayor a 0).')
      return
    }

    setSaving(true)
    setModalError(null)

    const payload = {
      nombre,
      descripcion: form.descripcion.trim() || null,
      precio: precioValue,
      duracion_minutos: duracionValue,
      activo: form.activo,
    }

    const query = editingItem
      ? supabase
          .from('tratamientos')
          .update(payload)
          .eq('id', editingItem.id)
          .select('id, nombre, descripcion, precio, duracion_minutos, activo')
      : supabase
          .from('tratamientos')
          .insert([payload])
          .select('id, nombre, descripcion, precio, duracion_minutos, activo')

    const { data, error: saveError } = await query

    if (saveError) {
      setModalError(formatSupabaseError(saveError))
      setSaving(false)
      return
    }

    if (!data || data.length === 0) {
      setModalError(
        'No se pudo guardar el tratamiento. Verificá que el registro exista y que tengas permisos (RLS) en Supabase.',
      )
      setSaving(false)
      return
    }

    const saved = data[0]
    setItems((prev) => {
      const next = editingItem
        ? prev.map((row) => (row.id === saved.id ? saved : row))
        : [...prev, saved]
      return next.sort((a, b) => (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es'))
    })

    setSaving(false)
    setModalOpen(false)
  }

  // Activa o desactiva el tratamiento cambiando su campo activo en Supabase.
  async function handleToggleActivo(item) {
    setTogglingId(item.id)
    setError(null)

    const { data, error: toggleError } = await supabase
      .from('tratamientos')
      .update({ activo: !item.activo })
      .eq('id', item.id)
      .select('id, nombre, descripcion, precio, duracion_minutos, activo')

    if (toggleError) {
      setError(formatSupabaseError(toggleError))
    } else if (!data || data.length === 0) {
      setError(
        'No se pudo cambiar el estado del tratamiento. Verificá los permisos (RLS) en Supabase.',
      )
    } else {
      const updated = data[0]
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
    }

    setTogglingId(null)
  }

  // Guarda el tratamiento seleccionado y abre el modal de confirmación para borrarlo.
  function openDeleteModal(item) {
    setDeleteTarget(item)
    setDeleteError(null)
  }

  // Elimina el tratamiento confirmado en Supabase y actualiza la tabla local.
  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)

    const { data, error: delError } = await supabase
      .from('tratamientos')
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

    setItems((prev) => prev.filter((row) => row.id !== deleteTarget.id))
    setDeleting(false)
    setDeleteTarget(null)
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-4">
      {/* Barra superior con buscador, actualizar y botón Nuevo tratamiento */}
      <CatalogoToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre o descripción..."
        newButtonLabel="Nuevo tratamiento"
        onNew={openCreateModal}
        onRefresh={fetchTratamientos}
        loading={loading}
      />

      {/* Alerta de error general si falla una consulta o acción */}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Tabla responsiva de tratamientos */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Nombre</th>
                <th className="px-5 py-3.5">Descripción</th>
                <th className="px-5 py-3.5 text-right">Precio</th>
                <th className="px-5 py-3.5 text-right">Duración</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {/* Estado de carga, estado vacío o listado de filas */}
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500 dark:text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1E3A5F] dark:text-sky-400" />
                      <span>Cargando tratamientos...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <ClipboardList className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {search
                        ? 'No se encontraron tratamientos con ese criterio'
                        : 'Todavía no hay tratamientos registrados'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {search
                        ? 'Probá con otro término o limpiá el buscador.'
                        : 'Hacé clic en "Nuevo tratamiento" para cargar el primero.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/60"
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                      {item.nombre}
                    </td>
                    <td className="max-w-xs truncate px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {item.descripcion || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium tabular-nums text-slate-900 dark:text-slate-100">
                      {formatARS(item.precio)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                      {formatDuration(item.duracion_minutos)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <EstadoBadge activo={Boolean(item.activo)} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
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
                            item.activo
                              ? 'Desactivar tratamiento'
                              : 'Activar tratamiento'
                          }
                          aria-label={
                            item.activo
                              ? 'Desactivar tratamiento'
                              : 'Activar tratamiento'
                          }
                        >
                          {togglingId === item.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Power className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300"
                          title="Editar tratamiento"
                          aria-label="Editar tratamiento"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                          title="Eliminar tratamiento"
                          aria-label="Eliminar tratamiento"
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
        {/* Pie de tabla con el contador de tratamientos visibles */}
        {!loading && filteredItems.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            Mostrando {filteredItems.length} de {items.length}{' '}
            {items.length === 1 ? 'tratamiento' : 'tratamientos'}
          </div>
        )}
      </div>

      {/* Modal reutilizable para crear o editar un tratamiento */}
      <CatalogoModal
        open={modalOpen}
        title={editingItem ? 'Editar tratamiento' : 'Nuevo tratamiento'}
        subtitle={
          editingItem
            ? 'Actualizá los datos y aranceles del tratamiento.'
            : 'Cargá una nueva prestación al catálogo clínico.'
        }
        submitLabel={editingItem ? 'Guardar cambios' : 'Crear tratamiento'}
        saving={saving}
        error={modalError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      >
        <div>
          <label
            htmlFor="trat-nombre"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Nombre *
          </label>
          <input
            id="trat-nombre"
            type="text"
            required
            value={form.nombre}
            onChange={(e) => handleNombreChange(e.target.value)}
            placeholder="Ej.: Limpieza dental con ultrasonido"
            aria-invalid={Boolean(fieldErrors.nombre)}
            aria-describedby={fieldErrors.nombre ? 'trat-nombre-error' : undefined}
            className={getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.nombre))}
          />
          {fieldErrors.nombre && (
            <p id="trat-nombre-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.nombre}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="trat-descripcion"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Descripción
          </label>
          <textarea
            id="trat-descripcion"
            rows={3}
            value={form.descripcion}
            onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
            placeholder="Detalle breve del procedimiento..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="trat-precio"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Precio *
            </label>
            <input
              id="trat-precio"
              type="number"
              required
              min="0"
              step="0.01"
              value={form.precio}
              onChange={(e) => setForm((f) => ({ ...f, precio: e.target.value }))}
              placeholder="Ej.: 25000"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="trat-duracion"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Duración (minutos) *
            </label>
            <input
              id="trat-duracion"
              type="number"
              required
              min="1"
              step="1"
              value={form.duracion_minutos}
              onChange={(e) =>
                setForm((f) => ({ ...f, duracion_minutos: e.target.value }))
              }
              placeholder="Ej.: 30"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.activo}
            onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 accent-[#1E3A5F] text-[#1E3A5F] focus:ring-[#1E3A5F] dark:border-slate-600 dark:bg-slate-800 dark:accent-sky-400"
          />
          <span>Tratamiento activo</span>
        </label>
      </CatalogoModal>

      {/* Modal de confirmación antes de eliminar un tratamiento */}
      <CatalogoConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar tratamiento"
        description={`¿Querés eliminar "${deleteTarget?.nombre ?? ''}"? Esta acción no se puede deshacer.`}
        loading={deleting}
        error={deleteError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
