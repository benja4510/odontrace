// =========================================================
// BLOQUE 1: IMPORTS Y CATÁLOGO DE SERVICIOS
// =========================================================

import {
  Activity,
  Baby,
  ClipboardCheck,
  Scan,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
} from 'lucide-react' // Íconos limpios para cada especialidad sin depender de fotos
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable de sección

const services = [
  {
    id: 'clinica',
    title: 'Odontología general',
    description: 'Diagnóstico integral, restauraciones estéticas, prevención y controles periódicos.',
    icon: Stethoscope,
  },
  {
    id: 'ortodoncia',
    title: 'Ortodoncia y alineación',
    description: 'Corrección de mordida y alineación dental para niños, jóvenes y adultos.',
    icon: Smile,
  },
  {
    id: 'estetica',
    title: 'Estética dental',
    description: 'Armonización de sonrisa, carillas y tratamientos conservadores a medida.',
    icon: Sparkles,
  },
  {
    id: 'endodoncia',
    title: 'Endodoncia',
    description: 'Tratamientos de conducto con enfoque conservador y control del dolor.',
    icon: Activity,
  },
  {
    id: 'odontopediatria',
    title: 'Odontopediatría',
    description: 'Atención paciente y preventiva para chicos en un entorno cuidado.',
    icon: Baby,
  },
  {
    id: 'diagnostico',
    title: 'Diagnóstico por imágenes',
    description: 'Apoyo radiográfico y evaluación clínica para planificar cada etapa.',
    icon: Scan,
  },
  {
    id: 'prevencion',
    title: 'Higiene y prevención',
    description: 'Limpieza profesional, profilaxis y educación para sostener la salud bucal.',
    icon: ShieldCheck,
  },
  {
    id: 'planes',
    title: 'Presupuesto por escrito',
    description: 'Planes de tratamiento claros y transparentes antes de iniciar cualquier práctica.',
    icon: ClipboardCheck,
  },
]

// =========================================================
// BLOQUE 2: COMPONENTE DE SERVICIOS
// =========================================================

// Renderiza la grilla de especialidades con íconos en azul petróleo y sin fotografías.
export function ServicesSection() {
  return (
    <section id="servicios" className="scroll-mt-24 bg-slate-50/70 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          title="Nuestros servicios"
          description="Todas las especialidades en un mismo lugar, con planes de tratamiento claros y presupuesto por escrito antes de empezar."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => {
            const Icon = service.icon

            return (
              <article
                key={service.id}
                className="landing-shadow-soft flex flex-col rounded-3xl border border-slate-200/90 bg-white p-6 transition-colors hover:border-[#1E3A5F]/35"
              >
                <div className="flex size-12 items-center justify-center rounded-2xl bg-[#eef3f8] text-[#1E3A5F]">
                  <Icon className="size-6" aria-hidden="true" />
                </div>

                <h3
                  style={{ fontFamily: "'Lora', Georgia, serif" }}
                  className="mt-5 text-xl font-normal text-slate-900"
                >
                  {service.title}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {service.description}
                </p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}