// =========================================================
// BLOQUE 1: RETURN / JSX (todo lo que se dibuja en pantalla)
// =========================================================

// Dibuja una etiqueta visual verde o gris según si el registro está activo o inactivo.
export default function EstadoBadge({ activo, labels = { true: 'Activo', false: 'Inactivo' } }) {
  return (
    // Cápsula con colores condicionales según el estado booleano
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        activo
          ? 'bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/20 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30'
          : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-600/40'
      }`}
    >
      {/* Punto indicador de color */}
      <span
        className={`h-1.5 w-1.5 rounded-full ${activo ? 'bg-teal-600 dark:bg-teal-400' : 'bg-slate-400 dark:bg-slate-500'}`}
      />
      {activo ? labels.true : labels.false}
    </span>
  )
}
