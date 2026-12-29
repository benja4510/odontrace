// =========================================================
// BLOQUE 1: IMPORTS Y PILARES
// =========================================================

import { Award, CalendarCheck, FileHeart, ShieldCheck } from 'lucide-react' // Íconos vectoriales para cada pilar
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable de la landing
import { cn } from './siteData' // Helper para combinar clases de Tailwind de forma limpia

// Lista de diferenciales de Grupo Dental Alba mostrados en la grilla
const pillars = [
  {
    id: 'trayectoria',
    icon: Award, // Ícono de distinción / trayectoria
    title: 'Trayectoria desde 2002',
    description:
      'Más de 20 años cuidando la salud bucal de las familias riojanas en nuestras dos sedes, con continuidad y compromiso.',
    badge: 'Más de 20 años en La Rioja', // Etiqueta corta alineada al pie de la tarjeta
  },
  {
    id: 'profesionales',
    icon: ShieldCheck, // Ícono de respaldo profesional
    title: 'Profesionales matriculados',
    description:
      'Cada especialidad está a cargo de odontólogos con matrícula vigente y formación continua.',
    badge: 'Equipo interdisciplinario',
  },
  {
    id: 'turnos',
    icon: CalendarCheck, // Ícono de agenda / turnos
    title: 'Turnos ágiles',
    description:
      'Pedí tu turno por WhatsApp y coordinamos día y horario entre la agenda de las dos sedes.',
    badge: 'Respuesta en el día',
  },
  {
    id: 'historia-clinica',
    icon: FileHeart, // Ícono de historia clínica
    title: 'Historia clínica digital',
    description:
      'Tu historia clínica se registra en Odontrace, así todo el equipo conoce tus antecedentes y tratamientos.',
    badge: 'Sistema Odontrace',
  },
]

// =========================================================
// BLOQUE 2: COMPONENTE POR QUÉ ELEGIRNOS
// =========================================================

// Muestra la sección de pilares de confianza en una grilla de 4 columnas en escritorio.
export function WhyUsSection() {
  return (
    // scroll-mt-24 evita que el header fijo tape el título al navegar por ancla (#por-que-elegirnos)
    <section id="por-que-elegirnos" className="scroll-mt-24 bg-slate-50 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
       {/* Encabezado centrado: eyebrow, título y bajada comparten el mismo eje */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1E3A5F]">
            Trayectoria y confianza
          </p>
          <h2 className="font-landing-display mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
           Por qué elegirnos
          </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
             Un equipo interdisciplinario, procesos claros y más de dos décadas cuidando la salud bucal de las familias riojanas.
            </p>
        </div>

        {/* Grilla adaptable: 1 col en móvil, 2 en tablet (sm) y 4 en escritorio (lg) */}
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => {
            const Icon = pillar.icon // Se guarda el componente de ícono en mayúscula para renderizarlo en JSX
            return (
              <li
                key={pillar.id} // Identificador único para React
                className={cn(
                  // flex-col permite empujar la etiqueta inferior (badge) hacia abajo con mt-auto
                  'landing-shadow-soft flex flex-col rounded-3xl border border-slate-200/90 bg-white p-7 transition-all duration-300',
                  // Efecto sutil de elevación y borde azul petróleo al pasar el cursor
                  'hover:-translate-y-1 hover:border-[#1E3A5F]/35 hover:shadow-xl',
                )}
              >
                {/* Contenedor del ícono con fondo suave acorde a la paleta */}
                <span className="flex size-12 items-center justify-center rounded-2xl border border-slate-200/80 bg-[#f4f7fa] text-[#1E3A5F]">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
                </span>

                {/* Título del pilar usando la tipografía display de la landing (PT Serif) */}
                <h3 className="font-landing-display mt-6 text-xl leading-snug font-semibold tracking-tight text-slate-900">
                  {pillar.title}
                </h3>

                {/* Descripción breve del beneficio */}
                <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                  {pillar.description}
                </p>

                {/* Etiqueta inferior alineada en la misma base en todas las tarjetas */}
                <span className="mt-auto pt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {pillar.badge}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}