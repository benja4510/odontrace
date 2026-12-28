// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { WhatsAppIcon } from './SocialIcons' // Ícono vectorial oficial de WhatsApp
import { whatsappUrl } from './siteData' // Generador de enlace con mensaje prearmado

// =========================================================
// BLOQUE 2: BOTÓN FLOTANTE DE WHATSAPP
// =========================================================

// Dibuja el botón circular fijo en la esquina inferior derecha para iniciar un chat en WhatsApp.
export function WhatsAppButton() {
  return (
    <a
      href={whatsappUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp para solicitar un turno"
      className="landing-shadow-card fixed right-5 bottom-5 z-40 flex size-14 items-center justify-center rounded-full bg-[#128c4b] text-white transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/50 focus-visible:ring-offset-2 sm:right-6 sm:bottom-6"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  )
}
