// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useSede } from '../../context/SedeContext' // Contexto global para leer la sede seleccionada

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

// No requiere constantes adicionales en esta vista placeholder

// Pantalla inicial de resumen general de Grupo Dental Alba.
export default function DashboardPage() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const { sede } = useSede() // Nombre de la sede activa elegida en la barra superior

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Sin acciones interactivas todavía en esta pantalla

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-6">
      {/* Encabezado de la sección */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Inicio
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Resumen general de la actividad de Grupo Dental Alba.
        </p>
      </div>

      {/* Tarjeta principal indicando la sede seleccionada */}
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Sede seleccionada:{' '}
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {sede}
          </span>
        </p>
      </div>
    </div>
  )
}
