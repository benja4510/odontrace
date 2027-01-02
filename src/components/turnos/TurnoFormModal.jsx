// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect, useMemo, useState } from 'react' // Hooks de React para cargar consultorios, manejar el formulario y agrupar listas
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import CatalogoModal from '../catalogos/CatalogoModal' // Modal reutilizable de alta/edición
import { formatARS, formatDuration, formatSupabaseError } from '../catalogos/utils' // Formateadores de moneda, duración y errores
import { getFieldInputClass } from '../../utils/validaciones' // Helper para aplicar borde rojo cuando hay error
import {
  SELECT_TURNOS, // Consulta relacional usada en INSERT y UPDATE
  TURNOS_ESTADOS, // Lista de estados permitidos del turno ({ value, label })
  normalizeEstadoTurno, // Normaliza estados a minúsculas para comparar y guardar
  toDateTimeLocalValue, // Convierte timestamptz ISO/UTC a hora local para datetime-local
} from './constants'

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const INPUT_BASE_CLASS =
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500' // Clases base compartidas por los controles

const INPUT_CLASS = getFieldInputClass(INPUT_BASE_CLASS, false) // Clases de input en estado normal (sin error)

// Franjas horarias permitidas (inicio inclusivo, fin exclusivo en minutos desde las 00:00)
const FRANJAS_ATENCION = [
  { label: '09:00 a 13:00', inicio: 9 * 60, fin: 13 * 60 },
  { label: '16:00 a 21:00', inicio: 16 * 60, fin: 21 * 60 },
]

function validarHorarioAtencion(fechaHoraValue) {
  const parsedDate = new Date(fechaHoraValue)
  if (Number.isNaN(parsedDate.getTime())) {
    return 'Ingresá una fecha y hora válidas.'
  }

  const minutos = parsedDate.getHours() * 60 + parsedDate.getMinutes()
  const dentroDeFranja = FRANJAS_ATENCION.some(
    (franja) => minutos >= franja.inicio && minutos < franja.fin,
  )

  if (!dentroDeFranja) {
    return 'Horario fuera de atención: solo se permiten turnos de 09:00 a 13:00 y de 16:00 a 21:00.'
  }

  return ''
}

// Genera los valores iniciales del formulario al crear un turno nuevo o al editar uno existente.
function buildInitialForm(turno, defaultSucursalId) {
  if (!turno) {
    return {
      paciente_id: '',
      sucursal_id: defaultSucursalId ? String(defaultSucursalId) : '',
      consultorio_id: '',
      odontologo_id: '',
      tratamiento_id: '',
      fecha_hora: '',
      estado: 'pendiente',
      observaciones: '',
    }
  }

  return {
    paciente_id: turno.paciente_id != null ? String(turno.paciente_id) : '',
    sucursal_id: turno.sucursal_id != null ? String(turno.sucursal_id) : '',
    consultorio_id: turno.consultorio_id != null ? String(turno.consultorio_id) : '',
    odontologo_id: turno.odontologo_id != null ? String(turno.odontologo_id) : '',
    tratamiento_id: turno.tratamiento_id != null ? String(turno.tratamiento_id) : '',
    fecha_hora: toDateTimeLocalValue(turno.fecha_hora),
    estado: normalizeEstadoTurno(turno.estado),
    observaciones: turno.observaciones ?? '',
  }
}

// Ordena una lista de profesionales poniendo primero los activos y luego alfabéticamente.
function sortOdontologos(list) {
  return [...list].sort((a, b) => {
    if (Boolean(a.activo) !== Boolean(b.activo)) return a.activo ? -1 : 1
    const byApellido = (a.apellido ?? '').localeCompare(b.apellido ?? '', 'es')
    if (byApellido !== 0) return byApellido
    return (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es')
  })
}

// Valida todos los campos obligatorios del turno antes de enviar la petición a Supabase.
function validateTurnoForm(form) {
  const errors = {}

  if (!form.paciente_id) errors.paciente_id = 'Seleccioná un paciente.'
  if (!form.sucursal_id) errors.sucursal_id = 'Seleccioná una sucursal.'
  if (!form.odontologo_id) errors.odontologo_id = 'Seleccioná un odontólogo.'
  if (!form.tratamiento_id) errors.tratamiento_id = 'Seleccioná un tratamiento.'

  if (!form.fecha_hora) {
    errors.fecha_hora = 'Indicá la fecha y hora del turno.'
  } else {
    const errorHorario = validarHorarioAtencion(form.fecha_hora)
    if (errorHorario) {
      errors.fecha_hora = errorHorario
    }
  }

  return errors
}

// Formulario interno del modal; se remonta mediante key cada vez que cambia el turno seleccionado.
function TurnoFormContent({
  turno,
  pacientes,
  sucursales,
  odontologos,
  tratamientos,
  defaultSucursalId,
  onClose,
  onSaved,
}) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const isEditing = Boolean(turno) // true cuando se está modificando un turno existente
  const [form, setForm] = useState(() => buildInitialForm(turno, defaultSucursalId)) // Valores actuales del formulario
  const [consultorios, setConsultorios] = useState([]) // Lista de consultorios cargada desde Supabase
  const [loadingConsultorios, setLoadingConsultorios] = useState(true) // Estado de carga del catálogo de consultorios
  const [fieldErrors, setFieldErrors] = useState({}) // Errores de validación mostrados debajo de cada campo
  const [saving, setSaving] = useState(false) // Indica si se está guardando en Supabase
  const [modalError, setModalError] = useState(null) // Error exacto devuelto por Supabase dentro del modal

  // Carga los consultorios activos (más el asignado si se edita uno inactivo) al montar el modal.
  useEffect(() => {
    let active = true

    supabase
      .from('consultorios')
      .select('id, sucursal_id, nombre, numero, piso_sector, activo')
      .order('numero', { ascending: true })
      .then(({ data, error: consError }) => {
        if (!active) return
        if (!consError) {
          setConsultorios(data ?? [])
        }
        setLoadingConsultorios(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Filtra los consultorios disponibles para la sucursal elegida.
  const consultoriosSucursal = useMemo(() => {
    if (!form.sucursal_id) return []
    return consultorios.filter((cons) => {
      const mismaSede = String(cons.sucursal_id) === String(form.sucursal_id)
      const esElActual =
        form.consultorio_id && String(cons.id) === String(form.consultorio_id)
      return mismaSede && (Boolean(cons.activo) || esElActual)
    })
  }, [consultorios, form.sucursal_id, form.consultorio_id])

  // Agrupa los odontólogos priorizando activos y separando los de la sucursal elegida.
  const { odontologosEnSucursal, odontologosOtrasSucursales } = useMemo(() => {
    const sorted = sortOdontologos(odontologos)
    if (!form.sucursal_id) {
      return { odontologosEnSucursal: sorted, odontologosOtrasSucursales: [] }
    }

    const enSucursal = []
    const enOtras = []
    for (const odo of sorted) {
      if (String(odo.sucursal_id) === form.sucursal_id) {
        enSucursal.push(odo)
      } else {
        enOtras.push(odo)
      }
    }
    return { odontologosEnSucursal: enSucursal, odontologosOtrasSucursales: enOtras }
  }, [odontologos, form.sucursal_id])

  // Ordena los tratamientos priorizando los activos y luego por nombre.
  const tratamientosOrdenados = useMemo(() => {
    return [...tratamientos].sort((a, b) => {
      if (Boolean(a.activo) !== Boolean(b.activo)) return a.activo ? -1 : 1
      return (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es')
    })
  }, [tratamientos])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Actualiza un campo del formulario; si cambia la sucursal, limpia el consultorio previo.
  function handleFieldChange(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'sucursal_id' ? { consultorio_id: '' } : null),
    }))
    setFieldErrors((prev) => ({
      ...prev,
      [field]: null,
      ...(field === 'sucursal_id' ? { consultorio_id: null } : null),
    }))
  }

  // Valida el formulario, convierte fecha_hora a ISO/UTC y ejecuta INSERT o UPDATE en Supabase.
  async function handleSubmit(e) {
    e.preventDefault()

    const validationErrors = validateTurnoForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      setModalError(null)
      return
    }

    setFieldErrors({})
    setSaving(true)
    setModalError(null)

    const fechaHoraISO = new Date(form.fecha_hora).toISOString()

    const payload = {
      paciente_id: Number(form.paciente_id),
      sucursal_id: Number(form.sucursal_id),
      consultorio_id: form.consultorio_id ? Number(form.consultorio_id) : null,
      odontologo_id: Number(form.odontologo_id),
      tratamiento_id: Number(form.tratamiento_id),
      fecha_hora: fechaHoraISO,
      estado: normalizeEstadoTurno(form.estado),
      observaciones: form.observaciones.trim() || null,
    }

    const query = isEditing
      ? supabase
          .from('turnos')
          .update(payload)
          .eq('id', turno.id)
          .select(SELECT_TURNOS)
      : supabase.from('turnos').insert([payload]).select(SELECT_TURNOS)

    const { data, error: saveError } = await query

    if (saveError) {
      setModalError(formatSupabaseError(saveError))
      setSaving(false)
      return
    }

    if (!data || data.length === 0) {
      setModalError(
        'No se pudo guardar el turno. Verificá que el registro exista y que tengas permisos (RLS) en Supabase.',
      )
      setSaving(false)
      return
    }

    setSaving(false)
    onSaved(data[0], isEditing)
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <CatalogoModal
      open
      title={isEditing ? 'Editar turno' : 'Nuevo turno'}
      subtitle={
        isEditing
          ? 'Actualizá los datos, fecha o estado del turno seleccionado.'
          : 'Programá un nuevo turno seleccionando paciente, sede, profesional y tratamiento.'
      }
      submitLabel={isEditing ? 'Guardar cambios' : 'Agendar turno'}
      saving={saving}
      error={modalError}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      {/* Selector de paciente (obligatorio) */}
      <div>
        <label
          htmlFor="turno-paciente"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Paciente *
        </label>
        <select
          id="turno-paciente"
          value={form.paciente_id}
          onChange={(e) => handleFieldChange('paciente_id', e.target.value)}
          aria-invalid={Boolean(fieldErrors.paciente_id)}
          aria-describedby={fieldErrors.paciente_id ? 'turno-paciente-error' : undefined}
          className={`${getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.paciente_id))} cursor-pointer`}
        >
          <option value="">Seleccioná un paciente</option>
          {pacientes.map((pac) => (
            <option key={pac.id} value={String(pac.id)}>
              {pac.apellido}, {pac.nombre} — DNI {pac.dni}
            </option>
          ))}
        </select>
        {fieldErrors.paciente_id && (
          <p id="turno-paciente-error" className="mt-1 text-xs text-red-600">
            {fieldErrors.paciente_id}
          </p>
        )}
      </div>

      {/* Fila: Sucursal y Consultorio */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="turno-sucursal"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Sucursal *
          </label>
          <select
            id="turno-sucursal"
            value={form.sucursal_id}
            onChange={(e) => handleFieldChange('sucursal_id', e.target.value)}
            aria-invalid={Boolean(fieldErrors.sucursal_id)}
            aria-describedby={fieldErrors.sucursal_id ? 'turno-sucursal-error' : undefined}
            className={`${getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.sucursal_id))} cursor-pointer`}
          >
            <option value="">Seleccioná una sucursal</option>
            {sucursales.map((suc) => (
              <option key={suc.id} value={String(suc.id)}>
                {suc.nombre}
                {!suc.activa ? ' (Inactiva)' : ''}
              </option>
            ))}
          </select>
          {fieldErrors.sucursal_id && (
            <p id="turno-sucursal-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.sucursal_id}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="turno-consultorio"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Consultorio
          </label>
          <select
            id="turno-consultorio"
            value={form.consultorio_id}
            onChange={(e) => handleFieldChange('consultorio_id', e.target.value)}
            disabled={!form.sucursal_id || loadingConsultorios}
            className={`${INPUT_CLASS} cursor-pointer disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <option value="">
              {!form.sucursal_id
                ? 'Elegí una sucursal primero'
                : loadingConsultorios
                  ? 'Cargando consultorios...'
                  : consultoriosSucursal.length === 0
                    ? 'Sin consultorios activos en esta sede'
                    : 'Sin asignar (opcional)'}
            </option>
            {consultoriosSucursal.map((cons) => (
              <option key={cons.id} value={String(cons.id)}>
                {cons.nombre} (N.º {cons.numero})
                {cons.piso_sector ? ` · ${cons.piso_sector}` : ''}
                {!cons.activo ? ' — Inactivo' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Selector de Odontólogo */}
      <div>
        <label
          htmlFor="turno-odontologo"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Odontólogo *
        </label>
        <select
          id="turno-odontologo"
          value={form.odontologo_id}
          onChange={(e) => handleFieldChange('odontologo_id', e.target.value)}
          aria-invalid={Boolean(fieldErrors.odontologo_id)}
          aria-describedby={
            fieldErrors.odontologo_id ? 'turno-odontologo-error' : undefined
          }
          className={`${getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.odontologo_id))} cursor-pointer`}
        >
          <option value="">Seleccioná un profesional</option>
          {form.sucursal_id ? (
            <>
              {odontologosEnSucursal.length > 0 && (
                <optgroup label="En la sucursal seleccionada">
                  {odontologosEnSucursal.map((odo) => (
                    <option key={odo.id} value={String(odo.id)}>
                      {odo.apellido}, {odo.nombre}
                      {odo.especialidad ? ` (${odo.especialidad})` : ''}
                      {!odo.activo ? ' — Inactivo' : ''}
                    </option>
                  ))}
                </optgroup>
              )}
              {odontologosOtrasSucursales.length > 0 && (
                <optgroup label="Otras sucursales">
                  {odontologosOtrasSucursales.map((odo) => (
                    <option key={odo.id} value={String(odo.id)}>
                      {odo.apellido}, {odo.nombre}
                      {odo.especialidad ? ` (${odo.especialidad})` : ''}
                      {!odo.activo ? ' — Inactivo' : ''}
                    </option>
                  ))}
                </optgroup>
              )}
            </>
          ) : (
            odontologosEnSucursal.map((odo) => (
              <option key={odo.id} value={String(odo.id)}>
                {odo.apellido}, {odo.nombre}
                {odo.especialidad ? ` (${odo.especialidad})` : ''}
                {!odo.activo ? ' — Inactivo' : ''}
              </option>
            ))
          )}
        </select>
        {fieldErrors.odontologo_id && (
          <p id="turno-odontologo-error" className="mt-1 text-xs text-red-600">
            {fieldErrors.odontologo_id}
          </p>
        )}
      </div>

      {/* Selector de tratamiento mostrando duración y precio */}
      <div>
        <label
          htmlFor="turno-tratamiento"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Tratamiento *
        </label>
        <select
          id="turno-tratamiento"
          value={form.tratamiento_id}
          onChange={(e) => handleFieldChange('tratamiento_id', e.target.value)}
          aria-invalid={Boolean(fieldErrors.tratamiento_id)}
          aria-describedby={
            fieldErrors.tratamiento_id ? 'turno-tratamiento-error' : undefined
          }
          className={`${getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.tratamiento_id))} cursor-pointer`}
        >
          <option value="">Seleccioná un tratamiento</option>
          {tratamientosOrdenados.map((trat) => (
            <option key={trat.id} value={String(trat.id)}>
              {trat.nombre} — {formatDuration(trat.duracion_minutos)} —{' '}
              {formatARS(trat.precio)}
              {!trat.activo ? ' (Inactivo)' : ''}
            </option>
          ))}
        </select>
        {fieldErrors.tratamiento_id && (
          <p id="turno-tratamiento-error" className="mt-1 text-xs text-red-600">
            {fieldErrors.tratamiento_id}
          </p>
        )}
      </div>

      {/* Fila: Fecha/Hora local y Estado */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="turno-fecha-hora"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Fecha y hora *
          </label>
          <input
            id="turno-fecha-hora"
            type="datetime-local"
            value={form.fecha_hora}
            onChange={(e) => handleFieldChange('fecha_hora', e.target.value)}
            aria-invalid={Boolean(fieldErrors.fecha_hora)}
            aria-describedby={
              fieldErrors.fecha_hora ? 'turno-fecha-hora-error' : undefined
            }
            className={getFieldInputClass(
              INPUT_BASE_CLASS,
              Boolean(fieldErrors.fecha_hora),
            )}
          />
          {fieldErrors.fecha_hora && (
            <p id="turno-fecha-hora-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.fecha_hora}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="turno-estado"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Estado
          </label>
          <select
            id="turno-estado"
            value={normalizeEstadoTurno(form.estado)}
            onChange={(e) => handleFieldChange('estado', e.target.value)}
            className={`${INPUT_CLASS} cursor-pointer`}
          >
            {TURNOS_ESTADOS.map((estado) => (
              <option key={estado.value} value={estado.value}>
                {estado.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Campo opcional de observaciones */}
      <div>
        <label
          htmlFor="turno-observaciones"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Observaciones
        </label>
        <textarea
          id="turno-observaciones"
          rows={3}
          value={form.observaciones}
          onChange={(e) => handleFieldChange('observaciones', e.target.value)}
          placeholder="Notas internas, motivo de consulta o indicaciones previas..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
        />
      </div>
    </CatalogoModal>
  )
}

// Contenedor externo que monta el formulario solo cuando open es true para reiniciar el estado al abrir.
export default function TurnoFormModal({
  open,
  turno,
  pacientes,
  sucursales,
  odontologos,
  tratamientos,
  defaultSucursalId,
  onClose,
  onSaved,
}) {
  if (!open) return null

  return (
    <TurnoFormContent
      key={turno?.id ?? 'new'}
      turno={turno}
      pacientes={pacientes}
      sucursales={sucursales}
      odontologos={odontologos}
      tratamientos={tratamientos}
      defaultSucursalId={defaultSucursalId}
      onClose={onClose}
      onSaved={onSaved}
    />
  )
}