import { Link } from 'react-router-dom'
import logoGDA from '../assets/logoGDA.jpg'
import { ArrowLeft } from 'lucide-react'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 overflow-hidden rounded-xl bg-black">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-black">
            <img
                src={logoGDA}
                alt="Grupo Dental Alba"
                className="h-full w-full object-cover"
            />
          </div>
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Acceso Staff
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Ingreso temporal mientras la autenticación no está activa.
        </p>

        <Link
          to="/panel"
          className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-700"
        >
          Entrar al Panel
        </Link>

        <Link
          to="/"
          className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
