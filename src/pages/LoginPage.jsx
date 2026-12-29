import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    // Ingreso temporal: en el Paso 8 se reemplaza por supabase.auth.signInWithPassword
    navigate('/panel')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 transition-colors sm:p-6 dark:bg-slate-950">
      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl md:min-h-[560px] md:grid-cols-[1.08fr_1fr] dark:border-slate-800 dark:bg-slate-900">
        {/* Panel izquierdo: identidad de marca en azul petróleo */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#234672] via-[#1E3A5F] to-[#0f233b] p-8 text-white sm:p-10 md:pr-16">
          {/* Marca de agua sutil con el logo oficial */}
          <img
            src="/logoGDA.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -bottom-14 h-72 w-72 opacity-[0.07] brightness-0 invert select-none"
          />

          {/* Encabezado de marca */}
          <div className="relative z-10 flex items-center gap-3">
            <img
              src="/logoGDA.svg"
              alt="Grupo Dental Alba"
              width={40}
              height={40}
              className="h-10 w-10 object-contain brightness-0 invert"
            />
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-white">
                Odontrace
              </p>
              <p className="text-xs text-sky-200/80">Grupo Dental Alba</p>
            </div>
          </div>

          {/* Mensaje principal */}
          <div className="relative z-10 mt-10 md:mt-0 md:pb-8">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Bienvenido de nuevo
            </h1>
            <p className="mt-2 text-xs font-semibold tracking-wider text-sky-200 uppercase">
              Gestión clínica en un solo lugar
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-200/85">
              Accedé a la agenda de turnos, historias clínicas, odontograma y
              caja de ambas sedes.
            </p>
          </div>

          {/* Pie del panel izquierdo */}
          <p className="relative z-10 mt-8 hidden text-xs text-sky-200/70 md:block">
            Bazán y Bustos · Av. Ángel Vicente Peñaloza
          </p>

          {/* Curva divisoria estática (solo escritorio) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 80 600"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-0 -right-px hidden h-full w-16 md:block"
          >
            <path
              d="M80,0 L42,0 C12,110 72,210 38,320 C12,410 56,505 28,600 L80,600 Z"
              className="fill-white dark:fill-slate-900"
            />
          </svg>
        </div>

        {/* Panel derecho: formulario de acceso */}
        <div className="flex flex-col justify-center bg-white p-8 sm:p-10 md:pl-8 dark:bg-slate-900">
          <div className="mx-auto w-full max-w-xs">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Acceso Staff
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Ingreso temporal mientras la autenticación no está activa.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {/* Email */}
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="usuario@grupodentalalba.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1E3A5F] focus:bg-white focus:ring-2 focus:ring-[#1E3A5F]/15 focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:border-sky-400 dark:focus:bg-slate-800 dark:focus:ring-sky-400/20"
                  />
                </div>
              </div>

              {/* Contraseña */}
              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1E3A5F] focus:bg-white focus:ring-2 focus:ring-[#1E3A5F]/15 focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:border-sky-400 dark:focus:bg-slate-800 dark:focus:ring-sky-400/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Botón principal */}
              <button
                type="submit"
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47] active:scale-[0.99] dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                Entrar al Panel
              </button>
            </form>

            <Link
              to="/"
              className="mt-6 inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:text-sky-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Volver al inicio
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}