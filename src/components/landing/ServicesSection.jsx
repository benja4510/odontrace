// =========================================================
// BLOQUE 1: IMPORTS Y LISTA DE SERVICIOS
// =========================================================

import {
  AlignHorizontalDistributeCenter, // Ícono de Ortodoncia
  Baby, // Ícono de Odontopediatría
  Drill, // Ícono de Implantología
  Smile, // Ícono de Estética dental
  Sparkles, // Ícono de Limpieza y prevención
  Syringe, // Ícono de Endodoncia
} from 'lucide-react'
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable
import { whatsappUrl } from './siteData' // Generador del link de WhatsApp

const services = [
  {
    icon: Sparkles,
    title: 'Limpieza y prevención',
    description:
      'Limpiezas, selladores y controles periódicos para mantener tu boca sana y detectar problemas a tiempo.',
  },
  {
    icon: AlignHorizontalDistributeCenter,
    title: 'Ortodoncia',
    description:
      'Brackets estéticos y alineadores para ordenar tus dientes con un plan claro y controles previsibles.',
  },
  {
    icon: Drill,
    title: 'Implantología',
    description:
      'Reponemos piezas perdidas con implantes biocompatibles, planificación digital y rehabilitación completa.',
  },
  {
    icon: Syringe,
    title: 'Endodoncia',
    description:
      'Tratamos caries profundas e infecciones con técnicas de conducto precisas, cómodas y sin dolor.',
  },
  {
    icon: Smile,
    title: 'Estética dental',
    description:
      'Blanqueamiento, carillas y diseño de sonrisa para lograr resultados naturales que se adapten a vos.',
  },
  {
    icon: Baby,
    title: 'Odontopediatría',
    description:
      'Acompañamos a los más chicos con una primera visita sin miedo y seguimiento hasta la adolescencia.',
  },
] // Especialidades ofrecidas por Grupo Dental Alba

// =========================================================
// BLOQUE 2: COMPONENTE DE SERVICIOS
// =========================================================

// Muestra la grilla de especialidades odontológicas con enlace directo a WhatsApp.
export function ServicesSection() {
  return (
    <section id="servicios" className="scroll-mt-24 bg-slate-50 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          title="Nuestros servicios"
          description="Todas las especialidades en un mismo lugar, con planes de tratamiento claros y presupuesto por escrito antes de empezar."
        />

        {/* Tarjetas de especialidades */}
        <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <li
              key={service.title}
              className="landing-shadow-soft group rounded-3xl border border-slate-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-teal-600/30 hover:shadow-xl"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 transition-colors duration-300 group-hover:bg-teal-600 group-hover:text-white">
                <service.icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="font-landing-display mt-6 text-xl leading-tight font-semibold tracking-tight text-slate-900">
                {service.title}
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
                {service.description}
              </p>
            </li>
          ))}
        </ul>

        {/* Enlace de orientación por WhatsApp */}
        <p className="mt-10 text-center text-[15px] leading-relaxed text-slate-600">
          ¿No sabés qué tratamiento necesitás?{' '}
          <a
            href={whatsappUrl('Hola Grupo Dental Alba, tengo una consulta sobre un tratamiento.')}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-teal-600 underline-offset-4 hover:underline"
          >
            Escribinos por WhatsApp
          </a>{' '}
          y te orientamos sin compromiso.
        </p>
      </div>
    </section>
  )
}
