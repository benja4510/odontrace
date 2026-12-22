export default function EstadoBadge({ activo, labels = { true: 'Activo', false: 'Inactivo' } }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        activo
          ? 'bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/20'
          : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${activo ? 'bg-teal-600' : 'bg-slate-400'}`}
      />
      {activo ? labels.true : labels.false}
    </span>
  )
}
