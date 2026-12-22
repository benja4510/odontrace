import { useCallback, useEffect, useMemo, useState } from 'react'
import { Building2, Loader2, Pencil, Power, Trash2 } from 'lucide-react'
import { supabase } from '../../supabaseClient'
import CatalogoToolbar from './CatalogoToolbar'
import CatalogoModal from './CatalogoModal'
import CatalogoConfirmModal from './CatalogoConfirmModal'
import EstadoBadge from './EstadoBadge'
import ErrorAlert from './ErrorAlert'
import { formatSupabaseError } from './utils'
import {
  getFieldInputClass,
  validarSoloTexto,
  validarTelefono,
} from '../../utils/validaciones'

const EMPTY_FORM = {
  nombre: '',
  direccion: '',
  telefono: '',
  activa: true,
}

const INPUT_BASE_CLASS =
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:ring-2'

const INPUT_CLASS = getFieldInputClass(INPUT_BASE_CLASS, false)

function validateSucursalForm(form, { checkRequired = true } = {}) {
  const errors = {}
  const nombreError = validarSoloTexto(form.nombre, {
    requerido: checkRequired,
    etiqueta: 'El nombre',
  })
  if (nombreError) errors.nombre = nombreError

  const telefonoError = validarTelefono(form.telefono, { requerido: false })
  if (telefonoError) errors.telefono = telefonoError

  return errors
}

export default function SucursalesTab() {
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

  const fetchSucursales = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: fetchError } = await supabase
      .from('sucursales')
      .select('id, nombre, direccion, telefono, activa')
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
      .from('sucursales')
      .select('id, nombre, direccion, telefono, activa')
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
      [item.nombre, item.direccion, item.telefono]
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
      direccion: item.direccion ?? '',
      telefono: item.telefono ?? '',
      activa: Boolean(item.activa),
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

  function handleTelefonoChange(value) {
    setForm((f) => ({ ...f, telefono: value }))
    setFieldErrors((prev) => ({
      ...prev,
      telefono: validarTelefono(value, { requerido: false }),
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const validationErrors = validateSucursalForm(form, { checkRequired: true })
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      setModalError(null)
      return
    }

    const nombre = form.nombre.trim()
    setFieldErrors({})
    setSaving(true)
    setModalError(null)

    const payload = {
      nombre,
      direccion: form.direccion.trim() || null,
      telefono: form.telefono.trim() || null,
      activa: form.activa,
    }

    const query = editingItem
      ? supabase
          .from('sucursales')
          .update(payload)
          .eq('id', editingItem.id)
          .select('id, nombre, direccion, telefono, activa')
      : supabase
          .from('sucursales')
          .insert([payload])
          .select('id, nombre, direccion, telefono, activa')

    const { data, error: saveError } = await query

    if (saveError) {
      setModalError(formatSupabaseError(saveError))
      setSaving(false)
      return
    }

    if (!data || data.length === 0) {
      setModalError(
        'No se pudo guardar la sucursal. Verificá que el registro exista y que tengas permisos (RLS) en Supabase.',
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

  async function handleToggleActiva(item) {
    setTogglingId(item.id)
    setError(null)

    const { data, error: toggleError } = await supabase
      .from('sucursales')
      .update({ activa: !item.activa })
      .eq('id', item.id)
      .select('id, nombre, direccion, telefono, activa')

    if (toggleError) {
      setError(formatSupabaseError(toggleError))
    } else if (!data || data.length === 0) {
      setError(
        'No se pudo cambiar el estado de la sucursal. Verificá los permisos (RLS) en Supabase.',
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
      .from('sucursales')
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
        searchPlaceholder="Buscar por nombre, dirección o teléfono..."
        newButtonLabel="Nueva sucursal"
        onNew={openCreateModal}
        onRefresh={fetchSucursales}
        loading={loading}
      />

      <ErrorAlert message={error} onClose={() => setError(null)} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Nombre</th>
                <th className="px-5 py-3.5">Dirección</th>
                <th className="px-5 py-3.5">Teléfono</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                      <span>Cargando sucursales...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <Building2 className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    <p className="text-sm font-medium text-slate-700">
                      {search
                        ? 'No se encontraron sucursales con ese criterio'
                        : 'Todavía no hay sucursales registradas'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {search
                        ? 'Probá con otro término o limpiá el buscador.'
                        : 'Hacé clic en "Nueva sucursal" para cargar la primera.'}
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
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.direccion || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {item.telefono || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <EstadoBadge
                        activo={Boolean(item.activa)}
                        labels={{ true: 'Activa', false: 'Inactiva' }}
                      />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleActiva(item)}
                          disabled={togglingId === item.id}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-50 ${
                            item.activa
                              ? 'text-slate-500 hover:bg-amber-50 hover:text-amber-700'
                              : 'text-slate-500 hover:bg-teal-50 hover:text-teal-700'
                          }`}
                          title={item.activa ? 'Desactivar sucursal' : 'Activar sucursal'}
                          aria-label={item.activa ? 'Desactivar sucursal' : 'Activar sucursal'}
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
                          title="Editar sucursal"
                          aria-label="Editar sucursal"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                          title="Eliminar sucursal"
                          aria-label="Eliminar sucursal"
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
            {items.length === 1 ? 'sucursal' : 'sucursales'}
          </div>
        )}
      </div>

      <CatalogoModal
        open={modalOpen}
        title={editingItem ? 'Editar sucursal' : 'Nueva sucursal'}
        subtitle={
          editingItem
            ? 'Modificá los datos de la sede seleccionada.'
            : 'Completá los datos para registrar una nueva sede.'
        }
        submitLabel={editingItem ? 'Guardar cambios' : 'Crear sucursal'}
        saving={saving}
        error={modalError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      >
        <div>
          <label
            htmlFor="sucursal-nombre"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Nombre *
          </label>
          <input
            id="sucursal-nombre"
            type="text"
            required
            value={form.nombre}
            onChange={(e) => handleNombreChange(e.target.value)}
            placeholder="Ej.: Sede Bazán y Bustos"
            aria-invalid={Boolean(fieldErrors.nombre)}
            aria-describedby={fieldErrors.nombre ? 'sucursal-nombre-error' : undefined}
            className={getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.nombre))}
          />
          {fieldErrors.nombre && (
            <p id="sucursal-nombre-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.nombre}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="sucursal-direccion"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Dirección
          </label>
          <input
            id="sucursal-direccion"
            type="text"
            value={form.direccion}
            onChange={(e) => setForm((f) => ({ ...f, direccion: e.target.value }))}
            placeholder="Ej.: Av. Ángel Vicente Peñaloza 505"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="sucursal-telefono"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Teléfono
          </label>
          <input
            id="sucursal-telefono"
            type="text"
            value={form.telefono}
            onChange={(e) => handleTelefonoChange(e.target.value)}
            placeholder="Ej.: +54 9 380 462 0158"
            aria-invalid={Boolean(fieldErrors.telefono)}
            aria-describedby={
              fieldErrors.telefono ? 'sucursal-telefono-error' : undefined
            }
            className={getFieldInputClass(
              INPUT_BASE_CLASS,
              Boolean(fieldErrors.telefono),
            )}
          />
          {fieldErrors.telefono && (
            <p id="sucursal-telefono-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.telefono}
            </p>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.activa}
            onChange={(e) => setForm((f) => ({ ...f, activa: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
          />
          <span>Sucursal activa</span>
        </label>
      </CatalogoModal>

      <CatalogoConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar sucursal"
        description={`¿Querés eliminar "${deleteTarget?.nombre ?? ''}"? Esta acción no se puede deshacer.`}
        loading={deleting}
        error={deleteError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
