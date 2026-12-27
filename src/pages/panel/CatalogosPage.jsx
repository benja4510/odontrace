// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useState } from 'react' // Hook de React para recordar qué pestaña está seleccionada
import { Building2, ClipboardList, ShieldCheck, Stethoscope } from 'lucide-react' // Íconos de cada pestaña
import SucursalesTab from '../../components/catalogos/SucursalesTab' // Gestor CRUD de sucursales
import OdontologosTab from '../../components/catalogos/OdontologosTab' // Gestor CRUD de odontólogos
import ObrasSocialesTab from '../../components/catalogos/ObrasSocialesTab' // Gestor CRUD de obras sociales
import TratamientosTab from '../../components/catalogos/TratamientosTab' // Gestor CRUD de tratamientos

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const TABS = [
  { id: 'sucursales', label: 'Sucursales', icon: Building2 },
  { id: 'odontologos', label: 'Odontólogos', icon: Stethoscope },
  { id: 'obras-sociales', label: 'Obras Sociales', icon: ShieldCheck },
  { id: 'tratamientos', label: 'Tratamientos', icon: ClipboardList },
] // Lista de pestañas disponibles con su identificador, título e ícono

// Página contenedora del módulo de Catálogos que alterna entre sus cuatro pestañas.
export default function CatalogosPage() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const [activeTab, setActiveTab] = useState('sucursales') // Guarda el id de la pestaña visible actualmente

  // =========================================================
  // BLOQUE 4: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-6">
      {/* Encabezado de la sección */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Catálogos
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Administrá las sucursales, odontólogos, obras sociales y tratamientos
          de Grupo Dental Alba.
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
                    ? 'border-teal-600 text-teal-700 dark:border-teal-500 dark:text-teal-400'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400 dark:text-slate-500'}`}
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
