// =========================================================
// BLOQUE 1: IMPORTS Y SLIDES DEL HERO
// =========================================================

import { useCallback, useEffect, useRef, useState } from 'react' // Hooks para autoplay, pausa y gestos táctiles
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react' // Íconos del carrusel
import { LandingButton } from './LandingButton' // Botón estilizado reutilizable
import { cn, socialLinks } from './siteData' // Helper para combinar clases CSS y enlaces a redes

const slides = [
  {
    id: 'precision',
    title: 'Odontología de precisión',
    accent: 'en cada detalle.',
    image: '/fotobanner.jpeg',
    alt: 'Profesional odontológico examinando la dentadura de una paciente con espejo e instrumental de precisión',
  },
  {
    id: 'estetica',
    title: 'Estética dental y ortodoncia',
    accent: 'personalizada.',
    image: '/fotobanner2.jpeg',
    alt: 'Ortodoncista ajustando brackets en los dientes de una paciente',
    imageClassName: 'saturate-75',
  },
] // Diapositivas principales usando imágenes reales ubicadas en /public

const AUTOPLAY_MS = 6500 // Intervalo automático entre diapositivas (6,5 s)

// =========================================================
// BLOQUE 2: COMPONENTE DE CARRUSEL PRINCIPAL
// =========================================================

// Carrusel principal con reproducción automática, controles de flecha, puntos y soporte táctil (swipe).
export function HeroCarousel() {
  const [index, setIndex] = useState(0) // Índice de la diapositiva visible
  const [playing, setPlaying] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? false
      : true,
  ) // Respeta la preferencia de movimiento reducido del sistema operativo
  const [hovered, setHovered] = useState(false) // Pausa al pasar el mouse
  const [focused, setFocused] = useState(false) // Pausa cuando el foco está dentro
  const touchStart = useRef(null) // Posición inicial del gesto táctil
  const swipeHandled = useRef(false) // Evita clics accidentales tras deslizar en móvil

  // Avanza a la siguiente diapositiva de forma circular.
  const next = useCallback(() => setIndex((current) => (current + 1) % slides.length), [])

  // Retrocede a la diapositiva anterior de forma circular.
  const prev = useCallback(() => setIndex((current) => (current - 1 + slides.length) % slides.length), [])

  // Controla el temporizador automático cuando el carrusel está activo y sin pausa.
  useEffect(() => {
    if (!playing || hovered || focused) return
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % slides.length),
      AUTOPLAY_MS,
    )
    return () => window.clearInterval(timer)
  }, [playing, hovered, focused, index])

  // Guarda el punto inicial del toque para detectar swipe horizontal.
  const handleTouchStart = (event) => {
    swipeHandled.current = false
    if (event.touches.length !== 1) {
      touchStart.current = null
      return
    }
    const touch = event.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY, id: touch.identifier }
  }

  // Evalúa el desplazamiento horizontal al soltar el dedo para cambiar de slide.
  const handleTouchEnd = (event) => {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return

    const touch = Array.from(event.changedTouches).find((t) => t.identifier === start.id)
    if (!touch) return

    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y
    if (Math.abs(deltaX) < 45 || Math.abs(deltaX) <= Math.abs(deltaY)) return

    swipeHandled.current = true
    window.setTimeout(() => {
      swipeHandled.current = false
    }, 400)

    if (deltaX < 0) next()
    else prev()
  }

  // Limpia la referencia si el sistema cancela el gesto táctil.
  const handleTouchCancel = () => {
    touchStart.current = null
  }

  // Cancela clics disparados inmediatamente después de un swipe.
  const handleClickCapture = (event) => {
    if (!swipeHandled.current) return
    event.preventDefault()
    event.stopPropagation()
    swipeHandled.current = false
  }

  // =========================================================
  // BLOQUE 3: RETURN / JSX
  // =========================================================

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label="Novedades de Grupo Dental Alba"
      className="relative h-[calc(75vh-4rem)] min-h-[520px] w-full touch-pan-y overflow-hidden bg-slate-950 select-none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      onClickCapture={handleClickCapture}
    >
      {/* Diapositivas superpuestas con transición de opacidad */}
      {slides.map((slide, slideIndex) => {
        const active = slideIndex === index
        const HeadingTag = slideIndex === 0 ? 'h1' : 'h2'

        return (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${slideIndex + 1} de ${slides.length}: ${slide.title}`}
            aria-hidden={!active}
            inert={!active || undefined}
            className={cn(
              'absolute inset-0 transition-opacity duration-700 ease-out',
              active ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0',
            )}
          >
            {/* Imagen de fondo a pantalla completa */}
            <img
              src={slide.image}
              alt={slide.alt}
              loading={slideIndex === 0 ? 'eager' : 'lazy'}
              className={cn(
                'absolute inset-0 h-full w-full object-cover object-center',
                slide.imageClassName,
              )}
            />

            {/* Gradientes para garantizar legibilidad del título sobre la foto */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent"
            />

            {/* Texto y botones de llamada a la acción (en móvil sin flechas usa margen cómodo; en md+ deja lugar a las flechas) */}
            <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-center px-6 py-14 md:px-20 md:py-20 xl:px-8">
              <div className="max-w-2xl">
                <HeadingTag
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                  className="text-[2.4rem] leading-[1.05] font-normal tracking-tight text-balance text-white sm:text-6xl lg:text-[4.25rem] xl:text-[4.75rem]"
                >
                  {slide.title}{' '}
                  <span className="text-[#b8d0eb]">{slide.accent}</span>
                </HeadingTag>
                <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:items-center md:mt-10 md:gap-3">
                  <LandingButton
                    href="#consulta"
                    className="landing-shadow-card group h-12 justify-between rounded-full bg-[#1E3A5F] pr-1.5 pl-5 text-sm font-semibold text-white hover:bg-[#162C47] sm:justify-center md:h-14 md:pr-2 md:pl-6 md:text-[15px]"
                  >
                    Reservar turno
                    <span
                      aria-hidden="true"
                      className="flex size-8 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 md:size-10"
                    >
                      <ArrowRight className="size-4" />
                    </span>
                  </LandingButton>
                  <LandingButton
                    href="#servicios"
                    variant="outline"
                    className="h-12 rounded-full border-white/40 bg-white/10 px-5 text-sm font-medium text-white backdrop-blur-md hover:border-white/60 hover:bg-white/20 hover:text-white md:h-14 md:px-6 md:text-[15px]"
                  >
                    Ver servicios
                  </LandingButton>
                </div>
                {/* Redes sociales iconos */}
                    <div className="mt-5 flex items-center gap-3 md:mt-6">
                      {/* WhatsApp */}
                      <a
                        href="https://wa.me/5493804665350?text=Hola,%20quisiera%20hacer%20una%20consulta"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="WhatsApp"
                        className="flex size-10 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-[#25D366] hover:bg-[#25D366] active:scale-95 active:border-[#25D366] active:bg-[#25D366]"
                      >
                        <svg className="size-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.81 14.12c-.24.68-1.42 1.31-1.96 1.39-.51.08-1.15.11-1.85-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.04-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.05 1.13 1.01 2.09 1.32 2.38 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.67-.15.27.1 1.73.82 2.03.97.3.15.49.22.57.34.07.13.07.72-.17 1.4Z" />
                        </svg>
                      </a>

                      {/* Instagram */}
                      <a
                        href='https://www.instagram.com/grupodentalalba'
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        className="flex size-10 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-[#E1306C] hover:bg-[#E1306C] active:scale-95 active:border-[#E1306C] active:bg-[#E1306C]"
                      >
                        <svg className="size-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.22.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.05.41 2.22.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.22a3.7 3.7 0 0 1-.9 1.38c-.42.42-.82.68-1.38.9-.42.16-1.05.36-2.22.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.22-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.05-.41-2.22C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.22.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.05-.36 2.22-.41C8.42 2.17 8.8 2.16 12 2.16ZM12 6.84a5.16 5.16 0 1 0 0 10.32 5.16 5.16 0 0 0 0-10.32Zm0 8.52a3.36 3.36 0 1 1 0-6.72 3.36 3.36 0 0 1 0 6.72Zm6.57-8.72a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0Z" />
                        </svg>
                      </a>

                      {/* Facebook */}
                      <a
                        href='https://www.facebook.com/grupodentalalba'
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Facebook"
                        className="flex size-10 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-[#1877F2] hover:bg-[#1877F2] active:scale-95 active:border-[#1877F2] active:bg-[#1877F2]"
                      >
                        <svg className="size-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99C18.34 21.12 22 16.99 22 12Z" />
                        </svg>
                      </a>
                    </div>
              </div>
            </div>
          </div>
        )
      })}

      {/* Flechas laterales: ocultas en móvil (< 768px) y siempre visibles en md+ (sin .hidden por conflicto con el CSS del odontograma) */}
      <button
        type="button"
        onClick={prev}
        aria-label="Slide anterior"
        className="landing-hero-arrow absolute top-1/2 left-4 z-20 h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-black/55 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Slide siguiente"
        className="landing-hero-arrow absolute top-1/2 right-4 z-20 h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-black/55 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>

      {/* Indicadores inferiores de diapositiva */}
      <div className="absolute inset-x-0 bottom-6 z-20 flex items-center justify-center md:bottom-8">
        {slides.map((slide, slideIndex) => {
          const active = slideIndex === index
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => setIndex(slideIndex)}
              aria-label={`Ir al slide ${slideIndex + 1}: ${slide.title}`}
              aria-current={active ? 'true' : undefined}
              className="group flex h-9 cursor-pointer items-center rounded-full px-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <span
                className={cn(
                  'block h-2 rounded-full transition-all duration-300',
                  active ? 'w-9 bg-white' : 'w-2 bg-white/45 group-hover:bg-white/75',
                )}
              />
            </button>
          )
        })}
      </div>

      {/* Botón para pausar o reanudar el autoplay */}
      <button
        type="button"
        onClick={() => setPlaying((value) => !value)}
        aria-label={playing ? 'Pausar carrusel' : 'Reanudar carrusel'}
        className="absolute right-4 bottom-6 z-20 flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md transition-all hover:bg-white/30 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 md:right-8 md:bottom-8"
      >
        {playing ? (
          <Pause className="size-4" aria-hidden="true" />
        ) : (
          <Play className="size-4" aria-hidden="true" />
        )}
      </button>
    </div>
  )
}
