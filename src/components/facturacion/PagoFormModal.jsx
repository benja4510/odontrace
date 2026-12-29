// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useMemo, useState } from 'react' // Hooks para estado del formulario y filtrado de turnos
import { supabase } from '../../supabaseClient' // Cliente de Supabase para insertar o actualizar pagos
import CatalogoModal from '../catalogos/CatalogoModal' // Modal reutilizable de alta/edición
import { formatSupabaseError } from '../catalogos/utils' // Formatea errores de Supabase en español legible

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

export const METODOS_PAGO = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'transferencia', label: 'Transferencia' },
  { value: 'debito', label: 'Débito' },
  { value: 'credito', label: 'Crédito' },
  { value: 'obra_social', label: 'Obra Social' },
] // Valores en minúscula sin tildes exigidos por la restricción CHECK con etiqueta legible

const METODOS_PAGO_VALUES = METODOS_PAGO.map((item) => item.value) // Lista de códigos válidos para validar método

export const ESTADOS_PAGO = [
  { value: 'pagado', label: 'Pagado' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'anulado', label: 'Anulado' },
] // Valores en minúscula exigidos por pagos_estado_check con etiqueta legible para el staff

const ESTADOS_PAGO_VALUES = ESTADOS_PAGO.map((item) => item.value) // Lista de códigos válidos para validar estado

// Normaliza un método de pago (minúsculas, sin tildes y guion bajo) para compatibilidad con datos previos.
function normalizeMetodoValue(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
}

const INPUT_BASE_CLASS =
  'h-10 min-w-0 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500' // Clase base compartida para inputs y selects

const INPUT_OK_CLASS =
  'border-slate-200 focus:border-[#1E3A5F] focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/20' // Estilo normal sin error de validación

const INPUT_ERROR_CLASS =
  'border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500' // Estilo visual cuando el campo tiene un error

// Devuelve la fecha local de hoy en formato YYYY-MM-DD para el input date.
function getTodayInputDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Convierte un valor fecha_pago (date o timestamptz) al formato YYYY-MM-DD sin desfase horario.
function toDateInputValue(value) {
  if (!value) return getTodayInputDate()
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return getTodayInputDate()

  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Formatea la etiqueta de un turno para mostrarla en el selector opcional.
function formatTurnoOption(turno) {
  const fecha = turno.fecha_hora ? new Date(turno.fecha_hora) : null
  const fechaTexto =
    fecha && !Number.isNaN(fecha.getTime())
      ? fecha.toLocaleString('es-AR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Sin fecha'
  const tratamiento = turno.tratamientos?.nombre ? ` · ${turno.tratamientos.nombre}` : ''
  const estado = turno.estado ? ` (${turno.estado})` : ''
  return `${fechaTexto}${tratamiento}${estado}`
}

// Arma el estado inicial del formulario según si se está creando o editando un pago.
function buildInitialForm(pago, defaultSucursalId) {
  if (pago) {
    return {
      paciente_id: pago.paciente_id ? String(pago.paciente_id) : '',
      turno_id: pago.turno_id ? String(pago.turno_id) : '',
      sucursal_id: pago.sucursal_id
        ? String(pago.sucursal_id)
        : defaultSucursalId
          ? String(defaultSucursalId)
          : '',
      monto: pago.monto !== null && pago.monto !== undefined ? String(pago.monto) : '',
      metodo_pago: normalizeMetodoValue(pago.metodo_pago) || 'efectivo',
      estado: String(pago.estado || 'pagado').trim().toLowerCase(),
      fecha_pago: toDateInputValue(pago.fecha_pago),
      notas: pago.notas || '',
    }
  }

  return {
    paciente_id: '',
    turno_id: '',
    sucursal_id: defaultSucursalId ? String(defaultSucursalId) : '',
    monto: '',
    metodo_pago: 'efectivo',
    estado: 'pagado',
    fecha_pago: getTodayInputDate(),
    notas: '',
  }
}

// Valida todos los campos obligatorios del formulario de pago y devuelve errores por campo.
function validateForm(values) {
  const errors = {} // Diccionario con mensajes de error en español por nombre de campo

  if (!values.paciente_id) {
    errors.paciente_id = 'Seleccioná un paciente.'
  }

  if (!values.sucursal_id) {
    errors.sucursal_id = 'Seleccioná una sucursal.'
  }

  const montoNumerico = Number(values.monto)
  if (!String(values.monto).trim()) {
    errors.monto = 'Ingresá un monto.'
  } else if (Number.isNaN(montoNumerico) || montoNumerico <= 0) {
    errors.monto = 'El monto debe ser un número mayor a 0.'
  }

  if (!METODOS_PAGO_VALUES.includes(values.metodo_pago)) {
    errors.metodo_pago = 'Seleccioná un método de pago válido.'
  }

  if (!ESTADOS_PAGO_VALUES.includes(values.estado)) {
    errors.estado = 'Seleccioná un estado válido.'
  }

  if (!values.fecha_pago) {
    errors.fecha_pago = 'Indicá la fecha de pago.'
  }

  return errors
}

// Modal reutilizable para registrar o editar un pago en la tabla `pagos`.
export default function PagoFormModal({
  open,
  pago,
  defaultSucursalId,
  pacientes = [],
  turnos = [],
  sucursales = [],
  onClose,
  onSaved,
}) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const isEditing = Boolean(pago?.id) // Indica si estamos editando un registro existente
  const [form, setForm] = useState(() => buildInitialForm(pago, defaultSucursalId)) // Valores actuales del formulario
  const [fieldErrors, setFieldErrors] = useState({}) // Errores de validación mostrados bajo cada campo
  const [saving, setSaving] = useState(false) // Bloquea botones mientras se guarda en Supabase
  const [error, setError] = useState('') // Error general devuelto por Supabase o RLS

  // Filtra los turnos disponibles mostrando únicamente los del paciente elegido.
  const turnosDelPaciente = useMemo(() => {
    if (!form.paciente_id) return []
    const pacienteId = Number(form.paciente_id)
    return turnos.filter((turno) => Number(turno.paciente_id) === pacienteId)
  }, [turnos, form.paciente_id])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Actualiza un campo, limpia su error en vivo y resetea turno_id si cambia el paciente.
  function handleChange(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'paciente_id' ? { turno_id: '' } : {}),
    }))

    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })

    if (error) setError('')
  }

  // Valida en vivo el monto apenas cambia para ofrecer retroalimentación inmediata.
  function handleMontoChange(value) {
    setForm((prev) => ({ ...prev, monto: value }))
    if (error) setError('')

    setFieldErrors((prev) => {
      const next = { ...prev }
      const num = Number(value)
      if (!String(value).trim()) {
        next.monto = 'Ingresá un monto.'
      } else if (Number.isNaN(num) || num <= 0) {
        next.monto = 'El monto debe ser un número mayor a 0.'
      } else {
        delete next.monto
      }
      return next
    })
  }

  // Valida y guarda el pago en Supabase (INSERT o UPDATE) encadenando .select() para detectar bloqueos RLS.
  async function handleSubmit(e) {
    e.preventDefault()

    const validationErrors = validateForm(form)
    setFieldErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    const payload = {
      paciente_id: Number(form.paciente_id),
      turno_id: form.turno_id ? Number(form.turno_id) : null,
      sucursal_id: Number(form.sucursal_id),
      monto: Number(form.monto),
      metodo_pago: normalizeMetodoValue(form.metodo_pago),
      estado: String(form.estado).trim().toLowerCase(),
      fecha_pago: form.fecha_pago,
      notas: form.notas.trim() || null,
    }

    setSaving(true)
    setError('')

    const selectFields = `
      id,
      paciente_id,
      turno_id,
      sucursal_id,
      monto,
      metodo_pago,
      estado,
      fecha_pago,
      notas,
      pacientes(id, nombre, apellido, dni),
      sucursales(id, nombre),
      turnos(id, fecha_hora, estado, tratamientos(nombre))
    `

    const query = isEditing
      ? supabase.from('pagos').update(payload).eq('id', pago.id).select(selectFields)
      : supabase.from('pagos').insert(payload).select(selectFields)

    const { data, error: supabaseError } = await query
    setSaving(false)

    if (supabaseError) {
      setError(formatSupabaseError(supabaseError))
      return
    }

    if (!data || data.length === 0) {
      setError(
        'No se pudo confirmar el guardado del pago. Verificá los permisos de Supabase (RLS).',
      )
      return
    }

    onSaved(data[0], isEditing)
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <CatalogoModal
      open={open}
      title={isEditing ? 'Editar pago' : 'Registrar pago'}
      subtitle={
        isEditing
          ? 'Actualizá los datos del movimiento seleccionado.'
          : 'Cargá un nuevo ingreso o movimiento de caja.'
      }
      submitLabel={isEditing ? 'Guardar cambios' : 'Registrar pago'}
      saving={saving}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      {/* Paciente (obligatorio) */}
      <div>
        <label
          htmlFor="pago-paciente"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Paciente <span className="text-red-500">*</span>
        </label>
        <select
          id="pago-paciente"
          value={form.paciente_id}
          onChange={(e) => handleChange('paciente_id', e.target.value)}
          disabled={saving}
          className={`${INPUT_BASE_CLASS} ${
            fieldErrors.paciente_id ? INPUT_ERROR_CLASS : INPUT_OK_CLASS
          }`}
        >
          <option value="">Seleccionar paciente...</option>
          {pacientes.map((paciente) => (
            <option key={paciente.id} value={paciente.id}>
              {paciente.apellido}, {paciente.nombre}
              {paciente.dni ? ` (DNI ${paciente.dni})` : ''}
            </option>
          ))}
        </select>
        {fieldErrors.paciente_id && (
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
            {fieldErrors.paciente_id}
          </p>
        )}
      </div>

      {/* Turno asociado (opcional, filtrado por el paciente elegido) */}
      <div>
        <label
          htmlFor="pago-turno"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Turno asociado <span className="text-xs font-normal text-slate-400">(opcional)</span>
        </label>
        <select
          id="pago-turno"
          value={form.turno_id}
          onChange={(e) => handleChange('turno_id', e.target.value)}
          disabled={saving || !form.paciente_id}
          className={`${INPUT_BASE_CLASS} ${INPUT_OK_CLASS} disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-500`}
        >
          <option value="">
            {!form.paciente_id
              ? 'Primero elegí un paciente'
              : turnosDelPaciente.length === 0
                ? 'Sin turnos registrados para este paciente'
                : 'Sin vincular a un turno'}
          </option>
          {turnosDelPaciente.map((turno) => (
            <option key={turno.id} value={turno.id}>
              {formatTurnoOption(turno)}
            </option>
          ))}
        </select>
      </div>

      {/* Sucursal y Fecha de pago */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="pago-sucursal"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Sucursal <span className="text-red-500">*</span>
          </label>
          <select
            id="pago-sucursal"
            value={form.sucursal_id}
            onChange={(e) => handleChange('sucursal_id', e.target.value)}
            disabled={saving}
            className={`${INPUT_BASE_CLASS} ${
              fieldErrors.sucursal_id ? INPUT_ERROR_CLASS : INPUT_OK_CLASS
            }`}
          >
            <option value="">Seleccionar sucursal...</option>
            {sucursales.map((sucursal) => (
              <option key={sucursal.id} value={sucursal.id}>
                {sucursal.nombre}
              </option>
            ))}
          </select>
          {fieldErrors.sucursal_id && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.sucursal_id}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <label
            htmlFor="pago-fecha"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Fecha de pago <span className="text-red-500">*</span>
          </label>
          <input
            id="pago-fecha"
            type="date"
            value={form.fecha_pago}
            onChange={(e) => handleChange('fecha_pago', e.target.value)}
            disabled={saving}
            className={`${INPUT_BASE_CLASS} ${
              fieldErrors.fecha_pago ? INPUT_ERROR_CLASS : INPUT_OK_CLASS
            }`}
          />
          {fieldErrors.fecha_pago && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.fecha_pago}
            </p>
          )}
        </div>
      </div>

      {/* Monto, Método de pago y Estado */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="min-w-0">
          <label
            htmlFor="pago-monto"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Monto (ARS) <span className="text-red-500">*</span>
          </label>
          <input
            id="pago-monto"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={form.monto}
            onChange={(e) => handleMontoChange(e.target.value)}
            disabled={saving}
            className={`${INPUT_BASE_CLASS} ${
              fieldErrors.monto ? INPUT_ERROR_CLASS : INPUT_OK_CLASS
            }`}
          />
          {fieldErrors.monto && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.monto}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <label
            htmlFor="pago-metodo"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Método <span className="text-red-500">*</span>
          </label>
          <select
            id="pago-metodo"
            value={form.metodo_pago}
            onChange={(e) => handleChange('metodo_pago', e.target.value)}
            disabled={saving}
            className={`${INPUT_BASE_CLASS} ${
              fieldErrors.metodo_pago ? INPUT_ERROR_CLASS : INPUT_OK_CLASS
            }`}
          >
            {METODOS_PAGO.map((metodo) => (
              <option key={metodo.value} value={metodo.value}>
                {metodo.label}
              </option>
            ))}
          </select>
          {fieldErrors.metodo_pago && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.metodo_pago}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <label
            htmlFor="pago-estado"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Estado <span className="text-red-500">*</span>
          </label>
          <select
            id="pago-estado"
            value={form.estado}
            onChange={(e) => handleChange('estado', e.target.value)}
            disabled={saving}
            className={`${INPUT_BASE_CLASS} ${
              fieldErrors.estado ? INPUT_ERROR_CLASS : INPUT_OK_CLASS
            }`}
          >
            {ESTADOS_PAGO.map((estado) => (
              <option key={estado.value} value={estado.value}>
                {estado.label}
              </option>
            ))}
          </select>
          {fieldErrors.estado && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.estado}
            </p>
          )}
        </div>
      </div>

      {/* Notas opcionales */}
      <div>
        <label
          htmlFor="pago-notas"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Notas <span className="text-xs font-normal text-slate-400">(opcional)</span>
        </label>
        <textarea
          id="pago-notas"
          rows={3}
          placeholder="Detalle del comprobante, cuotas, copago de obra social, etc."
          value={form.notas}
          onChange={(e) => handleChange('notas', e.target.value)}
          disabled={saving}
          className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
        />
      </div>
    </CatalogoModal>
  )
}
