// =========================================================
// BLOQUE 1: IMPORTS Y DIFERENCIALES DEL EQUIPO
// =========================================================

import { BadgeCheck, CalendarClock, FileHeart } from 'lucide-react' // Íconos de los 3 diferenciales
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable
import { cn } from './siteData' // Helper para combinar clases CSS

const reasons = [
  {
    icon: BadgeCheck,
    title: 'Profesionales matriculados',
    description:
      'Cada especialidad está a cargo de odontólogos con matrícula vigente y formación continua.',
    meta: 'Equipo interdisciplinario',
  },
  {
    icon: CalendarClock,
    title: 'Turnos ágiles',
    description:
      'Pedí tu turno por WhatsApp y coordinamos día y horario entre la agenda de las dos sedes.',
    meta: 'Respuesta en el día',
  },
  {
    icon: FileHeart,
    title: 'Historia clínica digital',
    description:
      'Tu historia clínica se registra en Odontrace, así todo el equipo conoce tus antecedentes y tratamientos.',
    meta: 'Sistema Odontrace',
  },
] // Tres pilares principales de atención de Grupo Dental Alba

// =========================================================
// BLOQUE 2: COMPONENTE "POR QUÉ ELEGIRNOS"
// =========================================================

// Renderiza la sección de tres columnas destacando el equipo, la agilidad y Odontrace.
export function WhyUsSection() {
  return (
    <section id="equipo" className="scroll-mt-24 bg-slate-50 pt-20 pb-20 md:pt-28 lg:pb-24">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          align="center"
          title="Por qué elegirnos"
          description="Un equipo interdisciplinario, procesos claros y tecnología pensada para que tu experiencia sea simple de principio a fin."
        />

        <ul className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-0">
          {reasons.map((reason, reasonIndex) => (
            <li
              key={reason.title}
              className={cn(
                'flex flex-col',
                reasonIndex > 0 && 'lg:border-l lg:border-slate-200 lg:pl-8 xl:pl-10',
                reasonIndex < reasons.length - 1 && 'lg:pr-8 xl:pr-10',
              )}
            >
              <span className="landing-shadow-soft flex size-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#1E3A5F]">
                <reason.icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="font-landing-display mt-6 text-xl leading-tight font-semibold tracking-tight text-slate-900">
                {reason.title}
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
                {reason.description}
              </p>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1E3A5F]">
                {reason.meta}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
