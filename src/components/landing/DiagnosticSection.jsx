// =========================================================
// BLOQUE 1: IMPORTS Y LISTA DE ESTUDIOS
// =========================================================

import { ArrowRight, Box, Scan, ScanFace } from 'lucide-react' // Íconos de cada estudio de diagnóstico
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable
import { whatsappUrl } from './siteData' // Generador de enlace a WhatsApp

const studies = [
  {
    icon: ScanFace,
    title: 'Radiografías panorámicas y de perfil',
    description:
      'Estudios rápidos para evaluación general y planificación de ortodoncia.',
  },
  {
    icon: Box,
    title: 'Tomografía Cone Beam (CBCT)',
    description:
      'Imágenes 3D de alta definición ideales para implantes, cirugía y diagnósticos complejos.',
  },
  {
    icon: Scan,
    title: 'Escaneo digital intraoral',
    description:
      'Registros precisos sin pastas ni moldes incómodos, listos al instante para tu tratamiento.',
  },
] // Estudios disponibles en el sector de diagnóstico por imagen

// =========================================================
// BLOQUE 2: COMPONENTE DE DIAGNÓSTICO POR IMAGEN
// =========================================================

// Presenta los estudios digitales disponibles en la clínica en dos columnas editoriales.
export function DiagnosticSection() {
  return (
    <section id="diagnostico" className="scroll-mt-24 bg-slate-50 pb-20 md:pb-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-14">
          {/* Columna izquierda: título, bajada y enlace a WhatsApp */}
          <div>
            <SectionHeading
              title="Sector de diagnóstico por imagen"
              description="Estudios digitales de alta precisión en el mismo lugar para diagnósticos más rápidos, seguros y sin traslados innecesarios."
            />

            <a
              href={whatsappUrl(
                'Hola Grupo Dental Alba, quiero consultar por estudios de diagnóstico por imagen.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-8 inline-flex items-center gap-2 text-[15px] font-semibold text-[#1E3A5F] underline-offset-4 transition-colors hover:text-[#162C47] hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/40 focus-visible:ring-offset-4"
            >
              Consultar por estudios
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          {/* Columna derecha: listado de estudios con divisores horizontales */}
          <ul className="flex flex-col">
            {studies.map((study) => (
              <li
                key={study.title}
                className="flex gap-4 border-t border-slate-200 py-6 first:border-t-0 first:pt-0 last:pb-0"
              >
                <span className="landing-shadow-soft flex size-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#1E3A5F]">
                  <study.icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-landing-display text-lg leading-tight font-semibold tracking-tight text-slate-900">
                    {study.title}
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                    {study.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
