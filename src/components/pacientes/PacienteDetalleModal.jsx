// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect } from 'react' // Hook para escuchar la tecla Escape mientras la ficha está abierta
import {
  AlertTriangle, // Ícono de alerta para destacar alergias
  Calendar, // Ícono de fecha de nacimiento
  CreditCard, // Ícono de número de afiliado
  Mail, // Ícono de correo electrónico
  Pencil, // Ícono del botón Editar
  Phone, // Ícono de teléfono
  ShieldCheck, // Ícono de obra social
  X, // Ícono de cierre del modal
} from 'lucide-react'

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

// Convierte una fecha "YYYY-MM-DD" a un objeto Date local evitando desfases de zona horaria.
function parseLocalDate(dateString) {
  if (!dateString) return null
  const [year, month, day] = String(dateString).split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

// Formatea la fecha de nacimiento en formato argentino (DD/MM/YYYY) al mostrar la ficha.
function formatFechaNacimiento(dateString) {
  const date = parseLocalDate(dateString)
  if (!date) return '—'
  return date.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// Calcula la edad actual del paciente a partir de su fecha de nacimiento.
function calcularEdad(dateString) {
  const birth = parseLocalDate(dateString)
  if (!birth) return null
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1
  }
  return age >= 0 ? age : null
}

// Obtiene las iniciales del nombre y apellido para mostrarlas en el avatar circular.
function getInitials(nombre, apellido) {
  const first = (nombre ?? '').trim().charAt(0)
  const last = (apellido ?? '').trim().charAt(0)
  return `${first}${last}`.toUpperCase() || 'P'
}

// Modal de solo lectura que muestra la ficha completa de un paciente seleccionado.
export default function PacienteDetalleModal({
  open,
  paciente,
  onClose,
  onEdit,
}) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  // Permite cerrar la ficha presionando la tecla Escape.
  useEffect(() => {
    if (!open) return

    // Ejecuta el cierre cuando se presiona Escape.
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open || !paciente) return null

  // =========================================================
  // BLOQUE 4: DATOS DERIVADOS (cálculos antes de dibujar)
  // =========================================================

  const edad = calcularEdad(paciente.fecha_nacimiento) // Edad en años (o null si no hay fecha)
  const tieneAlergias = Boolean(paciente.alergias && paciente.alergias.trim()) // Indica si debe mostrarse la alerta
  const obraSocialTexto = paciente.obras_sociales?.nombre
    ? `${paciente.obras_sociales.nombre}${
        paciente.obras_sociales.plan ? ` — ${paciente.obras_sociales.plan}` : ''
      }`
    : 'Particular / Sin obra social' // Texto legible de cobertura y plan

  const createdAt = paciente.created_at
    ? new Date(paciente.created_at).toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : null // Fecha de alta formateada si existe

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    // Fondo oscuro que cierra la ficha al hacer clic fuera de la tarjeta
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] dark:bg-slate-950/75"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="paciente-detalle-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
        {/* Encabezado con iniciales, nombre completo y DNI */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eef3f8] text-base font-semibold text-[#1E3A5F] ring-1 ring-inset ring-[#1E3A5F]/20 dark:bg-[#1E3A5F]/35 dark:text-sky-300 dark:ring-sky-400/30">
              {getInitials(paciente.nombre, paciente.apellido)}
            </div>
            <div className="min-w-0">
              <h2
                id="paciente-detalle-title"
                className="truncate text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {paciente.apellido}, {paciente.nombre}
              </h2>
              <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                DNI {paciente.dni}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Cerrar ficha"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Contenido principal de la ficha */}
        <div className="space-y-5 px-6 py-5">
          {/* Alerta destacada si el paciente tiene alergias registradas */}
          {tieneAlergias ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="min-w-0">
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  Alerta de alergias
                </p>
                <p className="mt-0.5 whitespace-pre-line text-amber-800 dark:text-amber-100/90">
                  {paciente.alergias}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              Sin alergias registradas.
            </div>
          )}

          {/* Lista de datos personales, contacto y cobertura */}
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Fecha de nacimiento
                </dt>
                <dd className="mt-0.5 text-sm text-slate-900 dark:text-slate-100">
                  {formatFechaNacimiento(paciente.fecha_nacimiento)}
                  {edad !== null && (
                    <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                      ({edad} años)
                    </span>
                  )}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Teléfono
                </dt>
                <dd className="mt-0.5 text-sm text-slate-900 dark:text-slate-100">
                  {paciente.telefono || '—'}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5 sm:col-span-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Email
                </dt>
                <dd className="mt-0.5 break-all text-sm text-slate-900 dark:text-slate-100">
                  {paciente.email || '—'}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A5F] dark:text-sky-400" />
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Obra Social
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                  {obraSocialTexto}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  N.º de afiliado
                </dt>
                <dd className="mt-0.5 font-mono text-sm text-slate-900 dark:text-slate-100">
                  {paciente.numero_afiliado || '—'}
                </dd>
              </div>
            </div>
          </dl>

          {/* Fecha en que se registró la ficha */}
          {createdAt && (
            <p className="border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
              Ficha registrada el {createdAt}
            </p>
          )}
        </div>

        {/* Pie con acceso directo a Editar y botón Cerrar */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={() => onEdit(paciente)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Pencil className="h-4 w-4" />
            <span>Editar</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47]"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
