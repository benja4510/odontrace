import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    const prevHtmlBg = document.documentElement.style.backgroundColor
    const prevBodyBg = document.body.style.backgroundColor
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    const prevTheme = metaTheme?.getAttribute('content') ?? null

    document.documentElement.style.backgroundColor = '#1E3A5F'
    document.body.style.backgroundColor = '#1E3A5F'

    let createdMeta = null
    if (metaTheme) {
      metaTheme.setAttribute('content', '#1E3A5F')
    } else {
      createdMeta = document.createElement('meta')
      createdMeta.name = 'theme-color'
      createdMeta.content = '#1E3A5F'
      document.head.appendChild(createdMeta)
    }

    return () => {
      document.documentElement.style.backgroundColor = prevHtmlBg
      document.body.style.backgroundColor = prevBodyBg
      if (metaTheme) {
        if (prevTheme === null) {
          metaTheme.removeAttribute('content')
        } else {
          metaTheme.setAttribute('content', prevTheme)
        }
      } else if (createdMeta) {
        createdMeta.remove()
      }
    }
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    // Ingreso temporal: en el Paso 8 se reemplaza por supabase.auth.signInWithPassword
    navigate('/panel')
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-br from-[#234672] via-[#1E3A5F] to-[#0d1f33] p-4 sm:p-6">
      {/* Tarjeta principal */}
      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-[0_28px_70px_-10px_rgba(2,10,22,0.72)] md:min-h-[560px] md:grid-cols-[1.08fr_1fr] dark:bg-slate-900">
        {/* Panel SVG izquierdo: tonos de azul + franja curva + logo grande abajo y recortado */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-y-0 left-0 h-full w-[57%] opacity-0 md:opacity-100"
        >
          <defs>
            <linearGradient
              id="gda-panel-base"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#193252" />
              <stop offset="55%" stopColor="#1E3A5F" />
              <stop offset="100%" stopColor="#11243b" />
            </linearGradient>

            <linearGradient
              id="gda-band-mid"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#264e7d" stopOpacity="0.9" />
              <stop offset="55%" stopColor="#1E3A5F" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#152d4a" stopOpacity="0.85" />
            </linearGradient>

            <linearGradient
              id="gda-band-edge"
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#2f5f94" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#22446c" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#173150" stopOpacity="0.75" />
            </linearGradient>

            <clipPath id="gda-curve-clip">
              <path d="M0,0 L485,0 C555,140 500,320 435,445 C400,515 395,565 405,600 L0,600 Z" />
            </clipPath>
          </defs>

          {/* Base principal azul petróleo */}
          <path
            d="M0,0 L485,0 C555,140 500,320 435,445 C400,515 395,565 405,600 L0,600 Z"
            fill="url(#gda-panel-base)"
          />

          {/* Capa curva intermedia en otro tono de azul */}
          <path
            d="M355,0 L485,0 C555,140 500,320 435,445 C400,515 395,565 405,600 L300,600 C305,530 330,455 370,375 C425,260 440,120 355,0 Z"
            fill="url(#gda-band-mid)"
            clipPath="url(#gda-curve-clip)"
          />

          {/* Franja curva del borde (tono azul más claro) */}
          <path
            d="M425,0 L485,0 C555,140 500,320 435,445 C400,515 395,565 405,600 L362,600 C360,545 375,480 410,415 C468,295 492,135 425,0 Z"
            fill="url(#gda-band-edge)"
            clipPath="url(#gda-curve-clip)"
          />

          {/* Logo grande translúcido, más abajo y recortado por la curva y el borde inferior */}
          <image
            href="/logoGDA.svg"
            x="175"
            y="290"
            width="370"
            height="370"
            opacity="0.16"
            clipPath="url(#gda-curve-clip)"
            style={{ filter: 'brightness(0) invert(1)' }}
          />
        </svg>

        {/* Panel izquierdo (contenido) */}
        <div className="relative z-10 flex flex-col justify-between bg-gradient-to-br from-[#234672] via-[#1E3A5F] to-[#0f233b] p-8 text-white sm:p-10 md:bg-none md:pr-20">
          {/* Encabezado de marca */}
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

          {/* Texto principal */}
          <div className="mt-10 md:mt-16 md:mb-auto">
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
        </div>

        {/* Panel derecho: formulario de login */}
        <div className="relative z-10 flex flex-col justify-center bg-white p-8 sm:p-10 md:bg-transparent md:pl-6 dark:bg-slate-900">
          <div className="mx-auto w-full max-w-xs">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Acceso Staff
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Ingresá con tu correo para entrar a Odontrace.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-3.5">
              {/* Correo electrónico */}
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

              {/* Contraseña */}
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
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-sky-300"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Recordarme */}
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