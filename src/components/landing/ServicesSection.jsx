// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useState } from 'react' // Hook para recordar qué tarjeta está activa al tocar en móvil
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable
import { SERVICIOS, cn, whatsappUrl } from './siteData' // Lista de servicios, helper de clases y link de WhatsApp

// =========================================================
// BLOQUE 2: COMPONENTE DE SERVICIOS
// =========================================================

// Muestra la grilla de especialidades odontológicas con fotos y enlace directo a WhatsApp.
export function ServicesSection() {
  const [activeId, setActiveId] = useState(null) // Servicio resaltado al tocar en móvil

  // Alterna el resaltado de la tarjeta tocada en móvil; al tocar otra, la anterior se apaga.
  function handleToggleService(id) {
    setActiveId((current) => (current === id ? null : id))
  }

  return (
    <section id="servicios" className="scroll-mt-24 bg-slate-50 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          title="Nuestros servicios"
          description="Todas las especialidades en un mismo lugar, con planes de tratamiento claros y presupuesto por escrito antes de empezar."
        />

        {/* Tarjetas de especialidades: interactivas al tocar en móvil (< md) y hover en escritorio */}
        <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICIOS.map((service) => {
            const isActive = activeId === service.id
            return (
              <li
                key={service.id}
                onClick={() => handleToggleService(service.id)}
                className={cn(
                  'landing-shadow-soft group cursor-pointer overflow-hidden rounded-3xl border bg-white transition-all duration-300 hover:-translate-y-1 md:cursor-default',
                  isActive
                    ? 'border-[#1E3A5F]/40 shadow-xl md:border-slate-200 md:hover:border-[#1E3A5F]/30 md:hover:shadow-xl'
                    : 'border-slate-200 hover:border-[#1E3A5F]/30 hover:shadow-xl',
                )}
              >
                {/* Foto de la especialidad con borde y micro-degradado inferior para asentar el corte */}
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-slate-900/10 bg-[#0B121C]">
                  <img
                    src={service.image}
                    alt={service.alt}
                    loading="lazy"
                    className={cn(
                      'h-full w-full object-cover object-center transition-transform duration-500 ease-out',
                      isActive ? 'scale-105 md:scale-100 md:group-hover:scale-105' : 'group-hover:scale-105',
                    )}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-[#0B121C]/70 via-[#0B121C]/20 to-transparent"
                  />
                </div>

                {/* Texto de la tarjeta */}
                <div className="p-6">
                  <h3 className="font-landing-display text-xl leading-tight font-semibold tracking-tight text-slate-900">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
                    {service.description}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>

        {/* Enlace de orientación por WhatsApp */}
        <p className="mt-10 text-center text-[15px] leading-relaxed text-slate-600">
          ¿No sabés qué tratamiento necesitás?{' '}
          <a
            href={whatsappUrl('Hola Grupo Dental Alba, tengo una consulta sobre un tratamiento.')}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#1E3A5F] underline-offset-4 hover:underline"
          >
            Escribinos por WhatsApp
          </a>{' '}
          y te orientamos sin compromiso.
        </p>
      </div>
    </section>
  )
}