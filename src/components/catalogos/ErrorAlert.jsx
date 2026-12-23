// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { AlertCircle, X } from 'lucide-react' // Ícono de alerta y cruz para cerrar el banner

// =========================================================
// BLOQUE 2: RETURN / JSX (todo lo que se dibuja en pantalla)
// =========================================================

// Muestra un banner rojo con el mensaje de error recibido y un botón opcional para cerrarlo.
export default function ErrorAlert({ message, onClose }) {
  if (!message) return null

  return (
    // Contenedor de alerta accesible para lectores de pantalla
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      {/* Texto exacto del error */}
      <p className="min-w-0 flex-1 break-words">{message}</p>
      {/* Botón de cierre que solo aparece si se pasó la función onClose */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="rounded p-0.5 text-red-500 transition-colors hover:bg-red-100 hover:text-red-700"
          aria-label="Cerrar error"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
