// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useState } from 'react' // Hook para manejar los datos, errores y estado de guardado del formulario
import { supabase } from '../../supabaseClient' // Cliente de Supabase para insertar y actualizar pacientes
import CatalogoModal from '../catalogos/CatalogoModal' // Modal reutilizable de alta/edición
import { formatSupabaseError } from '../catalogos/utils' // Formatea errores exactos de Supabase
import {
  getFieldInputClass, // Aplica borde rojo cuando un campo tiene error
  validarDNI, // Valida DNI (solo dígitos)
  validarEmail, // Valida formato básico de correo electrónico
  validarSoloTexto, // Valida nombre y apellido (solo letras)
  validarTelefono, // Valida teléfono (números, espacios, guiones y '+' inicial)
} from '../../utils/validaciones'

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const SELECT_PACIENTE =
  'id, dni, nombre, apellido, fecha_nacimiento, telefono, email, obra_social_id, numero_afiliado, alergias, created_at, obras_sociales(id, nombre, plan)' // Columnas que devuelve Supabase junto con la obra social relacionada

const INPUT_BASE_CLASS =
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:ring-2 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500' // Estilos base compartidos por los inputs del formulario

const INPUT_CLASS = getFieldInputClass(INPUT_BASE_CLASS, false) // Clases de input en estado normal (sin error)

// Genera el estado inicial del formulario vacío (alta) o precargado (edición).
function buildInitialForm(paciente) {
  if (!paciente) {
    return {
      nombre: '',
      apellido: '',
      dni: '',
      fecha_nacimiento: '',
      telefono: '',
      email: '',
      obra_social_id: '',
      numero_afiliado: '',
      alergias: '',
    }
  }

  return {
    nombre: paciente.nombre ?? '',
    apellido: paciente.apellido ?? '',
    dni: paciente.dni ?? '',
    fecha_nacimiento: paciente.fecha_nacimiento ?? '',
    telefono: paciente.telefono ?? '',
    email: paciente.email ?? '',
    obra_social_id:
      paciente.obra_social_id != null ? String(paciente.obra_social_id) : '',
    numero_afiliado: paciente.numero_afiliado ?? '',
    alergias: paciente.alergias ?? '',
  }
}

// Ejecuta todas las validaciones obligatorias y opcionales antes de guardar en Supabase.
function validateForm(form) {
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

  const dniError = validarDNI(form.dni, { requerido: true })
  if (dniError) errors.dni = dniError

  const telefonoError = validarTelefono(form.telefono, { requerido: false })
  if (telefonoError) errors.telefono = telefonoError

  const emailError = validarEmail(form.email, { requerido: false })
  if (emailError) errors.email = emailError

  return errors
}

// Contenido interno del formulario; se reinicia automáticamente mediante key al cambiar de paciente.
function PacienteFormContent({
  paciente,
  obrasSociales,
  onClose,
  onSaved,
}) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const isEditing = Boolean(paciente) // true si se está editando un paciente existente
  const [form, setForm] = useState(() => buildInitialForm(paciente)) // Valores actuales de todos los campos
  const [fieldErrors, setFieldErrors] = useState({}) // Errores de validación mostrados debajo de cada input
  const [saving, setSaving] = useState(false) // Indica si se está enviando la petición a Supabase
  const [modalError, setModalError] = useState(null) // Error general o devuelto por Supabase (ej. DNI duplicado)

  const todayISO = new Date().toISOString().split('T')[0] // Fecha de hoy para limitar la fecha de nacimiento

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Actualiza un campo del formulario y valida en vivo mientras el usuario escribe.
  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))

    let errorMsg = null
    if (field === 'nombre') {
      errorMsg = validarSoloTexto(value, { requerido: false, etiqueta: 'El nombre' })
    } else if (field === 'apellido') {
      errorMsg = validarSoloTexto(value, {
        requerido: false,
        etiqueta: 'El apellido',
      })
    } else if (field === 'dni') {
      errorMsg = validarDNI(value, { requerido: false })
    } else if (field === 'telefono') {
      errorMsg = validarTelefono(value, { requerido: false })
    } else if (field === 'email') {
      errorMsg = validarEmail(value, { requerido: false })
    }

    setFieldErrors((prev) => ({ ...prev, [field]: errorMsg }))
  }

  // Valida todos los campos y ejecuta INSERT o UPDATE en Supabase al enviar el formulario.
  async function handleSubmit(e) {
    e.preventDefault()

    const validationErrors = validateForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      setModalError(null)
      return
    }

    setFieldErrors({})
    setSaving(true)
    setModalError(null)

    const payload = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      dni: form.dni.trim(),
      fecha_nacimiento: form.fecha_nacimiento || null,
      telefono: form.telefono.trim() || null,
      email: form.email.trim() || null,
      obra_social_id: form.obra_social_id ? Number(form.obra_social_id) : null,
      numero_afiliado: form.numero_afiliado.trim() || null,
      alergias: form.alergias.trim() || null,
    }

    const query = isEditing
      ? supabase
          .from('pacientes')
          .update(payload)
          .eq('id', paciente.id)
          .select(SELECT_PACIENTE)
      : supabase.from('pacientes').insert([payload]).select(SELECT_PACIENTE)

    const { data, error: saveError } = await query

    if (saveError) {
      setModalError(formatSupabaseError(saveError))
      setSaving(false)
      return
    }

    if (!data || data.length === 0) {
      setModalError(
        'No se pudo guardar el paciente. Verificá que el registro exista y que tengas permisos (RLS) en Supabase.',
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
      title={isEditing ? 'Editar paciente' : 'Añadir paciente'}
      subtitle={
        isEditing
          ? 'Actualizá los datos personales y de cobertura del paciente.'
          : 'Completá la ficha básica para registrar un nuevo paciente.'
      }
      submitLabel={isEditing ? 'Guardar cambios' : 'Añadir paciente'}
      saving={saving}
      error={modalError}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      {/* Fila 1: Nombre y Apellido */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pac-nombre"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Nombre *
          </label>
          <input
            id="pac-nombre"
            type="text"
            required
            value={form.nombre}
            onChange={(e) => handleFieldChange('nombre', e.target.value)}
            placeholder="Ej.: Sofía"
            aria-invalid={Boolean(fieldErrors.nombre)}
            aria-describedby={fieldErrors.nombre ? 'pac-nombre-error' : undefined}
            className={getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.nombre))}
          />
          {fieldErrors.nombre && (
            <p id="pac-nombre-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.nombre}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="pac-apellido"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Apellido *
          </label>
          <input
            id="pac-apellido"
            type="text"
            required
            value={form.apellido}
            onChange={(e) => handleFieldChange('apellido', e.target.value)}
            placeholder="Ej.: Martínez"
            aria-invalid={Boolean(fieldErrors.apellido)}
            aria-describedby={fieldErrors.apellido ? 'pac-apellido-error' : undefined}
            className={getFieldInputClass(
              INPUT_BASE_CLASS,
              Boolean(fieldErrors.apellido),
            )}
          />
          {fieldErrors.apellido && (
            <p id="pac-apellido-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.apellido}
            </p>
          )}
        </div>
      </div>

      {/* Fila 2: DNI y Fecha de nacimiento */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pac-dni"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            DNI *
          </label>
          <input
            id="pac-dni"
            type="text"
            inputMode="numeric"
            required
            value={form.dni}
            onChange={(e) => handleFieldChange('dni', e.target.value)}
            placeholder="Sin puntos ni espacios"
            aria-invalid={Boolean(fieldErrors.dni)}
            aria-describedby={fieldErrors.dni ? 'pac-dni-error' : undefined}
            className={getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.dni))}
          />
          {fieldErrors.dni && (
            <p id="pac-dni-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.dni}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="pac-nacimiento"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Fecha de nacimiento
          </label>
          <input
            id="pac-nacimiento"
            type="date"
            max={todayISO}
            value={form.fecha_nacimiento}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, fecha_nacimiento: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {/* Fila 3: Teléfono y Email */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pac-telefono"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Teléfono
          </label>
          <input
            id="pac-telefono"
            type="text"
            value={form.telefono}
            onChange={(e) => handleFieldChange('telefono', e.target.value)}
            placeholder="Ej.: +54 9 380 462 0158"
            aria-invalid={Boolean(fieldErrors.telefono)}
            aria-describedby={fieldErrors.telefono ? 'pac-telefono-error' : undefined}
            className={getFieldInputClass(
              INPUT_BASE_CLASS,
              Boolean(fieldErrors.telefono),
            )}
          />
          {fieldErrors.telefono && (
            <p id="pac-telefono-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.telefono}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="pac-email"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Email
          </label>
          <input
            id="pac-email"
            type="email"
            value={form.email}
            onChange={(e) => handleFieldChange('email', e.target.value)}
            placeholder="Ej.: paciente@correo.com"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'pac-email-error' : undefined}
            className={getFieldInputClass(INPUT_BASE_CLASS, Boolean(fieldErrors.email))}
          />
          {fieldErrors.email && (
            <p id="pac-email-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      {/* Fila 4: Obra Social y Número de afiliado */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pac-obra-social"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Obra Social
          </label>
          <select
            id="pac-obra-social"
            value={form.obra_social_id}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, obra_social_id: e.target.value }))
            }
            className={`${INPUT_CLASS} cursor-pointer`}
          >
            <option value="">Particular / Sin obra social</option>
            {obrasSociales.map((os) => (
              <option key={os.id} value={os.id}>
                {os.nombre}
                {os.plan ? ` — ${os.plan}` : ''}
                {!os.activa ? ' (Inactiva)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pac-afiliado"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Número de afiliado
          </label>
          <input
            id="pac-afiliado"
            type="text"
            value={form.numero_afiliado}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, numero_afiliado: e.target.value }))
            }
            placeholder="Ej.: 12345678-01"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {/* Campo de texto libre para alergias u observaciones médicas */}
      <div>
        <label
          htmlFor="pac-alergias"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Alergias
        </label>
        <textarea
          id="pac-alergias"
          rows={3}
          value={form.alergias}
          onChange={(e) => setForm((prev) => ({ ...prev, alergias: e.target.value }))}
          placeholder="Indicá alergias a medicamentos, látex, anestesia u otras observaciones relevantes..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
        />
      </div>
    </CatalogoModal>
  )
}

// Contenedor externo que monta el formulario solo cuando open es true para limpiar el estado automáticamente.
export default function PacienteFormModal({
  open,
  paciente,
  obrasSociales,
  onClose,
  onSaved,
}) {
  if (!open) return null

  return (
    <PacienteFormContent
      key={paciente?.id ?? 'new'}
      paciente={paciente}
      obrasSociales={obrasSociales}
      onClose={onClose}
      onSaved={onSaved}
    />
  )
}
