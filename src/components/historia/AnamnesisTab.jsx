// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useCallback, useEffect, useState } from 'react' // Hooks de React para carga y estado del formulario
import {
  AlertTriangle, // Ícono para destacar alergias o condiciones clínicas
  CheckCircle2, // Confirmación visual al guardar
  ClipboardList, // Ícono de cabecera de ficha clínica
  Loader2, // Indicador de carga o guardado
  Save, // Ícono del botón guardar
} from 'lucide-react'
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import ErrorAlert from '../catalogos/ErrorAlert' // Banner de error reutilizado
import { formatSupabaseError } from '../catalogos/utils' // Formateador de errores de Supabase

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES
// =========================================================

const EMPTY_FORM = {
  enfermedades: '',
  medicacion: '',
  alergias: '',
  cirugias: '',
  embarazo: false,
  embarazo_detalle: '',
  tabaquismo: false,
  tabaquismo_detalle: '',
  observaciones: '',
}

function normalizePacienteId(paciente) {
  if (!paciente?.id && paciente?.id !== 0) return null
  const num = Number(paciente.id)
  return Number.isNaN(num) ? paciente.id : num
}

// =========================================================
// BLOQUE 3: COMPONENTE PRINCIPAL
// =========================================================

export default function AnamnesisTab({ paciente, onSaved }) {
  const pacienteId = normalizePacienteId(paciente)

  const [form, setForm] = useState(EMPTY_FORM) // Campos editables de la anamnesis
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null) // Timestamp guardado en BD
  const [loading, setLoading] = useState(false) // Carga inicial del registro
  const [saving, setSaving] = useState(false) // Guardado en Supabase
  const [error, setError] = useState(null) // Error visible
  const [savedMessage, setSavedMessage] = useState('') // Feedback temporal de guardado

  const cargarAnamnesis = useCallback(async () => {
    if (!pacienteId) {
      setForm(EMPTY_FORM)
      setUltimaActualizacion(null)
      return
    }

    setLoading(true)
    setError(null)
    setSavedMessage('')

    const { data, error: fetchError } = await supabase
      .from('anamnesis')
      .select('*')
      .eq('paciente_id', pacienteId)
      .maybeSingle()

    if (fetchError) {
      setError(formatSupabaseError(fetchError))
      setLoading(false)
      return
    }

    if (data) {
      setForm({
        enfermedades: data.enfermedades ?? '',
        medicacion: data.medicacion ?? '',
        alergias: data.alergias ?? paciente?.alergias ?? '',
        cirugias: data.cirugias ?? '',
        embarazo: Boolean(data.embarazo),
        embarazo_detalle: data.embarazo_detalle ?? '',
        tabaquismo: Boolean(data.tabaquismo),
        tabaquismo_detalle: data.tabaquismo_detalle ?? '',
        observaciones: data.observaciones ?? '',
      })
      setUltimaActualizacion(data.updated_at || null)
    } else {
      // Precarga alergias del legajo si ya existían en pacientes para facilitar la demo
      setForm({
        ...EMPTY_FORM,
        alergias: paciente?.alergias ?? '',
      })
      setUltimaActualizacion(null)
    }

    setLoading(false)
  }, [pacienteId, paciente?.alergias])

  useEffect(() => {
    cargarAnamnesis()
  }, [cargarAnamnesis])

  function handleFieldChange(field, value) {
    setSavedMessage('')
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!pacienteId) return

    setSaving(true)
    setError(null)
    setSavedMessage('')

    const ahoraIso = new Date().toISOString()
    const payload = {
      paciente_id: pacienteId,
      enfermedades: form.enfermedades.trim(),
      medicacion: form.medicacion.trim(),
      alergias: form.alergias.trim(),
      cirugias: form.cirugias.trim(),
      embarazo: Boolean(form.embarazo),
      embarazo_detalle: form.embarazo ? form.embarazo_detalle.trim() : '',
      tabaquismo: Boolean(form.tabaquismo),
      tabaquismo_detalle: form.tabaquismo ? form.tabaquismo_detalle.trim() : '',
      observaciones: form.observaciones.trim(),
      updated_at: ahoraIso,
    }

    const { data, error: upsertError } = await supabase
      .from('anamnesis')
      .upsert(payload, { onConflict: 'paciente_id' })
      .select('*')
      .single()

    if (upsertError) {
      setError(formatSupabaseError(upsertError))
      setSaving(false)
      return
    }

    // Mantiene sincronizada la alerta de alergias del encabezado en HistoriaClinicaPage
    await supabase
      .from('pacientes')
      .update({ alergias: payload.alergias || null })
      .eq('id', pacienteId)

    setUltimaActualizacion(data?.updated_at || ahoraIso)
    setSavedMessage('Anamnesis guardada correctamente.')
    setSaving(false)

    if (onSaved) {
      onSaved(pacienteId, payload.alergias)
    }
  }

  if (!pacienteId) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Seleccioná un paciente para editar su anamnesis.
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        <Loader2 className="h-4 w-4 animate-spin text-[#1E3A5F] dark:text-sky-400" />
        <span>Cargando ficha de anamnesis...</span>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef3f8] text-[#1E3A5F] dark:bg-[#1E3A5F]/35 dark:text-sky-300">
            <ClipboardList className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Anamnesis médica y odontológica
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Datos editables de antecedentes del paciente (modo demostración).
            </p>
          </div>
        </div>

        {ultimaActualizacion && (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            Actualizada:{' '}
            {new Date(ultimaActualizacion).toLocaleString('es-AR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        )}
      </div>

      <ErrorAlert message={error} onClose={() => setError(null)} />

      {savedMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMessage}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Enfermedades / Antecedentes sistémicos
          </label>
          <textarea
            rows={3}
            value={form.enfermedades}
            onChange={(e) => handleFieldChange('enfermedades', e.target.value)}
            placeholder="Ej.: Hipertensión controlada, diabetes tipo 2..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>Alergias</span>
          </label>
          <textarea
            rows={3}
            value={form.alergias}
            onChange={(e) => handleFieldChange('alergias', e.target.value)}
            placeholder="Ej.: Penicilina, látex, anestésicos con epinefrina..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Medicación actual
          </label>
          <textarea
            rows={3}
            value={form.medicacion}
            onChange={(e) => handleFieldChange('medicacion', e.target.value)}
            placeholder="Fármacos, dosis o anticoagulantes..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Cirugías previas
          </label>
          <textarea
            rows={3}
            value={form.cirugias}
            onChange={(e) => handleFieldChange('cirugias', e.target.value)}
            placeholder="Intervenciones quirúrgicas relevantes..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Factores específicos: embarazo y tabaquismo */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={form.embarazo}
              onChange={(e) => handleFieldChange('embarazo', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
            />
            <span>Embarazo</span>
          </label>
          {form.embarazo && (
            <input
              type="text"
              value={form.embarazo_detalle}
              onChange={(e) => handleFieldChange('embarazo_detalle', e.target.value)}
              placeholder="Trimestre o indicación obstétrica (opcional)"
              className="mt-2.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={form.tabaquismo}
              onChange={(e) => handleFieldChange('tabaquismo', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
            />
            <span>Tabaquismo</span>
          </label>
          {form.tabaquismo && (
            <input
              type="text"
              value={form.tabaquismo_detalle}
              onChange={(e) => handleFieldChange('tabaquismo_detalle', e.target.value)}
              placeholder="Frecuencia diaria aproximada (ej.: 5 cigarrillos/día)"
              className="mt-2.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          )}
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          Observaciones adicionales
        </label>
        <textarea
          rows={2}
          value={form.observaciones}
          onChange={(e) => handleFieldChange('observaciones', e.target.value)}
          placeholder="Notas complementarias para el profesional..."
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? 'Guardando...' : 'Guardar anamnesis'}</span>
        </button>
      </div>
    </form>
  )
}