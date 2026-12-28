// =========================================================
// BLOQUE 1: IMPORTS Y LOGOS DE OBRAS SOCIALES
// =========================================================

import { useState } from 'react' // Hook para recordar qué logo se tocó en móvil
import { Check } from 'lucide-react' // Ícono de verificación para la píldora inferior
import { cn } from './siteData' // Helper para combinar clases CSS

const insurers = [
  { id: 'osde', name: 'OSDE', src: '/logos/osde.png', sizeClass: 'max-h-10 max-w-[130px]' },
  { id: 'osunlar', name: 'OSUNLaR', src: '/logos/osunlar.png', sizeClass: 'max-h-12 max-w-[130px]' },
  { id: 'apos', name: 'APOS', src: '/logos/apos.png', sizeClass: 'max-h-10 max-w-[130px]' },
  { id: 'pami', name: 'PAMI', src: '/logos/pami.png', sizeClass: 'max-h-10 max-w-[130px]' },
] // Logos reales de coberturas ubicados en /public/logos/

// =========================================================
// BLOQUE 2: COMPONENTE DE OBRAS SOCIALES Y COBERTURAS
// =========================================================

// Muestra la sección centrada con título, 4 logos (táctiles en móvil y hover en escritorio) y píldora inferior.
export function InsurersSection() {
  const [activeId, setActiveId] = useState(null) // Id de la obra social activa al tocar en móvil

  // Alterna el estado a color del logo tocado en móvil; al tocar otro, el anterior vuelve a gris.
  function handleToggleLogo(id) {
    setActiveId((current) => (current === id ? null : id))
  }

  return (
    <section
      id="obras-sociales"
      aria-label="Obras sociales y coberturas"
      className="scroll-mt-24 bg-white pb-20 md:pb-28"
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="rounded-[2rem] border border-[#c5d3e3]/70 bg-[#eef3f8]/70 px-6 py-12 text-center md:px-12 md:py-14">
          {/* Título y subtítulo centrados */}
          <div className="mx-auto max-w-2xl">
            <h2 className="font-landing-display text-3xl leading-tight font-semibold tracking-tight text-balance text-slate-900 md:text-[2.1rem]">
              Obras sociales y coberturas
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
              Trabajamos con las principales coberturas. Traé tu credencial y te
              confirmamos el alcance antes de comenzar el tratamiento.
            </p>
          </div>

          {/* Fila de 4 logos reales: a color al tocar en móvil, y al hacer hover en escritorio */}
          <ul className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            {insurers.map((insurer) => {
              const isActive = activeId === insurer.id
              return (
                <li key={insurer.id}>
                  <button
                    type="button"
                    onClick={() => handleToggleLogo(insurer.id)}
                    aria-pressed={isActive}
                    aria-label={`Ver cobertura ${insurer.name}`}
                    className="flex h-24 w-full cursor-pointer items-center justify-center rounded-2xl border border-[#1E3A5F]/10 bg-white/70 p-5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/30 md:cursor-default"
                  >
                    <img
                      src={insurer.src}
                      alt={`Logo de ${insurer.name}`}
                      loading="lazy"
                      className={cn(
                        'object-contain transition-all duration-300',
                        isActive
                          ? 'grayscale-0 opacity-100 md:grayscale md:opacity-75 md:hover:grayscale-0 md:hover:opacity-100'
                          : 'grayscale opacity-75 hover:grayscale-0 hover:opacity-100',
                        insurer.sizeClass,
                      )}
                    />
                  </button>
                </li>
              )
            })}
          </ul>

          {/* Píldora inferior centrada de atención particular */}
          <div className="mt-9 flex justify-center">
            <p className="landing-shadow-soft inline-flex items-start gap-2.5 rounded-2xl border border-[#c5d3e3] bg-white px-5 py-3 text-left text-sm leading-relaxed text-slate-900 sm:items-center sm:rounded-full">
              <Check className="mt-0.5 size-4 shrink-0 text-[#1E3A5F] sm:mt-0" aria-hidden="true" />
              <span>
                <span className="font-semibold">También atención particular.</span>{' '}
                <span className="text-slate-600">Consultá aranceles y planes de pago.</span>
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
