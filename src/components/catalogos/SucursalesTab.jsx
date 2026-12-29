// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useCallback, useEffect, useMemo, useState } from 'react' // Hooks de React para estado, efectos y filtrado memorizado
import { Building2, Loader2, Pencil, Power, Trash2 } from 'lucide-react' // Íconos de sucursal, carga, editar, activar/desactivar y eliminar
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import CatalogoToolbar from './CatalogoToolbar' // Barra superior con buscador, actualizar y botón Nuevo
import CatalogoModal from './CatalogoModal' // Modal reutilizable de alta/edición
import CatalogoConfirmModal from './CatalogoConfirmModal' // Modal reutilizable de confirmación de borrado
import EstadoBadge from './EstadoBadge' // Etiqueta visual Activa / Inactiva
import ErrorAlert from './ErrorAlert' // Banner para mostrar errores de Supabase
import { formatSupabaseError } from './utils' // Formatea errores exactos devueltos por Supabase
import {
  getFieldInputClass, // Devuelve las clases del input según tenga error o no
  validarSoloTexto, // Valida que el nombre contenga solo letras
  validarTelefono, // Valida que el teléfono contenga solo números y separadores válidos
} from '../../utils/validaciones'

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const EMPTY_FORM = {
  nombre: '',
  direccion: '',
  telefono: '',
  activa: true,
} // Valores iniciales del formulario al crear una sucursal nueva

const INPUT_BASE_CLASS =
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500' // Clases base compartidas por los campos de texto

const INPUT_CLASS = getFieldInputClass(INPUT_BASE_CLASS, false) // Clases de input en estado normal (sin error)

// Valida nombre y teléfono del formulario antes de enviar datos a Supabase.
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

// Pestaña de gestión CRUD para las sedes (tabla sucursales).
export default function SucursalesTab() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const [items, setItems] = useState([]) // Lista de sucursales traídas desde Supabase
  const [loading, setLoading] = useState(true) // Controla el spinner de carga inicial o recarga
  const [error, setError] = useState(null) // Mensaje de error general de la tabla
  const [search, setSearch] = useState('') // Texto escrito en el buscador rápido

  const [modalOpen, setModalOpen] = useState(false) // Indica si el modal de alta/edición está abierto
  const [editingItem, setEditingItem] = useState(null) // Sucursal en edición (null si es alta nueva)
  const [form, setForm] = useState(EMPTY_FORM) // Valores actuales de los campos del formulario
  const [fieldErrors, setFieldErrors] = useState({}) // Errores de validación por campo
  const [saving, setSaving] = useState(false) // Bloquea el botón mientras guarda en Supabase
  const [modalError, setModalError] = useState(null) // Error de Supabase mostrado dentro del modal

  const [togglingId, setTogglingId] = useState(null) // Id de la sucursal cuyo estado se está cambiando

  const [deleteTarget, setDeleteTarget] = useState(null) // Sucursal elegida para eliminar en el modal de confirmación
  const [deleting, setDeleting] = useState(false) // Indica si se está ejecutando el DELETE
  const [deleteError, setDeleteError] = useState(null) // Error mostrado si falla la eliminación

  // Vuelve a pedir la lista de sucursales a Supabase cuando el usuario pulsa Actualizar.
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

  // Carga las sucursales automáticamente al montar la pestaña.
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

  // Filtra las sucursales en memoria por nombre, dirección o teléfono según el buscador.
  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return items
    return items.filter((item) =>
      [item.nombre, item.direccion, item.telefono]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [items, search])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Abre el modal vacío y limpio para registrar una nueva sucursal.
  function openCreateModal() {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setModalError(null)
    setModalOpen(true)
  }

  // Abre el modal precargando los datos de la sucursal que el usuario quiere editar.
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

  // Actualiza el nombre y lo valida en vivo mientras el usuario escribe.
  function handleNombreChange(value) {
    setForm((f) => ({ ...f, nombre: value }))
    setFieldErrors((prev) => ({
      ...prev,
      nombre: validarSoloTexto(value, { requerido: false, etiqueta: 'El nombre' }),
    }))
  }

  // Actualiza el teléfono y lo valida en vivo mientras el usuario escribe.
  function handleTelefonoChange(value) {
    setForm((f) => ({ ...f, telefono: value }))
    setFieldErrors((prev) => ({
      ...prev,
      telefono: validarTelefono(value, { requerido: false }),
    }))
  }

  // Valida el formulario y ejecuta INSERT o UPDATE en Supabase al guardar.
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

  // Activa o desactiva la sucursal cambiando su campo activa en Supabase.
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

  // Guarda la sucursal seleccionada y abre el modal de confirmación para borrarla.
  function openDeleteModal(item) {
    setDeleteTarget(item)
    setDeleteError(null)
  }

  // Elimina la sucursal confirmada en Supabase y actualiza la tabla local.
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

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-4">
      {/* Barra superior con buscador, actualizar y botón Nueva sucursal */}
      <CatalogoToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, dirección o teléfono..."
        newButtonLabel="Nueva sucursal"
        onNew={openCreateModal}
        onRefresh={fetchSucursales}
        loading={loading}
      />

      {/* Alerta de error general si falla una consulta o acción */}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Tabla responsiva de sucursales */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Nombre</th>
                <th className="px-5 py-3.5">Dirección</th>
                <th className="px-5 py-3.5">Teléfono</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {/* Estado de carga, estado vacío o listado de filas */}
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-500 dark:text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1E3A5F] dark:text-sky-400" />
                      <span>Cargando sucursales...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <Building2 className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {search
                        ? 'No se encontraron sucursales con ese criterio'
                        : 'Todavía no hay sucursales registradas'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/60"
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                      {item.nombre}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {item.direccion || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-300">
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
                              ? 'text-slate-500 hover:bg-amber-50 hover:text-amber-700 dark:text-slate-400 dark:hover:bg-amber-500/15 dark:hover:text-amber-400'
                              : 'text-slate-500 hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300'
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
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300"
                          title="Editar sucursal"
                          aria-label="Editar sucursal"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-400"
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
        {/* Pie de tabla con el contador de sucursales visibles */}
        {!loading && filteredItems.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            Mostrando {filteredItems.length} de {items.length}{' '}
            {items.length === 1 ? 'sucursal' : 'sucursales'}
          </div>
        )}
      </div>

      {/* Modal reutilizable para crear o editar una sucursal */}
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
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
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
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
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
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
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

        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.activa}
            onChange={(e) => setForm((f) => ({ ...f, activa: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 accent-[#1E3A5F] text-[#1E3A5F] focus:ring-[#1E3A5F] dark:border-slate-600 dark:bg-slate-800 dark:accent-sky-400"
          />
          <span>Sucursal activa</span>
        </label>
      </CatalogoModal>

      {/* Modal de confirmación antes de eliminar una sucursal */}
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
