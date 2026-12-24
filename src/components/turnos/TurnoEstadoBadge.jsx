// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

// No requiere imports externos; utiliza clases utilitarias de Tailwind CSS

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const ESTADO_STYLES = {
  Pendiente: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
  },
  Confirmado: {
    badge: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    dot: 'bg-sky-500',
  },
  'En sala': {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    dot: 'bg-indigo-500',
  },
  Atendido: {
    badge: 'bg-teal-50 text-teal-700 ring-teal-600/20',
    dot: 'bg-teal-600',
  },
  Cancelado: {
    badge: 'bg-red-50 text-red-700 ring-red-600/20',
    dot: 'bg-red-500',
  },
} // Paleta de colores para cada estado posible del turno

const DEFAULT_STYLE = {
  badge: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  dot: 'bg-slate-400',
} // Estilo de respaldo si llega un estado desconocido desde la base de datos

// =========================================================
// BLOQUE 3: RETURN / JSX (todo lo que se dibuja en pantalla)
// =========================================================

// Dibuja una etiqueta visual de color según el estado actual del turno.
export default function TurnoEstadoBadge({ estado }) {
  const styles = ESTADO_STYLES[estado] ?? DEFAULT_STYLE // Selecciona el color correspondiente al estado

  return (
    // Cápsula con borde sutil y punto indicador del estado
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      <span>{estado || 'Sin estado'}</span>
    </span>
  )
}
