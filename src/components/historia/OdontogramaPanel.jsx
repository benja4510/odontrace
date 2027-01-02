// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect, useRef, useState } from 'react' // Hooks de React para sincronizar, guardar referencias y estado
import { CheckCircle2, Info, Loader2, RotateCcw, Save } from 'lucide-react' // Íconos para guardar, deshacer, estado e información
import {
  OdontogramShell, // Componente interactivo principal del odontograma
  clearSelection, // Limpia el diente seleccionado al cambiar de paciente
  getStatusChart, // Exporta el estado completo del odontograma como JSON (listo para jsonb)
  importStatus, // Carga un JSON previamente guardado dentro del odontograma
  onStateChange, // Escucha cada cambio que el usuario realiza en el gráfico
  resetMouth, // Restablece la boca completa a su estado sano por defecto
} from 'react-advanced-odontogram'
import 'react-advanced-odontogram/style.css' // Estilos obligatorios de la librería del odontograma
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import { useTheme } from '../../context/ThemeContext' // Contexto global de modo claro/oscuro
import ErrorAlert from '../catalogos/ErrorAlert' // Banner de error reutilizado
import { formatSupabaseError } from '../catalogos/utils' // Formatea errores exactos de Supabase

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const ODONTOGRAM_THEME_LIGHT = {
  colors: {
    background: '#f8fafc', // slate-50 para integrarse con el modo claro
    panel: '#ffffff', // Fondo blanco limpio para paneles
    card: '#ffffff', // Fondo blanco para tarjetas internas
    text: '#0f172a', // slate-900 para texto principal
    muted: '#64748b', // slate-500 para subtítulos y etiquetas
    line: '#e2e8f0', // slate-200 para bordes discretos
    accent: '#0d9488', // teal-600 como color principal de Odontrace
    accent2: '#14b8a6', // teal-500 como acento secundario
  },
} // Paleta clara del odontograma adaptada a Grupo Dental Alba

const ODONTOGRAM_THEME_DARK = {
  colors: {
    background: '#020617', // slate-950 para integrarse con el fondo oscuro global
    panel: '#0f172a', // slate-900 para paneles laterales y barra superior
    card: '#1e293b', // slate-800 para tarjetas de controles y estados
    text: '#f1f5f9', // slate-100 para texto principal
    muted: '#94a3b8', // slate-400 para etiquetas secundarias
    line: '#334155', // slate-700 para bordes y divisores
    accent: '#14b8a6', // teal-500 con buen contraste sobre fondo oscuro
    accent2: '#2dd4bf', // teal-400 como acento secundario
  },
} // Paleta oscura del odontograma sincronizada con el tema global del panel

const LEYENDA_ESTADOS = [
  { label: 'Sano / Sin hallazgos', swatch: 'bg-slate-200 border-slate-300 dark:bg-slate-600 dark:border-slate-500' },
  { label: 'Caries / Patología', swatch: 'bg-red-500 border-red-600' },
  { label: 'Obturación / Restauración', swatch: 'bg-sky-500 border-sky-600' },
  { label: 'Endodoncia / Conducto', swatch: 'bg-amber-500 border-amber-600' },
  { label: 'Corona / Prótesis / Implante', swatch: 'bg-teal-600 border-teal-700' },
  { label: 'Ausente / Extracción', swatch: 'bg-slate-700 border-slate-800 dark:bg-slate-900 dark:border-slate-600' },
] // Referencias rápidas en español para interpretar los hallazgos del gráfico

const SAVED_NOTICE_DURATION_MS = 3500 // Tiempo (en ms) durante el que se muestra "Odontograma guardado"

// Verifica si el valor guardado en pacientes.odontograma es un JSON válido importable por la librería.
function tieneOdontogramaValido(data) {
  return Boolean(data && typeof data === 'object' && !Array.isArray(data) && data.teeth)
}

// Convierte el snapshot actual del motor a texto JSON para comparar si hubo cambios sin guardar.
function serializeChart(chart) {
  try {
    return JSON.stringify(chart ?? {})
  } catch {
    return '{}'
  }
}

// Detecta si un botón corresponde al tour o al menú de ajustes internos de la librería.
function esBotonOcultoLibreria(btn) {
  if (!btn || btn.closest('[role="dialog"]')) return false

  const label = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''}`.toLowerCase()
  if (
    label.includes('tour') ||
    label.includes('guide') ||
    label.includes('settings') ||
    label.includes('config') ||
    label.includes('ajustes') ||
    btn.hasAttribute('data-tour-trigger')
  ) {
    return true
  }

  const svg = btn.querySelector('svg')
  if (!svg) return false

  const primitives = svg.querySelectorAll('polygon, path, circle, line, rect')
  const hasPlayGeometry = Boolean(
    svg.querySelector('polygon') ||
      Array.from(svg.querySelectorAll('path')).some((p) => {
        const d = (p.getAttribute('d') || '').replace(/\s+/g, '')
        return d.includes('l') && d.includes('z') && primitives.length <= 4
      }),
  )

  const parent = btn.parentElement
  if (!parent) return false
  const siblingButtons = Array.from(parent.querySelectorAll(':scope > button'))
  const isInToolbar = siblingButtons.includes(btn) && siblingButtons.length >= 1

  // Oculta play y engranaje en la barra superior de controles de la librería
  const isGearLike = primitives.length >= 4 && Boolean(svg.querySelector('circle, path'))
  return isInToolbar && (hasPlayGeometry || isGearLike)
}

// Envoltorio interactivo de react-advanced-odontogram conectado al campo pacientes.odontograma (jsonb).
export default function OdontogramaPanel({ paciente, onOdontogramaSaved }) {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const { isDark } = useTheme() // Lee si el panel global está en modo oscuro
  const [saving, setSaving] = useState(false) // Bloquea el botón mientras guarda en Supabase
  const [hasChanges, setHasChanges] = useState(false) // Indica si existen modificaciones sin guardar
  const [savedNoticePatientId, setSavedNoticePatientId] = useState(null) // Guarda el id del paciente recién guardado para no arrastrar el cartel al cambiar
  const [error, setError] = useState(null) // Guarda el error exacto si falla el UPDATE o RLS

  const lastSavedRef = useRef('') // Recuerda el último JSON cargado o guardado para detectar cambios reales
  const hydratingRef = useRef(false) // Evita marcar "sin guardar" mientras se hidrata el paciente
  const savedTimerRef = useRef(null) // Referencia del temporizador que oculta el cartel de guardado

  // Limpia cualquier temporizador activo al desmontar el componente o cambiar de paciente.
  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current)
      }
    }
  }, [paciente?.id])

  // Hidrata el odontograma cuando cambia el paciente seleccionado (ya que la librería usa estado único global).
  useEffect(() => {
    let active = true
    hydratingRef.current = true
    clearSelection()
    resetMouth()

    if (tieneOdontogramaValido(paciente?.odontograma)) {
      try {
        importStatus(paciente.odontograma)
      } catch (importErr) {
        if (active) {
          setError(
            `No se pudo cargar el odontograma guardado: ${importErr.message || 'formato inválido'}.`,
          )
        }
      }
    }

    lastSavedRef.current = serializeChart(getStatusChart())
    hydratingRef.current = false

    // Suscribe a los cambios que el profesional hace sobre los dientes.
    const unsubscribe = onStateChange(() => {
      if (!active || hydratingRef.current) return
      const currentSnapshot = serializeChart(getStatusChart())
      const changed = currentSnapshot !== lastSavedRef.current
      setHasChanges(changed)
      if (changed) {
        setSavedNoticePatientId(null)
      }
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [paciente?.id, paciente?.odontograma])

  // Traduce la etiqueta "Odontogram" y oculta los botones sobrantes (guía y ajustes) de la librería.
  useEffect(() => {
    const scopeEl = document.querySelector('.odontrace-odontogram-scope')
    if (!scopeEl) return

    const syncLibreriaUI = () => {
      const candidates = scopeEl.querySelectorAll('button, [role="tab"], span')
      for (const el of candidates) {
        if (el.childElementCount === 0 && el.textContent?.trim() === 'Odontogram') {
          el.textContent = 'Odontograma'
        }
      }

      const buttons = scopeEl.querySelectorAll('button')
      for (const btn of buttons) {
        if (esBotonOcultoLibreria(btn)) {
          btn.style.setProperty('display', 'none', 'important')
          btn.setAttribute('aria-hidden', 'true')
        }
      }
    }

    syncLibreriaUI()

    const observer = new MutationObserver(() => {
      window.requestAnimationFrame(syncLibreriaUI)
    })
    observer.observe(scopeEl, { childList: true, subtree: true, characterData: true })

    return () => observer.disconnect()
  }, [paciente?.id, isDark])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Serializa el estado actual del odontograma y lo guarda en pacientes.odontograma de Supabase.
  async function handleSave() {
    if (!paciente?.id) return
    setSaving(true)
    setError(null)
    setSavedNoticePatientId(null)

    const payload = getStatusChart()

    const { data, error: saveError } = await supabase
      .from('pacientes')
      .update({ odontograma: payload })
      .eq('id', paciente.id)
      .select('id, odontograma')

    if (saveError) {
      setError(formatSupabaseError(saveError))
      setSaving(false)
      return
    }

    if (!data || data.length === 0) {
      setError(
        'No se pudo guardar el odontograma. Verificá los permisos (RLS) de la tabla pacientes en Supabase.',
      )
      setSaving(false)
      return
    }

    const updated = data[0]
    lastSavedRef.current = serializeChart(payload)
    setHasChanges(false)
    setSavedNoticePatientId(updated.id)
    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current)
    }
    savedTimerRef.current = setTimeout(() => {
      setSavedNoticePatientId((currentId) => (currentId === updated.id ? null : currentId))
    }, SAVED_NOTICE_DURATION_MS)
    setSaving(false)
    onOdontogramaSaved(updated.id, updated.odontograma)
  }

  // Restaura el gráfico al último estado guardado en Supabase descartando los cambios sin guardar.
  function handleRestoreSaved() {
    hydratingRef.current = true
    setError(null)
    clearSelection()
    resetMouth()

    if (tieneOdontogramaValido(paciente?.odontograma)) {
      importStatus(paciente.odontograma)
    }

    lastSavedRef.current = serializeChart(getStatusChart())
    hydratingRef.current = false
    setHasChanges(false)
    setSavedNoticePatientId(null)
  }

  const showSavedNotice =
    savedNoticePatientId !== null && savedNoticePatientId === paciente?.id // Solo visible para el paciente recién guardado

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="min-w-0 space-y-4">
      {/* Barra superior con estado del guardado y botones de acción */}
      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Odontograma interactivo
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Sistema FDI · Idioma español</span>
            {hasChanges ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
                Cambios sin guardar
              </span>
            ) : showSavedNotice ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 font-medium text-teal-700 ring-1 ring-inset ring-teal-600/20 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Odontograma guardado
              </span>
            ) : (
              <span className="text-slate-400 dark:text-slate-500">
                Sin cambios pendientes
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {hasChanges && (
            <button
              type="button"
              onClick={handleRestoreSaved}
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Descartar</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{saving ? 'Guardando...' : 'Guardar odontograma'}</span>
          </button>
        </div>
      </div>

      {/* Alerta de error de guardado o RLS */}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Leyenda didáctica y referencias de colores en español */}
      <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm sm:px-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
            <p>
              Hacé clic en cualquier pieza dental para editar sus superficies,
              hallazgos o diagnósticos en el panel lateral, y doble clic para
              agregar una nota clínica. Recordá pulsar{' '}
              <strong className="font-semibold text-slate-800 dark:text-slate-100">
                Guardar odontograma
              </strong>{' '}
              al finalizar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {LEYENDA_ESTADOS.map(({ label, swatch }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400"
              >
                <span
                  className={`h-2.5 w-2.5 rounded-sm border ${swatch}`}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Contenedor con scope CSS (oculta botones sobrantes y evita doble scroll horizontal) */}
      <div className="odontrace-odontogram-scope min-w-0 max-w-full overflow-x-clip rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <OdontogramShell
            language="es"
            numberingSystem="FDI"
            darkMode={isDark}
            enableNotes
            themeConfig={isDark ? ODONTOGRAM_THEME_DARK : ODONTOGRAM_THEME_LIGHT}
          />
        </div>
      </div>

      <p className="px-1 text-xs text-slate-500 dark:text-slate-400">
        Visualización odontográfica basada en react-advanced-odontogram (v2.9.0,
        licencia MIT, Zoltán Dul); créditos completos en el README.
      </p>
    </div>
  )
}