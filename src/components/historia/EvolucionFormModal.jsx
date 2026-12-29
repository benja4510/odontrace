// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useMemo, useState } from 'react' // Hooks de React para manejar el formulario y ordenar listas
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import CatalogoModal from '../catalogos/CatalogoModal' // Modal reutilizable de alta/edición
import { formatSupabaseError } from '../catalogos/utils' // Formatea errores exactos devueltos por Supabase
import { getFieldInputClass } from '../../utils/validaciones' // Helper para aplicar borde rojo ante errores
import {
  formatFechaGrupo, // Formatea la fecha de cada turno en español legible
  formatHora, // Formatea la hora local HH:mm
  getLocalDateKey, // Extrae la clave de día local YYYY-MM-DD
  toDateTimeLocalValue, // Convierte timestamptz ISO/UTC al formato local de datetime-local
} from '../turnos/constants'

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

export const SELECT_HISTORIAS =
  'id, paciente_id, odontologo_id, turno_id, fecha, motivo_consulta, diagnostico, evolucion, indicaciones, odontologos(id, nombre, apellido, matricula, especialidad), turnos(id, fecha_hora, estado, tratamientos(nombre))' // Consulta relacional usada al listar, insertar y actualizar evoluciones

const INPUT_BASE_CLASS =
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500' // Clases base para inputs y selects

const INPUT_CLASS = getFieldInputClass(INPUT_BASE_CLASS, false) // Clases de input en estado normal (sin error)

const TEXTAREA_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20' // Estilo compartido para campos de texto multilínea

// Arma los valores iniciales del formulario para una evolución nueva o para editar una existente.
function buildInitialForm(evolucion) {
  if (!evolucion) {
    return {
      odontologo_id: '',
      turno_id: '',
      fecha: toDateTimeLocalValue(new Date().toISOString()),
      motivo_consulta: '',
      diagnostico: '',
      evolucion: '',
      indicaciones: '',
    }
  }

  return {
    odontologo_id: evolucion.odontologo_id != null ? String(evolucion.odontologo_id) : '',
    turno_id: evolucion.turno_id != null ? String(evolucion.turno_id) : '',
    fecha: toDateTimeLocalValue(evolucion.fecha),
    motivo_consulta: evolucion.motivo_consulta ?? '',
    diagnostico: evolucion.diagnostico ?? '',
    evolucion: evolucion.evolucion ?? '',
    indicaciones: evolucion.indicaciones ?? '',
  }
}

// Formatea un turno como texto corto para el desplegable opcional de turno asociado.
function formatTurnoOption(turno) {
  const fecha = formatFechaGrupo(getLocalDateKey(turno.fecha_hora))
  const hora = formatHora(turno.fecha_hora)
  const tratamiento = turno.tratamientos?.nombre ? ` — ${turno.tratamientos.nombre}` : ''
  const estado = turno.estado ? ` (${turno.estado})` : ''
  return `${fecha} ${hora}${tratamiento}${estado}`
}

// Valida los campos obligatorios antes de guardar la evolución en Supabase.
function validateEvolucionForm(form) {
  const errors = {}

  if (!form.odontologo_id) {
    errors.odontologo_id = 'Seleccioná el odontólogo que atendió la consulta.'
  }

  if (!form.fecha) {
    errors.fecha = 'Indicá la fecha y hora de la evolución.'
  } else {
    const parsed = new Date(form.fecha)
    if (Number.isNaN(parsed.getTime())) {
      errors.fecha = 'Ingresá una fecha y hora válidas.'
    }
  }

  return errors
}

// Formulario interno del modal; se remonta mediante key cada vez que cambia la evolución editada.
function EvolucionFormContent({
  pacienteId,
  evolucion,
  odontologos,
  turnosPaciente,
  onClose,
  onSaved,
}) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const isEditing = Boolean(evolucion) // true si se edita una evolución existente
  const [form, setForm] = useState(() => buildInitialForm(evolucion)) // Estado con todos los campos del formulario
  const [fieldErrors, setFieldErrors] = useState({}) // Errores de validación mostrados debajo de cada campo
  const [saving, setSaving] = useState(false) // Bloquea botones mientras guarda en Supabase
  const [modalError, setModalError] = useState(null) // Error exacto de Supabase mostrado dentro del modal

  // Ordena los odontólogos priorizando activos y luego alfabéticamente por apellido y nombre.
  const odontologosOrdenados = useMemo(() => {
    return [...odontologos].sort((a, b) => {
      if (Boolean(a.activo) !== Boolean(b.activo)) return a.activo ? -1 : 1
      const byApellido = (a.apellido ?? '').localeCompare(b.apellido ?? '', 'es')
      if (byApellido !== 0) return byApellido
      return (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es')
    })
  }, [odontologos])

  // Ordena los turnos del paciente del más reciente al más antiguo para facilitar su selección.
  const turnosOrdenados = useMemo(() => {
    return [...turnosPaciente].sort((a, b) => {
      const timeA = a.fecha_hora ? new Date(a.fecha_hora).getTime() : 0
      const timeB = b.fecha_hora ? new Date(b.fecha_hora).getTime() : 0
      return timeB - timeA
    })
  }, [turnosPaciente])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Actualiza un campo del formulario y limpia su mensaje de error si lo tenía.
  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => ({ ...prev, [field]: null }))
  }

  // Valida el formulario, convierte fecha a ISO/UTC y ejecuta INSERT o UPDATE en historias_clinicas.
  async function handleSubmit(e) {
    e.preventDefault()

    const validationErrors = validateEvolucionForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      setModalError(null)
      return
    }

    setFieldErrors({})
    setSaving(true)
    setModalError(null)

    const payload = {
      paciente_id: Number(pacienteId),
      odontologo_id: Number(form.odontologo_id),
      turno_id: form.turno_id ? Number(form.turno_id) : null,
      fecha: new Date(form.fecha).toISOString(),
      motivo_consulta: form.motivo_consulta.trim() || null,
      diagnostico: form.diagnostico.trim() || null,
      evolucion: form.evolucion.trim() || null,
      indicaciones: form.indicaciones.trim() || null,
    }

    const query = isEditing
      ? supabase
          .from('historias_clinicas')
          .update(payload)
          .eq('id', evolucion.id)
          .select(SELECT_HISTORIAS)
      : supabase
          .from('historias_clinicas')
          .insert([payload])
          .select(SELECT_HISTORIAS)

    const { data, error: saveError } = await query

    if (saveError) {
      setModalError(formatSupabaseError(saveError))
      setSaving(false)
      return
    }

    if (!data || data.length === 0) {
      setModalError(
        'No se pudo guardar la evolución clínica. Verificá que el registro exista y que tengas permisos (RLS) en Supabase.',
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
      title={isEditing ? 'Editar evolución clínica' : 'Nueva evolución clínica'}
      subtitle={
        isEditing
          ? 'Modificá el registro clínico seleccionado.'
          : 'Documentá la atención, diagnóstico e indicaciones del paciente.'
      }
      submitLabel={isEditing ? 'Guardar cambios' : 'Guardar evolución'}
      saving={saving}
      error={modalError}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      {/* Fila 1: Odontólogo (obligatorio) y Fecha/Hora */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="hc-odontologo"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Odontólogo *
          </label>
          <select
            id="hc-odontologo"
            value={form.odontologo_id}
            onChange={(e) => handleFieldChange('odontologo_id', e.target.value)}
            aria-invalid={Boolean(fieldErrors.odontologo_id)}
            aria-describedby={
              fieldErrors.odontologo_id ? 'hc-odontologo-error' : undefined
            }
            className={`${getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.odontologo_id))} cursor-pointer`}
          >
            <option value="">Seleccioná un profesional</option>
            {odontologosOrdenados.map((odo) => (
              <option key={odo.id} value={String(odo.id)}>
                {odo.apellido}, {odo.nombre}
                {odo.matricula ? ` — ${odo.matricula}` : ''}
                {!odo.activo ? ' (Inactivo)' : ''}
              </option>
            ))}
          </select>
          {fieldErrors.odontologo_id && (
            <p id="hc-odontologo-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.odontologo_id}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="hc-fecha"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Fecha y hora *
          </label>
          <input
            id="hc-fecha"
            type="datetime-local"
            value={form.fecha}
            onChange={(e) => handleFieldChange('fecha', e.target.value)}
            aria-invalid={Boolean(fieldErrors.fecha)}
            aria-describedby={fieldErrors.fecha ? 'hc-fecha-error' : undefined}
            className={getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.fecha))}
          />
          {fieldErrors.fecha && (
            <p id="hc-fecha-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.fecha}
            </p>
          )}
        </div>
      </div>

      {/* Selector opcional de turno vinculado (solo turnos del paciente seleccionado) */}
      <div>
        <label
          htmlFor="hc-turno"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Turno asociado (opcional)
        </label>
        <select
          id="hc-turno"
          value={form.turno_id}
          onChange={(e) => handleFieldChange('turno_id', e.target.value)}
          className={`${INPUT_CLASS} cursor-pointer`}
        >
          <option value="">Sin turno asociado</option>
          {turnosOrdenados.map((turno) => (
            <option key={turno.id} value={String(turno.id)}>
              {formatTurnoOption(turno)}
            </option>
          ))}
        </select>
      </div>

      {/* Campo: Motivo de consulta */}
      <div>
        <label
          htmlFor="hc-motivo"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Motivo de consulta
        </label>
        <input
          id="hc-motivo"
          type="text"
          value={form.motivo_consulta}
          onChange={(e) => handleFieldChange('motivo_consulta', e.target.value)}
          placeholder="Ej.: Control semestral, dolor en pieza 36..."
          className={INPUT_CLASS}
        />
      </div>

      {/* Campo: Diagnóstico */}
      <div>
        <label
          htmlFor="hc-diagnostico"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Diagnóstico
        </label>
        <textarea
          id="hc-diagnostico"
          rows={2}
          value={form.diagnostico}
          onChange={(e) => handleFieldChange('diagnostico', e.target.value)}
          placeholder="Hallazgos clínicos y diagnóstico presuntivo o definitivo..."
          className={TEXTAREA_CLASS}
        />
      </div>

      {/* Campo: Evolución / Procedimiento realizado */}
      <div>
        <label
          htmlFor="hc-evolucion"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Evolución
        </label>
        <textarea
          id="hc-evolucion"
          rows={3}
          value={form.evolucion}
          onChange={(e) => handleFieldChange('evolucion', e.target.value)}
          placeholder="Detalle del procedimiento realizado y respuesta del paciente..."
          className={TEXTAREA_CLASS}
        />
      </div>

      {/* Campo: Indicaciones al paciente */}
      <div>
        <label
          htmlFor="hc-indicaciones"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Indicaciones
        </label>
        <textarea
          id="hc-indicaciones"
          rows={2}
          value={form.indicaciones}
          onChange={(e) => handleFieldChange('indicaciones', e.target.value)}
          placeholder="Medicación, cuidados posteriores, próximo control..."
          className={TEXTAREA_CLASS}
        />
      </div>
    </CatalogoModal>
  )
}

// Contenedor externo que monta el formulario solo cuando está abierto para reiniciar el estado limpiamente.
export default function EvolucionFormModal({
  open,
  pacienteId,
  evolucion,
  odontologos,
  turnosPaciente,
  onClose,
  onSaved,
}) {
  if (!open || !pacienteId) return null

  return (
    <EvolucionFormContent
      key={evolucion?.id ?? 'new'}
      pacienteId={pacienteId}
      evolucion={evolucion}
      odontologos={odontologos}
      turnosPaciente={turnosPaciente}
      onClose={onClose}
      onSaved={onSaved}
    />
  )
}
