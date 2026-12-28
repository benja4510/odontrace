import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center transition-colors dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
        {/* Logo SVG oficial de Grupo Dental Alba (misma ruta que SiteHeader / Logo.jsx) */}
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center">
          <img
            src="/logoGDA.svg"
            alt="Grupo Dental Alba"
            width={56}
            height={56}
            className="h-14 w-14 object-contain dark:brightness-0 dark:invert"
          />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Acceso Staff
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Ingreso temporal mientras la autenticación no está activa.
        </p>

        <Link
          to="/panel"
          className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#162C47]"
        >
          Entrar al Panel
        </Link>

        <Link
          to="/"
          className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
