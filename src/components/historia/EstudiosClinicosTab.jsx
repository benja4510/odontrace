// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useCallback, useEffect, useState } from 'react' // Hooks de React para estado y carga
import { CheckCircle2, ExternalLink, FileImage, Loader2, Send, Upload } from 'lucide-react' // Íconos de la pestaña
import { supabase } from '../../supabaseClient' // Cliente de Supabase
import { useSede } from '../../context/SedeContext' // Contexto de sucursal activa y lista de sedes
import ErrorAlert from '../catalogos/ErrorAlert' // Banner de error reutilizado
import { formatSupabaseError } from '../catalogos/utils' // Formateador de errores de Supabase

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES
// =========================================================

const TIPOS_ESTUDIO = [
  { value: 'panoramica', label: 'Panorámica' },
  { value: 'periapical_rvg', label: 'Periapical RVG' },
  { value: 'cbct', label: 'CBCT / Tomografía' },
  { value: 'otro', label: 'Otro adjunto' },
] // Catálogo de tipos radiológicos soportados

const MAX_FILE_BYTES = 15 * 1024 * 1024 // Límite máximo por placa/archivo (15 MB)
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]) // Formatos permitidos por la tabla y el bucket

// Normaliza el nombre del archivo para evitar caracteres conflictivos en Storage.
function sanitizeFileName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_')
}

// Formatea el tamaño en bytes a una etiqueta legible.
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// =========================================================
// BLOQUE 3: COMPONENTE PRINCIPAL
// =========================================================

export default function EstudiosClinicosTab({ paciente, rol = 'admin' }) {
  const { sede, sedes } = useSede() // Sede activa y sedes configuradas en Odontrace
  const listaSedes = Array.isArray(sedes) && sedes.length > 0 ? sedes : [sede].filter(Boolean)
  const otrasSedes = listaSedes.filter((item) => item !== sede)

  const [estudios, setEstudios] = useState([]) // Historial de estudios y pedidos del paciente
  const [urlsFirmadas, setUrlsFirmadas] = useState({}) // Mapa storage_path -> signedUrl temporal
  const [loading, setLoading] = useState(false) // Estado de carga del listado
  const [submitting, setSubmitting] = useState(false) // Estado de subida + inserción
  const [updatingId, setUpdatingId] = useState(null) // ID del estudio que se está marcando como recibido
  const [error, setError] = useState(null) // Mensaje de error visible

  const [tipoEstudio, setTipoEstudio] = useState('panoramica') // Tipo seleccionado
  const [sedeDestino, setSedeDestino] = useState(otrasSedes[0] || sede || '') // Sede que recibirá el pedido
  const [notas, setNotas] = useState('') // Observación clínica opcional
  const [archivo, setArchivo] = useState(null) // Archivo seleccionado para subir

  const canMarcarCompletado = rol === 'admin' || rol === 'odontologo' // Permiso clínico para cerrar pedidos
  const pacienteIdNormalizado =
    paciente?.id === undefined || paciente?.id === null || paciente?.id === ''
      ? null
      : Number.isNaN(Number(paciente.id))
        ? paciente.id
        : Number(paciente.id)

  useEffect(() => {
    if (otrasSedes.length > 0 && !otrasSedes.includes(sedeDestino)) {
      setSedeDestino(otrasSedes[0])
    } else if (!sedeDestino && listaSedes.length > 0) {
      setSedeDestino(listaSedes[0])
    }
  }, [sede, listaSedes, otrasSedes, sedeDestino])

  const cargarEstudios = useCallback(async () => {
    if (!pacienteIdNormalizado) {
      setEstudios([])
      setUrlsFirmadas({})
      return
    }

    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('estudios_radiologicos')
      .select('*')
      .eq('paciente_id', pacienteIdNormalizado)
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(formatSupabaseError(fetchError))
      setLoading(false)
      return
    }

    const filas = data || []
    setEstudios(filas)

    if (filas.length > 0) {
      const paths = filas.map((fila) => fila.storage_path).filter(Boolean)
      const { data: signedList } = await supabase.storage
        .from('estudios-clinicos')
        .createSignedUrls(paths, 300) // URL firmada válida por 5 minutos

      const mapa = {}
      for (const item of signedList || []) {
        if (item.path && item.signedUrl) {
          mapa[item.path] = item.signedUrl
        }
      }
      setUrlsFirmadas(mapa)
    } else {
      setUrlsFirmadas({})
    }

    setLoading(false)
  }, [pacienteIdNormalizado])

  useEffect(() => {
    cargarEstudios()
  }, [cargarEstudios])

  async function handleCrearPedidoYAdjunto(e) {
    e.preventDefault()
    if (!pacienteIdNormalizado) return

    if (!archivo) {
      setError('Seleccioná una placa (JPG, PNG, WebP) o PDF para vincular al legajo.')
      return
    }

    if (!ALLOWED_MIME_TYPES.has(archivo.type)) {
      setError('Formato no permitido. Usá JPG, PNG, WebP o PDF.')
      return
    }

    if (archivo.size <= 0 || archivo.size > MAX_FILE_BYTES) {
      setError('El archivo debe pesar entre 1 byte y 15 MB.')
      return
    }

    setSubmitting(true)
    setError(null)

    const { data: authData, error: authError } = await supabase.auth.getUser()
    const userId = authData?.user?.id

    if (authError || !userId) {
      setError('Sesión no válida. Volvé a iniciar sesión.')
      setSubmitting(false)
      return
    }

    const storagePath = `pacientes/${pacienteIdNormalizado}/${Date.now()}-${sanitizeFileName(archivo.name)}`

    const { error: uploadError } = await supabase.storage
      .from('estudios-clinicos')
      .upload(storagePath, archivo, {
        contentType: archivo.type,
        upsert: false,
      })

    if (uploadError) {
      setError(formatSupabaseError(uploadError))
      setSubmitting(false)
      return
    }

    const { error: insertError } = await supabase
      .from('estudios_radiologicos')
      .insert({
        paciente_id: pacienteIdNormalizado,
        sede_origen: sede || 'Sucursal 1',
        sede_destino: sedeDestino || sede || 'Sucursal 2',
        tipo_estudio: tipoEstudio,
        storage_path: storagePath,
        nombre_archivo: archivo.name,
        mime_type: archivo.type,
        tamano_bytes: archivo.size,
        notas: notas.trim() || null,
        estado_pedido: 'pendiente',
        solicitado_por: userId,
      })

    if (insertError) {
      await supabase.storage.from('estudios-clinicos').remove([storagePath])
      setError(formatSupabaseError(insertError))
      setSubmitting(false)
      return
    }

    setArchivo(null)
    setNotas('')
    setSubmitting(false)
    await cargarEstudios()
  }

  async function handleMarcarCompletado(estudioId) {
    if (!canMarcarCompletado || !estudioId) return
    setUpdatingId(estudioId)
    setError(null)

    const { data: authData } = await supabase.auth.getUser()
    const { error: updateError } = await supabase
      .from('estudios_radiologicos')
      .update({
        estado_pedido: 'completado',
        atendido_por: authData?.user?.id || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', estudioId)

    if (updateError) {
      setError(formatSupabaseError(updateError))
      setUpdatingId(null)
      return
    }

    setUpdatingId(null)
    await cargarEstudios()
  }

  return (
    <div className="space-y-4">
      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Formulario de vinculación de placa y pedido inter-sede */}
      <form
        onSubmit={handleCrearPedidoYAdjunto}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Tipo de estudio
          </label>
          <select
            value={tipoEstudio}
            onChange={(e) => setTipoEstudio(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {TIPOS_ESTUDIO.map((tipo) => (
              <option key={tipo.value} value={tipo.value}>
                {tipo.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Sede destino
          </label>
          <select
            value={sedeDestino}
            onChange={(e) => setSedeDestino(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {listaSedes.map((nombreSede) => (
              <option key={nombreSede} value={nombreSede}>
                {nombreSede}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Placa / Archivo (JPG, PNG, WebP, PDF)
          </label>
          <label className="mt-1 flex h-10 cursor-pointer items-center gap-2 truncate rounded-lg border border-dashed border-slate-300 px-3 text-xs text-slate-600 transition-colors hover:border-[#1E3A5F] dark:border-slate-700 dark:text-slate-300">
            <Upload className="h-4 w-4 shrink-0 text-[#1E3A5F] dark:text-sky-400" />
            <span className="truncate">
              {archivo ? `${archivo.name} (${formatBytes(archivo.size)})` : 'Seleccionar archivo'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="sr-only"
              onChange={(e) => setArchivo(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div className="flex flex-col justify-end">
          <button
            type="submit"
            disabled={submitting || !pacienteIdNormalizado}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white transition-colors hover:bg-[#162c47] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>{submitting ? 'Vinculando...' : 'Vincular y enviar'}</span>
          </button>
        </div>

        <div className="sm:col-span-2 lg:col-span-4">
          <input
            type="text"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Observación clínica o referencia del pedido (opcional)"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </form>

      {/* Listado de estudios del legajo */}
      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Cargando estudios del legajo...</span>
        </div>
      ) : estudios.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No hay radiografías ni pedidos vinculados para este paciente.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {estudios.map((estudio) => {
            const url = urlsFirmadas[estudio.storage_path]
            const esPdf = estudio.mime_type === 'application/pdf'
            const etiquetaTipo =
              TIPOS_ESTUDIO.find((item) => item.value === estudio.tipo_estudio)?.label ||
              estudio.tipo_estudio

            return (
              <article
                key={estudio.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileImage className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {etiquetaTipo}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        estudio.estado_pedido === 'completado'
                          ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                      }`}
                    >
                      {estudio.estado_pedido === 'completado' ? 'Completado' : 'Pendiente'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {estudio.sede_origen} → {estudio.sede_destino} · {estudio.nombre_archivo} (
                    {formatBytes(estudio.tamano_bytes)})
                  </p>
                  {estudio.notas && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">{estudio.notas}</p>
                  )}

                  {url && !esPdf && (
                    <img
                      src={url}
                      alt={estudio.nombre_archivo}
                      className="mt-2 h-44 w-full rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
                    >
                      <span>Abrir {esPdf ? 'PDF' : 'placa'}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">Enlace expirado, recargá</span>
                  )}

                  {canMarcarCompletado && estudio.estado_pedido !== 'completado' && (
                    <button
                      type="button"
                      disabled={updatingId === estudio.id}
                      onClick={() => handleMarcarCompletado(estudio.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-60"
                    >
                      {updatingId === estudio.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>Marcar recibido</span>
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}