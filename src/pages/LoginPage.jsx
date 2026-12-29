import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Lock, Mail } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    // Ingreso temporal: en el Paso 8 se reemplaza por supabase.auth.signInWithPassword
    navigate('/panel')
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#234672] via-[#1E3A5F] to-[#0f233b] p-4 sm:p-6">
      {/* Círculos sutiles en el fondo general (igual que la referencia) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-white/[0.04]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -bottom-28 h-96 w-96 rounded-full bg-sky-300/[0.06]"
      />

      {/* Tarjeta principal */}
      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl md:min-h-[560px] md:grid-cols-[1.08fr_1fr] dark:bg-slate-900">
        {/* Forma semicircular azul petróleo de fondo (solo escritorio, sin .hidden por conflicto con el odontograma) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-y-0 left-0 h-full w-[56%] opacity-0 md:opacity-100"
        >
          <defs>
            <linearGradient id="gda-login-blob" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#264c7a" />
              <stop offset="55%" stopColor="#1E3A5F" />
              <stop offset="100%" stopColor="#132944" />
            </linearGradient>
          </defs>
          <path
            d="M0,0 L465,0 C555,150 515,390 345,465 C220,520 110,525 0,485 Z"
            fill="url(#gda-login-blob)"
          />
        </svg>

        {/* Panel izquierdo */}
        <div className="relative z-10 flex flex-col justify-between bg-gradient-to-br from-[#234672] via-[#1E3A5F] to-[#0f233b] p-8 text-white sm:p-10 md:bg-none md:pr-16">
          {/* Logo superior izquierdo */}
          <div className="flex items-center gap-2.5">
            <img
              src="/logoGDA.svg"
              alt="Grupo Dental Alba"
              width={32}
              height={32}
              className="h-8 w-8 object-contain brightness-0 invert"
            />
            <span className="text-base font-semibold tracking-tight text-white">
              Grupo Dental Alba
            </span>
          </div>

         {/* Texto principal en la parte media-alta */}
          <div className="mt-10 md:mt-12 md:mb-auto">
            <h1 className="text-2xl font-extrabold tracking-tight text-white uppercase sm:text-[1.65rem] md:whitespace-nowrap">
              Bienvenido de nuevo
            </h1>
            <p className="mt-2 text-xs font-semibold tracking-wider text-sky-200 uppercase">
              Gestión clínica en un solo lugar
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-200/90">
              Turnos, historias clínicas, odontograma y caja de ambas sedes en
              un solo panel.
            </p>
          </div>

         {/* Logo grande dentro del medio círculo (debajo del texto en escritorio) */}
          <div className="pointer-events-none relative mt-4 flex items-center justify-start opacity-0 select-none md:mb-16 md:pl-6 md:opacity-100">
            <img
              src="/logoGDA.svg"
              alt=""
              aria-hidden="true"
              className="h-32 w-32 object-contain opacity-90 brightness-0 invert drop-shadow-[0_12px_28px_rgba(0,0,0,0.28)]"
            />
          </div>
        </div>
        {/* Panel derecho: formulario de login */}
        <div className="relative z-10 flex flex-col justify-center bg-white p-8 sm:p-10 md:bg-transparent md:pl-8 dark:bg-slate-900">
          <div className="mx-auto w-full max-w-xs">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Acceso Staff
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Ingresá con tu correo para entrar a Odontrace.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-3.5">
              {/* Campo Correo electrónico (estilo integrado como en la referencia) */}
              <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-100/80 px-3.5 py-2.5 transition-colors focus-within:border-[#1E3A5F] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1E3A5F]/15 dark:border-slate-700 dark:bg-slate-800/80 dark:focus-within:border-sky-400">
                <Mail
                  className="h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="login-email"
                    className="block text-[10px] font-medium text-slate-500 dark:text-slate-400"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="usuario@grupodentalalba.com"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Campo Contraseña con botón VER / OCULTAR */}
              <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-100/80 px-3.5 py-2.5 transition-colors focus-within:border-[#1E3A5F] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1E3A5F]/15 dark:border-slate-700 dark:bg-slate-800/80 dark:focus-within:border-sky-400">
                <Lock
                  className="h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="login-password"
                    className="block text-[10px] font-medium text-slate-500 dark:text-slate-400"
                  >
                    Contraseña
                  </label>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="cursor-pointer px-1 text-[11px] font-bold tracking-wide text-[#1E3A5F] uppercase transition-colors hover:text-[#162C47] dark:text-sky-300 dark:hover:text-sky-200"
                >
                  {showPassword ? 'Ocultar' : 'Ver'}
                </button>
              </div>

              {/* Recordarme / ¿Olvidaste tu contraseña? */}
              <div className="flex items-center justify-between pt-1 text-xs">
                <label className="flex cursor-pointer items-center gap-2 text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#1E3A5F]"
                  />
                  Recordarme
                </label>
                <span className="font-medium text-[#1E3A5F] dark:text-sky-300">
                  Acceso interno
                </span>
              </div>

              {/* Botón principal */}
              <button
                type="submit"
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-[#234672] to-[#1E3A5F] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#1E3A5F]/20 transition-all hover:from-[#1E3A5F] hover:to-[#132944] active:scale-[0.99] dark:from-sky-600 dark:to-sky-700"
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