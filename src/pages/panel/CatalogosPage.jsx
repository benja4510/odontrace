// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useCallback, useEffect, useState } from 'react' // Hooks de React para pestañas, carga y efectos
import {
  BookOpen, // Ícono de la pestaña Vademécum
  Building2, // Ícono de sucursales
  ClipboardList, // Ícono de tratamientos
  DoorOpen, // Ícono de la pestaña Consultorios
  ShieldCheck, // Ícono de obras sociales
  Stethoscope, // Ícono de odontólogos
} from 'lucide-react'
import { supabase } from '../../supabaseClient' // Cliente de conexión con Supabase
import SucursalesTab from '../../components/catalogos/SucursalesTab' // Gestor CRUD de sucursales
import OdontologosTab from '../../components/catalogos/OdontologosTab' // Gestor CRUD de odontólogos
import ObrasSocialesTab from '../../components/catalogos/ObrasSocialesTab' // Gestor CRUD de obras sociales
import TratamientosTab from '../../components/catalogos/TratamientosTab' // Gestor CRUD de tratamientos
import ErrorAlert from '../../components/catalogos/ErrorAlert' // Banner de error reutilizado
import { formatSupabaseError } from '../../components/catalogos/utils' // Formateador de errores de Supabase

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const TABS = [
  { id: 'sucursales', label: 'Sucursales', icon: Building2 },
  { id: 'odontologos', label: 'Odontólogos', icon: Stethoscope },
  { id: 'obras-sociales', label: 'Obras Sociales', icon: ShieldCheck },
  { id: 'tratamientos', label: 'Tratamientos', icon: ClipboardList },
  { id: 'consultorios', label: 'Consultorios', icon: DoorOpen },
  { id: 'vademecum', label: 'Vademécum', icon: BookOpen },
] // Lista de pestañas disponibles con su identificador, título e ícono

// =========================================================
// BLOQUE 3: COMPONENTES INTERNOS DEMO (consultorios y vademécum)
// =========================================================

function ConsultoriosDemoPanel() {
  const [sucursales, setSucursales] = useState([])
  const [consultorios, setConsultorios] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [savingId, setSavingId] = useState(null)
  const [creating, setCreating] = useState(false)

  const [nuevoSucursalId, setNuevoSucursalId] = useState('')
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [nuevoNumero, setNuevoNumero] = useState('')
  const [nuevoSector, setNuevoSector] = useState('Planta baja')

  const cargarConsultorios = useCallback(async () => {
    setLoading(true)
    setError('')

    const [sucRes, consRes] = await Promise.all([
      supabase.from('sucursales').select('id, nombre').order('nombre'),
      supabase
        .from('consultorios')
        .select('id, sucursal_id, nombre, numero, piso_sector, activo, sucursales(nombre)')
        .order('sucursal_id')
        .order('numero'),
    ])

    const firstErr = sucRes.error || consRes.error
    if (firstErr) {
      setError(formatSupabaseError(firstErr))
    }

    if (!sucRes.error) {
      const listaSuc = sucRes.data || []
      setSucursales(listaSuc)
      if (listaSuc.length > 0) {
        setNuevoSucursalId((prev) => prev || String(listaSuc[0].id))
      }
    }

    if (!consRes.error) {
      setConsultorios(consRes.data || [])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    cargarConsultorios()
  }, [cargarConsultorios])

  function handleFieldChange(id, field, value) {
    setFeedback('')
    setConsultorios((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    )
  }

  async function handleGuardarConsultorio(row) {
    setSavingId(row.id)
    setError('')
    setFeedback('')

    const { error: updErr } = await supabase
      .from('consultorios')
      .update({
        nombre: String(row.nombre || '').trim() || `Consultorio ${row.numero}`,
        numero: Number(row.numero) || 1,
        piso_sector: String(row.piso_sector || '').trim(),
        activo: Boolean(row.activo),
      })
      .eq('id', row.id)

    if (updErr) {
      setError(formatSupabaseError(updErr))
    } else {
      setFeedback(`Consultorio "${row.nombre}" actualizado.`)
    }

    setSavingId(null)
  }

  async function handleCrearConsultorio(e) {
    e.preventDefault()
    if (!nuevoSucursalId) return

    setCreating(true)
    setError('')
    setFeedback('')

    const numeroVal = Number(nuevoNumero) || consultorios.length + 1
    const nombreVal = nuevoNombre.trim() || `Consultorio ${numeroVal}`

    const { error: insErr } = await supabase.from('consultorios').insert({
      sucursal_id: Number(nuevoSucursalId),
      nombre: nombreVal,
      numero: numeroVal,
      piso_sector: nuevoSector.trim() || 'Planta baja',
      activo: true,
    })

    if (insErr) {
      setError(formatSupabaseError(insErr))
    } else {
      setNuevoNombre('')
      setNuevoNumero('')
      setFeedback(`Consultorio "${nombreVal}" agregado.`)
      await cargarConsultorios()
    }

    setCreating(false)
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Consultorios por sede (demo editable)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            2 en Av. Ángel Peñaloza y 4 en Bazán y Bustos, con alta y edición directa.
          </p>
        </div>
        <span className="rounded-full bg-[#eef3f8] px-3 py-1 text-xs font-medium text-[#1E3A5F] dark:bg-[#1E3A5F]/35 dark:text-sky-300">
          {consultorios.length} consultorios
        </span>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      <form onSubmit={handleCrearConsultorio} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <select
          value={nuevoSucursalId}
          onChange={(e) => setNuevoSucursalId(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
        >
          {sucursales.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.nombre}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={nuevoNombre}
          onChange={(e) => setNuevoNombre(e.target.value)}
          placeholder="Nombre (ej.: Consultorio 5)"
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
        />
        <input
          type="number"
          min="1"
          value={nuevoNumero}
          onChange={(e) => setNuevoNumero(e.target.value)}
          placeholder="N.º"
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
        />
        <input
          type="text"
          value={nuevoSector}
          onChange={(e) => setNuevoSector(e.target.value)}
          placeholder="Sector / piso"
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
        />
        <button
          type="submit"
          disabled={creating}
          className="h-9 rounded-lg bg-[#1E3A5F] px-3 text-xs font-medium text-white hover:bg-[#162C47] disabled:opacity-60"
        >
          {creating ? 'Agregando...' : 'Agregar consultorio'}
        </button>
      </form>

      {loading ? (
        <p className="text-xs text-slate-500">Cargando consultorios...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase dark:bg-slate-950/50">
              <tr>
                <th className="px-4 py-2.5">Sede</th>
                <th className="px-4 py-2.5">Nombre</th>
                <th className="px-4 py-2.5">N.º</th>
                <th className="px-4 py-2.5">Sector</th>
                <th className="px-4 py-2.5">Estado</th>
                <th className="px-4 py-2.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {consultorios.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2 text-xs text-slate-600 dark:text-slate-300">
                    {row.sucursales?.nombre || `Sede #${row.sucursal_id}`}
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={row.nombre}
                      onChange={(e) => handleFieldChange(row.id, 'nombre', e.target.value)}
                      className="h-8 w-40 rounded border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      min="1"
                      value={row.numero}
                      onChange={(e) => handleFieldChange(row.id, 'numero', e.target.value)}
                      className="h-8 w-16 rounded border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={row.piso_sector || ''}
                      onChange={(e) => handleFieldChange(row.id, 'piso_sector', e.target.value)}
                      className="h-8 w-32 rounded border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <label className="inline-flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={Boolean(row.activo)}
                        onChange={(e) => handleFieldChange(row.id, 'activo', e.target.checked)}
                      />
                      <span>{row.activo ? 'Activo' : 'Inactivo'}</span>
                    </label>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      disabled={savingId === row.id}
                      onClick={() => handleGuardarConsultorio(row)}
                      className="rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#162C47] disabled:opacity-60"
                    >
                      {savingId === row.id ? 'Guardando...' : 'Guardar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function VademecumDemoPanel() {
  const [obrasSociales, setObrasSociales] = useState([])
  const [selectedOsId, setSelectedOsId] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [savingId, setSavingId] = useState(null)

  const [codigoNuevo, setCodigoNuevo] = useState('')
  const [nombreNuevo, setNombreNuevo] = useState('')
  const [coberturaNueva, setCoberturaNueva] = useState('80')
  const [arancelNuevo, setArancelNuevo] = useState('30000')

  const cargarObrasSociales = useCallback(async () => {
    const { data, error: osErr } = await supabase
      .from('obras_sociales')
      .select('id, nombre, plan')
      .order('nombre')

    if (osErr) {
      setError(formatSupabaseError(osErr))
      setLoading(false)
      return
    }

    const lista = data || []
    setObrasSociales(lista)
    if (lista.length > 0) {
      setSelectedOsId((prev) => prev || String(lista[0].id))
    } else {
      setLoading(false)
    }
  }, [])

  const cargarItems = useCallback(async (osId) => {
    if (!osId) {
      setItems([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    const { data, error: vadErr } = await supabase
      .from('vademecum')
      .select('*')
      .eq('obra_social_id', Number(osId))
      .order('codigo_practica')

    if (vadErr) {
      setError(formatSupabaseError(vadErr))
    } else {
      setItems(data || [])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    cargarObrasSociales()
  }, [cargarObrasSociales])

  useEffect(() => {
    if (selectedOsId) {
      cargarItems(selectedOsId)
    }
  }, [selectedOsId, cargarItems])

  function handleItemChange(id, field, value) {
    setFeedback('')
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    )
  }

  async function handleGuardarItem(item) {
    setSavingId(item.id)
    setError('')
    setFeedback('')

    const pct = Math.min(100, Math.max(0, Number(item.porcentaje_cobertura) || 0))
    const arancel = Math.max(0, Number(item.arancel_referencia) || 0)

    const { error: updErr } = await supabase
      .from('vademecum')
      .update({
        codigo_practica: String(item.codigo_practica || '').trim(),
        nombre_practica: String(item.nombre_practica || '').trim(),
        porcentaje_cobertura: pct,
        arancel_referencia: arancel,
      })
      .eq('id', item.id)

    if (updErr) {
      setError(formatSupabaseError(updErr))
    } else {
      setFeedback(`Práctica ${item.codigo_practica} actualizada.`)
    }

    setSavingId(null)
  }

  async function handleAgregarItem(e) {
    e.preventDefault()
    if (!selectedOsId || !codigoNuevo.trim() || !nombreNuevo.trim()) return

    setError('')
    setFeedback('')

    const { error: insErr } = await supabase.from('vademecum').insert({
      obra_social_id: Number(selectedOsId),
      codigo_practica: codigoNuevo.trim(),
      nombre_practica: nombreNuevo.trim(),
      porcentaje_cobertura: Math.min(100, Math.max(0, Number(coberturaNueva) || 0)),
      arancel_referencia: Math.max(0, Number(arancelNuevo) || 0),
      activo: true,
    })

    if (insErr) {
      setError(formatSupabaseError(insErr))
      return
    }

    setCodigoNuevo('')
    setNombreNuevo('')
    setFeedback('Práctica agregada al vademécum.')
    await cargarItems(selectedOsId)
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Vademécum simple por obra social (demo editable)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Códigos ficticios, cobertura porcentual y arancel de referencia por cobertura.
          </p>
        </div>

        <select
          value={selectedOsId}
          onChange={(e) => setSelectedOsId(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          {obrasSociales.map((os) => (
            <option key={os.id} value={String(os.id)}>
              {os.nombre}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      <form onSubmit={handleAgregarItem} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="text"
          value={codigoNuevo}
          onChange={(e) => setCodigoNuevo(e.target.value)}
          placeholder="Código (ej.: 06.01)"
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
        />
        <input
          type="text"
          value={nombreNuevo}
          onChange={(e) => setNombreNuevo(e.target.value)}
          placeholder="Práctica odontológica"
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
        />
        <input
          type="number"
          min="0"
          max="100"
          value={coberturaNueva}
          onChange={(e) => setCoberturaNueva(e.target.value)}
          placeholder="% Cobertura"
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
        />
        <input
          type="number"
          min="0"
          value={arancelNuevo}
          onChange={(e) => setArancelNuevo(e.target.value)}
          placeholder="Arancel $"
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
        />
        <button
          type="submit"
          className="h-9 rounded-lg bg-[#1E3A5F] px-3 text-xs font-medium text-white hover:bg-[#162C47]"
        >
          Agregar práctica
        </button>
      </form>

      {loading ? (
        <p className="text-xs text-slate-500">Cargando vademécum...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase dark:bg-slate-950/50">
              <tr>
                <th className="px-4 py-2.5">Código</th>
                <th className="px-4 py-2.5">Práctica</th>
                <th className="px-4 py-2.5">% Cobertura</th>
                <th className="px-4 py-2.5">Arancel ref.</th>
                <th className="px-4 py-2.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={item.codigo_practica}
                      onChange={(e) =>
                        handleItemChange(item.id, 'codigo_practica', e.target.value)
                      }
                      className="h-8 w-24 rounded border border-slate-200 px-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={item.nombre_practica}
                      onChange={(e) =>
                        handleItemChange(item.id, 'nombre_practica', e.target.value)
                      }
                      className="h-8 w-64 rounded border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={item.porcentaje_cobertura}
                      onChange={(e) =>
                        handleItemChange(
                          item.id,
                          'porcentaje_cobertura',
                          e.target.value,
                        )
                      }
                      className="h-8 w-20 rounded border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      min="0"
                      value={item.arancel_referencia}
                      onChange={(e) =>
                        handleItemChange(
                          item.id,
                          'arancel_referencia',
                          e.target.value,
                        )
                      }
                      className="h-8 w-28 rounded border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => handleGuardarItem(item)}
                      className="rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#162C47] disabled:opacity-60"
                    >
                      {savingId === item.id ? 'Guardando...' : 'Guardar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

// =========================================================
// BLOQUE 4: PÁGINA CONTENEDORA
// =========================================================

// Página contenedora del módulo de Catálogos que alterna entre sus pestañas.
export default function CatalogosPage() {
  // =========================================================
  // BLOQUE 5: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const [activeTab, setActiveTab] = useState('sucursales') // Guarda el id de la pestaña visible actualmente

  // =========================================================
  // BLOQUE 6: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-6">
      {/* Encabezado de la sección */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Catálogos
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Administrá las sucursales, odontólogos, obras sociales, tratamientos,
          consultorios y vademécum de Grupo Dental Alba.
        </p>
      </div>

      {/* Barra de pestañas */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav
          className="-mb-px flex gap-1 overflow-x-auto sm:gap-2"
          aria-label="Pestañas de catálogos"
          role="tablist"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-sm font-medium transition-colors sm:px-4 ${
                  isActive
                    ? 'border-[#1E3A5F] text-[#1E3A5F] dark:border-sky-400 dark:text-sky-300'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-[#1E3A5F] dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'}`}
                />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Contenido de la pestaña activa */}
      <div>
        {activeTab === 'sucursales' && <SucursalesTab />}
        {activeTab === 'odontologos' && <OdontologosTab />}
        {activeTab === 'obras-sociales' && <ObrasSocialesTab />}
        {activeTab === 'tratamientos' && <TratamientosTab />}
        {activeTab === 'consultorios' && <ConsultoriosDemoPanel />}
        {activeTab === 'vademecum' && <VademecumDemoPanel />}
      </div>
    </div>
  )
}