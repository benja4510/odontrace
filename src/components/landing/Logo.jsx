JavaScript
// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { cn } from './siteData' // Helper para combinar clases CSS

// =========================================================
// BLOQUE 2: COMPONENTE DE LOGO DE GRUPO DENTAL ALBA
// =========================================================

// Muestra el logotipo vectorial completo desde /public/logoGDA-full.svg.
export function Logo({
  className,
  label = false,
  tagline = true,
  light = false,
}) {
  return (
    <a
      href="#inicio"
      aria-label="Grupo Dental Alba, ir al inicio"
      className={cn(
        'group inline-flex items-center gap-3 rounded-2xl focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40 focus-visible:outline-none',
        light && 'focus-visible:ring-white/60',
        className,
      )}
    >
      {/* Imagen vectorial oficial desde public/logoGDA-full.svg */}
      <img
        src="/logoGDA-full.svg"
        alt="Grupo Dental Alba"
        className={cn(
          'h-8 w-auto shrink-0 object-contain sm:h-9',
          light && 'brightness-0 invert',
        )}
      />
      {label || tagline ? (
        <span className="flex flex-col">
          {label ? (
            <span
              className={cn(
                'text-[17px] leading-tight font-semibold tracking-tight whitespace-nowrap',
                light ? 'text-white' : 'text-slate-900',
              )}
            >
              Grupo Dental Alba
            </span>
          ) : null}
          {tagline ? (
            <span
              className={cn(
                'text-[10px] leading-none font-semibold tracking-[0.2em] whitespace-nowrap uppercase',
                label && 'mt-1',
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