// =========================================================
// BLOQUE 1: FORMATEO DE ERRORES DE SUPABASE
// =========================================================

// Detecta mensajes técnicos de Postgres/Supabase para no exponer SQL ni volcados de fila al staff.
function looksTechnical(text) {
  if (!text) return false
  return /violates|constraint|failing row|syntax error|permission denied|relation "|column "|duplicate key|foreign key|invalid input syntax/i.test(
    text,
  )
}

// Traduce errores técnicos de Supabase/Postgres a mensajes claros y amigables para recepción y odontólogos.
export function formatSupabaseError(error) {
  if (!error) return 'No se pudo completar la operación. Intentá nuevamente.'

  if (typeof error === 'string') {
    return looksTechnical(error)
      ? 'No se pudo guardar el registro con los datos ingresados. Revisá la información e intentá nuevamente.'
      : error
  }

  const code = String(error.code || '')
  const rawMessage = `${error.message || ''} ${error.details || ''}`.toLowerCase()

  // 23514: violación de restricción CHECK (valor no permitido en un campo)
  if (code === '23514') {
    if (rawMessage.includes('estado')) {
      return 'El estado seleccionado no es válido. Elegí una opción permitida e intentá de nuevo.'
    }
    if (rawMessage.includes('metodo') || rawMessage.includes('método')) {
      return 'El método de pago seleccionado no es válido. Elegí una opción permitida e intentá de nuevo.'
    }
    if (rawMessage.includes('monto') || rawMessage.includes('precio')) {
      return 'El importe ingresado no es válido. Verificá que sea mayor a 0 e intentá de nuevo.'
    }
    return 'Alguno de los valores ingresados no está permitido. Revisá los campos e intentá nuevamente.'
  }

  // 23505: registro duplicado (violación de unicidad)
  if (code === '23505') {
    if (rawMessage.includes('dni')) {
      return 'Ya existe un paciente registrado con ese DNI.'
    }
    if (rawMessage.includes('matricula')) {
      return 'Ya existe un profesional registrado con esa matrícula.'
    }
    return 'Ya existe un registro con esos datos. Verificá que no esté duplicado e intentá nuevamente.'
  }

  // 23503: clave foránea inexistente o registro en uso
  if (code === '23503') {
    if (rawMessage.includes('still referenced') || rawMessage.includes('delete')) {
      return 'No se puede eliminar este registro porque está vinculado a otros datos (turnos, pagos o historias clínicas).'
    }
    return 'Uno de los datos seleccionados ya no está disponible. Actualizá la pantalla e intentá de nuevo.'
  }

  // 22P02: formato de dato inválido (número, fecha o ID)
  if (code === '22P02') {
    return 'Uno de los datos tiene un formato incorrecto. Revisá los números, importes y fechas ingresados.'
  }

  // 42501: falta de permisos o bloqueo RLS
  if (code === '42501') {
    return 'No tenés permisos para realizar esta acción. Consultá con el administrador del sistema.'
  }

  // Mensajes de red o sin conexión
  if (rawMessage.includes('failed to fetch') || rawMessage.includes('network')) {
    return 'No se pudo conectar con el servidor. Verificá tu conexión a internet e intentá nuevamente.'
  }

  // Si no hay un código mapeado, evitamos mostrar detalles técnicos internos al usuario final
  if (error.message && !looksTechnical(error.message)) {
    return error.message
  }

  return 'No se pudo completar la operación en este momento. Verificá los datos e intentá nuevamente.'
}

// =========================================================
// BLOQUE 2: FORMATEO DE VALORES (moneda y duración)
// =========================================================

// Formatea un número como moneda en pesos argentinos (ARS) al dibujar precios en tablas.
export const formatARS = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  const numeric = Number(value)
  if (Number.isNaN(numeric)) return '—'
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric)
}

// Formatea la duración de un tratamiento agregando el sufijo "min" cuando se muestra en la tabla.
export const formatDuration = (minutes) => {
  if (minutes === null || minutes === undefined || minutes === '') return '—'
  return `${minutes} min`
}
