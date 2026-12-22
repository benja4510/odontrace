import { Link } from 'react-router-dom'
import logoGDA from '../assets/logoGDA.jpg'

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 overflow-hidden rounded-xl bg-black">
          <img
            src={logoGDA}
            alt="Grupo Dental Alba"
            className="h-full w-full object-cover"
          />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Grupo Dental Alba
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Odontrace
        </p>
        <Link
          to="/login"
          className="mt-8 inline-flex w-full items-center justify-center rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-700"
        >
          Acceso Staff
        </Link>
      </div>
    </div>
  )
}
