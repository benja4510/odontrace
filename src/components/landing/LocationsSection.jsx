// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { Building2, Clock, MapPin, MessageCircle, Phone } from 'lucide-react' // Íconos de sede, horario, mapa y teléfono
import { LocationMap } from './LocationMap' // Mapa compacto con modal ampliable
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable
import { LandingButton } from './LandingButton' // Botones estilizados
import { cn, locationMapsUrl, locationWhatsappUrl, locations } from './siteData' // Datos de ambas sedes

// =========================================================
// BLOQUE 2: SUBCOMPONENTES DE FOTOS Y BLOQUE EDITORIAL
// =========================================================

// Muestra las dos fotos de una sede ocupando el alto completo para alinearse con el mapa.
function LocationPhotos({ photos }) {
  return (
    <div className="grid h-full min-h-[320px] grid-cols-2 gap-3 lg:min-h-[440px]">
      {photos.map((photo) => (
        <div
          key={photo.src}
          className="h-full min-h-[320px] overflow-hidden rounded-2xl bg-slate-100 lg:min-h-[440px]"
        >
          <img
            src={photo.src}
            alt={photo.alt}
            loading="lazy"
            className={cn('h-full w-full rounded-2xl object-cover object-center', photo.className)}
          />
        </div>
      ))}
    </div>
  )
}

// Renderiza un bloque editorial alternado de sede: fotos en una columna y datos + mapa en la otra.
function LocationBlock({ location, reversed, divided }) {
  return (
    <article className={cn(divided && 'border-t border-slate-200/80 pt-16')}>
      <div
        className={cn(
          'grid grid-cols-1 items-stretch gap-6 lg:gap-10',
          reversed ? 'lg:grid-cols-[1fr_1.45fr]' : 'lg:grid-cols-[1.45fr_1fr]',
        )}
      >
        {/* Columna de fotos: siempre arriba en móvil; alternada en escritorio */}
        <div className={cn('h-full', reversed ? 'order-1 lg:order-2' : 'order-1 lg:order-1')}>
          <LocationPhotos photos={location.photos} />
        </div>

        {/* Columna de datos y mapa: datos/botones arriba y mapa alineado al borde inferior */}
        <div
          className={cn(
            'flex h-full flex-col justify-between gap-6',
            reversed ? 'order-2 lg:order-1' : 'order-2 lg:order-2',
          )}
        >
          {/* Datos de contacto, dirección, horarios y botones */}
          <div>
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#eef3f8] text-[#1E3A5F]">
                <Building2 className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="font-landing-display text-3xl leading-tight font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">
                {location.name}
              </h3>
            </div>

            <ul className="mt-7 space-y-4">
              <li className="flex gap-3.5">
                <MapPin className="mt-0.5 size-5 shrink-0 text-[#1E3A5F]" strokeWidth={1.75} aria-hidden="true" />
                <address className="text-base leading-relaxed text-slate-900 not-italic">
                  {location.address}
                </address>
              </li>
              <li className="flex gap-3.5">
                <Clock className="mt-0.5 size-5 shrink-0 text-[#1E3A5F]" strokeWidth={1.75} aria-hidden="true" />
                <div className="text-base leading-relaxed text-slate-600">
                  {location.hours.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </li>
              <li className="flex items-center gap-3.5">
                <Phone className="size-5 shrink-0 text-[#1E3A5F]" strokeWidth={1.75} aria-hidden="true" />
                <a
                  href={location.phoneHref}
                  className="text-base font-medium text-slate-900 underline-offset-4 transition-colors hover:text-[#1E3A5F] hover:underline"
                >
                  {location.phone}
                </a>
              </li>
            </ul>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <LandingButton
                href={locationWhatsappUrl(location)}
                target="_blank"
                rel="noopener noreferrer"
                className="landing-shadow-soft min-h-[48px] flex-1 rounded-full px-5 py-3 text-sm font-semibold md:h-12 md:min-h-0 md:py-0"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Pedir turno
              </LandingButton>
              <LandingButton
                href={locationMapsUrl(location)}
                target="_blank"
                rel="noopener noreferrer"
                variant="outline"
                className="landing-shadow-soft min-h-[48px] flex-1 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-900 hover:border-[#1E3A5F]/30 hover:bg-slate-50 md:h-12 md:min-h-0 md:py-0"
              >
                <MapPin className="size-4 text-[#1E3A5F]" aria-hidden="true" />
                Cómo llegar
              </LandingButton>
            </div>
          </div>

          {/* Mapa de Google Maps limitado a esta columna y alineado abajo */}
          <div className="mt-auto">
            <LocationMap
              name={location.name}
              address={location.address}
              mapsUrl={locationMapsUrl(location)}
            />
          </div>
        </div>
      </div>
    </article>
  )
}

// =========================================================
// BLOQUE 3: SECCIÓN "NUESTRAS SEDES"
// =========================================================

// Muestra ambas sedes de Grupo Dental Alba con bloques editoriales alternados y alturas alineadas.
export function LocationsSection() {
  return (
    <section id="sucursales" className="scroll-mt-24 bg-white py-20 md:py-28">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <SectionHeading
          title="Nuestras sedes"
          description="Dos puntos de atención en La Rioja, con el mismo equipo y los mismos protocolos, de lunes a viernes."
        />

        <div className="mt-12 space-y-16 lg:space-y-20">
          {locations.map((location, index) => (
            <LocationBlock
              key={location.id}
              location={location}
              reversed={index % 2 === 1}
              divided={index > 0}
            />
          ))}
        </div>
      </div>
    </section>
  )
}