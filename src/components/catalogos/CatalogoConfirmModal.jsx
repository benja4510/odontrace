// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect } from 'react' // Hook para escuchar la tecla Escape mientras la confirmación está abierta
import { AlertTriangle, Loader2, X } from 'lucide-react' // Íconos de advertencia, carga y cierre
import ErrorAlert from './ErrorAlert' // Banner para mostrar errores si la eliminación falla

// =========================================================
// BLOQUE 2: COMPONENTE DE CONFIRMACIÓN
// =========================================================

// Modal reutilizable que pide confirmación antes de eliminar un registro definitivamente.
export default function CatalogoConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Eliminar',
  loading = false,
  error,
  onClose,
  onConfirm,
}) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  // Permite cerrar el modal con la tecla Escape si no está eliminando.
  useEffect(() => {
    if (!open) return

    // Cierra la ventana cuando el usuario presiona Escape.
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !loading) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, loading, onClose])

  if (!open) return null

  // =========================================================
  // BLOQUE 4: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    // Fondo oscuro que permite cancelar al hacer clic afuera
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] dark:bg-slate-950/75"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalogo-confirm-title"
    >
      {/* Tarjeta principal de confirmación */}
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
        {/* Encabezado con ícono de advertencia, título y descripción */}
        <div className="flex items-start justify-between gap-3 px-6 pt-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="catalogo-confirm-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                {title}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Cerrar confirmación"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Error opcional de Supabase (por ejemplo, restricción de clave foránea o RLS) */}
        {error && (
          <div className="px-6 pt-4">
            <ErrorAlert message={error} />
          </div>
        )}

        {/* Pie con botones Cancelar y Eliminar */}
        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? 'Eliminando...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
