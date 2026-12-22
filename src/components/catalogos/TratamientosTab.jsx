import { useCallback, useEffect, useMemo, useState } from 'react'
import { ClipboardList, Loader2, Pencil, Power, Trash2 } from 'lucide-react'
import { supabase } from '../../supabaseClient'
import CatalogoToolbar from './CatalogoToolbar'
import CatalogoModal from './CatalogoModal'
import CatalogoConfirmModal from './CatalogoConfirmModal'
import EstadoBadge from './EstadoBadge'
import ErrorAlert from './ErrorAlert'
import { formatARS, formatDuration, formatSupabaseError } from './utils'
import { getFieldInputClass, validarSoloTexto } from '../../utils/validaciones'

const EMPTY_FORM = {
  nombre: '',
  descripcion: '',
  precio: '',
  duracion_minutos: '',
  activo: true,
}

const INPUT_BASE_CLASS =
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:ring-2'

const INPUT_CLASS = getFieldInputClass(INPUT_BASE_CLASS, false)

export default function TratamientosTab() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState(null)

  const [togglingId, setTogglingId] = useState(null)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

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

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return items
    return items.filter((item) =>
      [item.nombre, item.descripcion]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [items, search])

  function openCreateModal() {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setModalError(null)
    setModalOpen(true)
  }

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

  function handleNombreChange(value) {
    setForm((f) => ({ ...f, nombre: value }))
    setFieldErrors((prev) => ({
      ...prev,
      nombre: validarSoloTexto(value, { requerido: false, etiqueta: 'El nombre' }),
    }))
  }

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

  function openDeleteModal(item) {
    setDeleteTarget(item)
    setDeleteError(null)
  }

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

  return (
    <div className="space-y-4">
      <CatalogoToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre o descripción..."
        newButtonLabel="Nuevo tratamiento"
        onNew={openCreateModal}
        onRefresh={fetchTratamientos}
        loading={loading}
      />

      <ErrorAlert message={error} onClose={() => setError(null)} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Nombre</th>
                <th className="px-5 py-3.5">Descripción</th>
                <th className="px-5 py-3.5 text-right">Precio</th>
                <th className="px-5 py-3.5 text-right">Duración</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                      <span>Cargando tratamientos...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <ClipboardList className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    <p className="text-sm font-medium text-slate-700">
                      {search
                        ? 'No se encontraron tratamientos con ese criterio'
                        : 'Todavía no hay tratamientos registrados'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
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
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {item.nombre}
                    </td>
                    <td className="max-w-xs truncate px-5 py-3.5 text-slate-600">
                      {item.descripcion || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium tabular-nums text-slate-900">
                      {formatARS(item.precio)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right tabular-nums text-slate-600">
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
                              ? 'text-slate-500 hover:bg-amber-50 hover:text-amber-700'
                              : 'text-slate-500 hover:bg-teal-50 hover:text-teal-700'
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
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-teal-50 hover:text-teal-700"
                          title="Editar tratamiento"
                          aria-label="Editar tratamiento"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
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
        {!loading && filteredItems.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500">
            Mostrando {filteredItems.length} de {items.length}{' '}
            {items.length === 1 ? 'tratamiento' : 'tratamientos'}
          </div>
        )}
      </div>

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
            className="mb-1.5 block text-sm font-medium text-slate-700"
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
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Descripción
          </label>
          <textarea
            id="trat-descripcion"
            rows={3}
            value={form.descripcion}
            onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
            placeholder="Detalle breve del procedimiento..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="trat-precio"
              className="mb-1.5 block text-sm font-medium text-slate-700"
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
              className="mb-1.5 block text-sm font-medium text-slate-700"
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

        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.activo}
            onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
          />
          <span>Tratamiento activo</span>
        </label>
      </CatalogoModal>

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
