export function formatSupabaseError(error) {
  if (!error) return 'Ocurrió un error desconocido.'
  if (typeof error === 'string') return error

  const parts = []
  if (error.message) parts.push(error.message)
  if (error.details) parts.push(`Detalle: ${error.details}`)
  if (error.hint) parts.push(`Sugerencia: ${error.hint}`)
  if (error.code) parts.push(`Código: ${error.code}`)

  return parts.length > 0 ? parts.join(' — ') : 'Error al comunicarse con Supabase.'
}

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

export const formatDuration = (minutes) => {
  if (minutes === null || minutes === undefined || minutes === '') return '—'
  return `${minutes} min`
}
