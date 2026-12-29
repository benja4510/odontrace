// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

// No requiere imports externos; utiliza clases utilitarias de Tailwind CSS

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const ESTADO_STYLES = {
  Pendiente: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  Confirmado: {
    badge: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
    dot: 'bg-sky-500 dark:bg-sky-400',
  },
  'En sala': {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
  },
  Atendido: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
  },
  Cancelado: {
    badge: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30',
    dot: 'bg-red-500 dark:bg-red-400',
  },
} // Paleta de colores para cada estado posible del turno

const DEFAULT_STYLE = {
  badge: 'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/40',
  dot: 'bg-slate-400 dark:bg-slate-500',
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
