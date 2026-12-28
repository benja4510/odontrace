// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { cn } from './siteData' // Helper para combinar clases CSS

// =========================================================
// BLOQUE 2: COMPONENTE DE ENCABEZADO DE SECCIÓN
// =========================================================

// Dibuja el título principal (con Plus Jakarta Sans) y la descripción opcional de cada sección.
export function SectionHeading({ title, description, align = 'left', className }) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      <h2 className="font-landing-display text-3xl leading-tight font-semibold tracking-tight text-balance text-slate-900 md:text-[2.5rem]">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-relaxed text-pretty text-slate-600 md:text-[17px]">
          {description}
        </p>
      ) : null}
    </div>
  )
}
