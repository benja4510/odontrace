import { useSede } from '../../context/SedeContext'

export default function HistoriaClinicaPage() {
  const { sede } = useSede()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Historia Clínica
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Registro de evoluciones, diagnósticos y odontogramas.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm text-slate-500">
          Sede seleccionada:{' '}
          <span className="font-medium text-slate-900">{sede}</span>
        </p>
      </div>
    </div>
  )
}
