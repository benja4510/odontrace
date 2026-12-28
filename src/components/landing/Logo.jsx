// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { cn } from './siteData' // Helper para combinar clases CSS

// =========================================================
// BLOQUE 2: COMPONENTE DE LOGO DE GRUPO DENTAL ALBA
// =========================================================

// Muestra el logo SVG ubicado en /public/logoGDA.svg junto al nombre de la clínica.
export function Logo({ className, label = true, tagline = true, light = false }) {
  return (
    <a
      href="#inicio"
      aria-label="Grupo Dental Alba, ir al inicio"
      className={cn(
        'group inline-flex items-center gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40',
        light && 'focus-visible:ring-white/60',
        className,
      )}
    >
      {/* Imagen vectorial oficial desde public/logoGDA.svg */}
      <img
        src="/logoGDA.svg"
        alt=""
        width={56}
        height={56}
        aria-hidden="true"
        className={cn('size-14 shrink-0 object-contain', light && 'brightness-0 invert')}
      />
      {label ? (
        <span className="flex flex-col">
          <span
            className={cn(
              'text-[17px] leading-tight font-semibold tracking-tight whitespace-nowrap',
              light ? 'text-white' : 'text-slate-900',
            )}
          >
            Grupo Dental Alba
          </span>
          {tagline ? (
            <span
              className={cn(
                'mt-1 text-[10px] leading-none font-semibold tracking-[0.2em] whitespace-nowrap uppercase',
                light ? 'text-white/70' : 'text-slate-600',
              )}
            >
              Odontología general
            </span>
          ) : null}
        </span>
      ) : null}
    </a>
  )
}
