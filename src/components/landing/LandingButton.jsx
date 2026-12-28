// =========================================================
// BLOQUE 1: IMPORTS Y VARIANTES DE BOTÓN
// =========================================================

import { Link } from 'react-router-dom' // Navegación interna sin recargar la página
import { cn } from './siteData' // Helper para combinar clases CSS

const BASE_CLASSES =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border border-transparent text-sm font-medium transition-all outline-none select-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/35 disabled:pointer-events-none disabled:opacity-50' // Estilos base compartidos

const VARIANT_CLASSES = {
  default: 'bg-[#1E3A5F] text-white hover:bg-[#162C47]', // Botón principal en tono azul petróleo
  outline:
    'border-slate-200 bg-white text-slate-900 hover:border-[#1E3A5F]/30 hover:bg-slate-50', // Botón secundario con borde sutil
} // Variantes visuales soportadas (adaptadas de ui/button.tsx sin librerías extra)

// =========================================================
// BLOQUE 2: COMPONENTE REUTILIZABLE DE BOTÓN / ENLACE
// =========================================================

// Renderiza un <Link>, un <a> o un <button> con los estilos de botón de la landing pública.
export function LandingButton({
  to,
  href,
  variant = 'default',
  className,
  children,
  ...props
}) {
  const classes = cn(BASE_CLASSES, VARIANT_CLASSES[variant], className)

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    )
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  )
}
