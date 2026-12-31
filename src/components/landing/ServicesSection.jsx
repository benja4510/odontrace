// =========================================================
// BLOQUE 1: IMPORTS Y MAPEO DE ÍCONOS
// =========================================================

import { IconDental, IconDentalBroken } from "@tabler/icons-react";
import { useState } from 'react' // Hook para recordar qué tarjeta está activa al tocar en móvil
import {
  ArrowUpRight,
  Baby,
  ToothbrushSparkles,
  Smile,
  Sparkles,
  Syringe,
  Drill,
} from 'lucide-react'
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable
import { SERVICIOS, cn, whatsappUrl } from './siteData' // Lista de servicios, helper de clases y link de WhatsApp

// Mapeo exacto por id de SERVICIOS en siteData.js
const SERVICE_ICONS = {
  implantologia: IconDental,
  ortodoncia: Smile,
  estetica: Sparkles,
  endodoncia: IconDentalBroken,
  odontopediatria: Baby,
  limpieza: ToothbrushSparkles,
}

// =========================================================
// BLOQUE 2: COMPONENTE DE SERVICIOS
// =========================================================

// Muestra la grilla de especialidades odontológicas con íconos (sin fotos) y enlace directo a WhatsApp.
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
            const Icon = service.icon ?? SERVICE_ICONS[service.id] ?? Stethoscope
            const message = `Hola Grupo Dental Alba, me gustaría consultar por ${service.title}.`

            return (
              <li
                key={service.id}
                onClick={() => handleToggleService(service.id)}
                className={cn(
                  'landing-shadow-soft group flex cursor-pointer flex-col justify-between rounded-3xl border bg-white p-6 transition-all duration-300 hover:-translate-y-1 md:cursor-default',
                  isActive
                    ? 'border-[#1E3A5F]/40 shadow-xl md:border-slate-200 md:hover:border-[#1E3A5F]/30 md:hover:shadow-xl'
                    : 'border-slate-200 hover:border-[#1E3A5F]/30 hover:shadow-xl',
                )}
              >
                <div>
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-[#eef3f8] text-[#1E3A5F]">
                    <Icon className="size-6" aria-hidden="true" />
                  </div>

                  <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
                    {service.title}
                  </h3>

                  {service.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {service.description}
                    </p>
                  ) : null}
                </div>

                <a
                  href={whatsappUrl(message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A5F] transition-colors hover:text-[#162C47]"
                >
                  Consultar por WhatsApp
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}