import { useState } from 'react'
import { Building2, ClipboardList, ShieldCheck, Stethoscope } from 'lucide-react'
import SucursalesTab from '../../components/catalogos/SucursalesTab'
import OdontologosTab from '../../components/catalogos/OdontologosTab'
import ObrasSocialesTab from '../../components/catalogos/ObrasSocialesTab'
import TratamientosTab from '../../components/catalogos/TratamientosTab'

const TABS = [
  { id: 'sucursales', label: 'Sucursales', icon: Building2 },
  { id: 'odontologos', label: 'Odontólogos', icon: Stethoscope },
  { id: 'obras-sociales', label: 'Obras Sociales', icon: ShieldCheck },
  { id: 'tratamientos', label: 'Tratamientos', icon: ClipboardList },
]

export default function CatalogosPage() {
  const [activeTab, setActiveTab] = useState('sucursales')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Catálogos
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Administrá las sucursales, odontólogos, obras sociales y tratamientos
          de Clínica Dental Alba.
        </p>
      </div>

      {/* Pestañas */}
      <div className="border-b border-slate-200">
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
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`}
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
      </div>
    </div>
  )
}
