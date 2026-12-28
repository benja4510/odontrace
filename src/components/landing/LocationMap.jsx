// =========================================================
// BLOQUE 1: IMPORTS Y HELPER DE GOOGLE MAPS
// =========================================================

import { useEffect, useRef, useState } from 'react' // Hooks para controlar el diálogo modal del mapa
import { Maximize2, MapPin, X } from 'lucide-react' // Íconos del botón ampliar y cierre

// Genera la URL embebible de Google Maps a partir de la dirección de cada sede.
function mapEmbedUrl(address) {
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&z=16&hl=es&output=embed`
}

// =========================================================
// BLOQUE 2: COMPONENTE DE MAPA INTERACTIVO + MODAL AMPLIADO
// =========================================================

// Muestra una vista previa compacta del mapa de Google Maps y abre un diálogo ampliado al hacer clic.
export function LocationMap({ name, address, mapsUrl }) {
  const dialogRef = useRef(null) // Referencia al elemento <dialog> nativo
  const [open, setOpen] = useState(false) // Indica si el mapa ampliado está visible
  const src = mapEmbedUrl(address) // URL del iframe de Google Maps

  // Bloquea el scroll del fondo mientras el diálogo modal del mapa está abierto.
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  // Abre el modal ampliado con el iframe interactivo de Google Maps.
  const openMap = () => {
    setOpen(true)
    dialogRef.current?.showModal()
  }

  // Cierra el modal ampliado del mapa.
  const closeMap = () => dialogRef.current?.close()

  // =========================================================
  // BLOQUE 3: RETURN / JSX
  // =========================================================

  return (
    <>
      {/* Vista previa compacta del mapa limitada al ancho de su columna */}
      <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:h-48">
        <iframe
          src={src}
          title={`Mapa de ${name}`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full border-0"
        />
        <button
          type="button"
          onClick={openMap}
          aria-haspopup="dialog"
          aria-label={`Ver mapa ampliado de ${name}`}
          className="group absolute inset-0 flex cursor-pointer items-start justify-end gap-2 p-3 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[#1E3A5F]/60"
        >
          <span className="landing-shadow-soft inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-900 ring-1 ring-slate-200 transition-colors group-hover:bg-[#1E3A5F] group-hover:text-white group-hover:ring-[#1E3A5F]">
            <MapPin className="size-3.5" aria-hidden="true" />
            Ver mapa
          </span>
          <span className="landing-shadow-soft flex size-9 items-center justify-center rounded-full bg-white/95 text-slate-900 ring-1 ring-slate-200 transition-colors group-hover:bg-[#1E3A5F] group-hover:text-white group-hover:ring-[#1E3A5F]">
            <Maximize2 className="size-4" aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* Modal nativo con el mapa interactivo ampliado */}
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeMap()
        }}
        aria-label={`Mapa de ${name}`}
        className="landing-shadow-card m-auto w-[min(92vw,42rem)] max-w-none overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
      >
        {open ? (
          <>
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#eef3f8] text-[#1E3A5F]">
                  <MapPin className="size-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
                  <p className="truncate text-xs text-slate-600">{address}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeMap}
                autoFocus
                aria-label="Cerrar mapa"
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 transition-colors hover:border-[#1E3A5F]/30 hover:text-[#1E3A5F] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <iframe
              src={src}
              title={`Mapa ampliado de ${name}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="block h-[min(60vh,26rem)] w-full border-0"
            />
            <div className="flex justify-end border-t border-slate-200 px-5 py-3.5">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-[#1E3A5F] underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40"
              >
                Abrir en Google Maps
              </a>
            </div>
          </>
        ) : null}
      </dialog>
    </>
  )
}
