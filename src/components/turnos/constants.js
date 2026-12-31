// =========================================================
// BLOQUE 1: CONSTANTES DE CONSULTA Y ESTADOS
// =========================================================

export const SELECT_TURNOS =
  'id, paciente_id, odontologo_id, sucursal_id, tratamiento_id, fecha_hora, estado, observaciones, created_at, pacientes(id, nombre, apellido, dni), odontologos(id, nombre, apellido), sucursales(id, nombre), tratamientos(id, nombre, duracion_minutos, precio)' // Consulta relacional que trae los datos completos de cada turno

export const TURNOS_ESTADOS = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'en sala', label: 'En sala' },
  { value: 'atendido', label: 'Atendido' },
  { value: 'ausente', label: 'Ausente' },
  { value: 'cancelado', label: 'Cancelado' },
]

export const ESTADO_SELECT_CLASSES = {
  pendiente:
    'border-amber-200 bg-amber-50 text-amber-800 focus:border-amber-400 focus:ring-amber-400/20 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
  confirmado:
    'border-sky-200 bg-sky-50 text-sky-800 focus:border-sky-400 focus:ring-sky-400/20 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
  'en sala':
    'border-indigo-200 bg-indigo-50 text-indigo-800 focus:border-indigo-400 focus:ring-indigo-400/20 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
  atendido:
    'border-emerald-200 bg-emerald-50 text-emerald-800 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  ausente:
    'border-slate-300 bg-slate-100 text-slate-700 focus:border-slate-400 focus:ring-slate-400/20 dark:border-slate-600 dark:bg-slate-700/60 dark:text-slate-200',
  cancelado:
    'border-red-200 bg-red-50 text-red-700 focus:border-red-400 focus:ring-red-400/20 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300',
}

export function normalizeEstadoTurno(estado) {
  const clean = String(estado ?? '').trim().toLowerCase()
  return clean || 'pendiente'
}

// =========================================================
// BLOQUE 2: FUNCIONES AUXILIARES DE FECHA Y HORA
// =========================================================

// Agrega cero a la izquierda para formatear fechas y horas de 2 dígitos.
function padTwoDigits(value) {
  return String(value).padStart(2, '0')
}

// Convierte una fecha ISO/UTC (timestamptz) al formato local "YYYY-MM-DDTHH:mm" para inputs datetime-local.
export function toDateTimeLocalValue(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = padTwoDigits(date.getMonth() + 1)
  const day = padTwoDigits(date.getDate())
  const hours = padTwoDigits(date.getHours())
  const minutes = padTwoDigits(date.getMinutes())
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

// Obtiene la clave local de día ("YYYY-MM-DD") a partir de una fecha ISO/UTC para filtrar y agrupar turnos.
export function getLocalDateKey(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${padTwoDigits(date.getMonth() + 1)}-${padTwoDigits(date.getDate())}`
}

// Devuelve la fecha local de hoy en formato "YYYY-MM-DD" para el botón rápido "Hoy".
export function getTodayDateKey() {
  return getLocalDateKey(new Date().toISOString())
}

// Formatea la hora local en formato 24h ("HH:mm") para mostrar en cada fila de la agenda.
export function formatHora(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return `${padTwoDigits(date.getHours())}:${padTwoDigits(date.getMinutes())}`
}

// Formatea una clave de día ("YYYY-MM-DD") como encabezado legible en español (ej.: "Jueves 24 de diciembre de 2026").
export function formatFechaGrupo(dateKey) {
  if (!dateKey) return 'Sin fecha'
  const [year, month, day] = String(dateKey).split('-').map(Number)
  if (!year || !month || !day) return dateKey
  const date = new Date(year, month - 1, day)
  const formatted = date.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

// Normaliza un texto para comparar nombres de sucursales sin depender de mayúsculas o espacios extra.
export function normalizeText(value) {
  return String(value ?? '').trim().toLowerCase()
}

// Ordena una lista de turnos cronológicamente por fecha_hora ascendente.
export function sortTurnos(list) {
  return [...list].sort((a, b) => {
    const timeA = a.fecha_hora ? new Date(a.fecha_hora).getTime() : 0
    const timeB = b.fecha_hora ? new Date(b.fecha_hora).getTime() : 0
    return timeA - timeB
  })
}
