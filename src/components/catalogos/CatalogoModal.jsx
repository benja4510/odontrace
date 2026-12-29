// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect } from 'react' // Hook para escuchar la tecla Escape mientras el modal está abierto
import { Loader2, X } from 'lucide-react' // Ícono de carga (spinner) y cruz para cerrar
import ErrorAlert from './ErrorAlert' // Banner para mostrar errores de Supabase dentro del modal

// =========================================================
// BLOQUE 2: COMPONENTE MODAL REUTILIZABLE
// =========================================================

// Modal genérico de alta/edición usado por todas las pestañas de Catálogos y por Pacientes.
export default function CatalogoModal({
  open,
  title,
  subtitle,
  submitLabel = 'Guardar',
  saving = false,
  error,
  onClose,
  onSubmit,
  children,
}) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  // Permite cerrar el modal con la tecla Escape cuando no se está guardando.
  useEffect(() => {
    if (!open) return

    // Escucha pulsaciones de teclado mientras el modal está visible.
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !saving) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, saving, onClose])

  if (!open) return null

  // =========================================================
  // BLOQUE 4: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    // Fondo semitransparente que cierra el modal si se hace clic fuera de la tarjeta
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] dark:bg-slate-950/75"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalogo-modal-title"
    >
      {/* Tarjeta principal del modal */}
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
        {/* Encabezado con título, subtítulo y botón de cierre */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="catalogo-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Cerrar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Formulario que recibe los campos mediante children */}
        <form onSubmit={onSubmit} className="space-y-5 px-6 py-5">
          {error && <ErrorAlert message={error} />}

          {/* Campos específicos enviados por cada pantalla */}
          <div className="space-y-4">{children}</div>

          {/* Pie con botones Cancelar y Guardar */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{saving ? 'Guardando...' : submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
