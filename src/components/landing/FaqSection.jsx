// =========================================================
// BLOQUE 1: IMPORTS Y PREGUNTAS FRECUENTES
// =========================================================

import { useState } from 'react' // Hook para recordar qué pregunta está desplegada
import { Plus } from 'lucide-react' // Ícono que rota 45° al abrir la respuesta
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable
import { cn } from './siteData' // Helper para combinar clases CSS

const faqs = [
  {
    question: '¿Qué obras sociales atienden?',
    answer: 'Trabajamos con OSDE, OSUNLaR, APOS, PAMI y también atención particular.',
  },
  {
    question: '¿Cómo solicito, reprogramo o cancelo un turno?',
    answer:
      'Podés escribirnos por WhatsApp o completar el formulario de consulta de esta página indicando tu sede preferida.',
  },
  {
    question: '¿Necesito orden médica para una tomografía Cone Beam o radiografía?',
    answer:
      'Consultanos por WhatsApp antes de acercarte; nuestro equipo te indica si necesitás orden según el estudio solicitado.',
  },
  {
    question: '¿Cuáles son los horarios de cada sede?',
    answer:
      'Sede Bazán y Bustos (Abel Bazán y Bustos 155): lunes a viernes de 8:00 a 21:30. Sede Av. Ángel Vicente Peñaloza (Av. Ángel Vicente Peñaloza 463): lunes a viernes de 9:00 a 13:00 y de 16:00 a 21:00.',
  },
  {
    question: '¿Qué formas de pago aceptan para atención particular o cursos?',
    answer: 'Aceptamos efectivo, transferencia y tarjetas. Consultá en recepción por planes vigentes.',
  },
] // Preguntas y respuestas frecuentes de pacientes

// =========================================================
// BLOQUE 2: COMPONENTE ACORDEÓN DE PREGUNTAS FRECUENTES
// =========================================================

// Acordeón accesible con la primera pregunta abierta inicialmente.
export function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0) // Índice de la respuesta desplegada (null si todas están cerradas)

  return (
    <section id="preguntas-frecuentes" className="scroll-mt-24 bg-slate-50 pb-20 md:pb-28">
      {/* Línea divisoria fina contenida al ancho máximo del layout */}
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <div className="border-t border-slate-200/80" />
      </div>

      <div className="mx-auto max-w-6xl px-5 pt-20 md:px-8 lg:pt-24">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-14">
          <SectionHeading
            title="Preguntas frecuentes"
            description="Las dudas más habituales sobre coberturas, turnos, estudios y horarios. Si te queda alguna, escribinos por WhatsApp y te respondemos."
            className="lg:sticky lg:top-28"
          />

          <ul className="flex flex-col gap-3">
            {faqs.map((faq, index) => {
              const open = openIndex === index
              const triggerId = `faq-trigger-${index}`
              const panelId = `faq-panel-${index}`

              return (
                <li
                  key={faq.question}
                  className={cn(
                    'rounded-2xl border bg-white transition-all duration-300',
                    open
                      ? 'landing-shadow-soft border-[#1E3A5F]/40'
                      : 'border-slate-200 hover:border-[#1E3A5F]/25',
                  )}
                >
                  <h3>
                    <button
                      type="button"
                      id={triggerId}
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(open ? null : index)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl px-5 py-5 text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/30 md:px-6"
                    >
                      <span className="font-landing-display text-[17px] leading-tight font-semibold tracking-tight text-slate-900">
                        {faq.question}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300',
                          open
                            ? 'rotate-45 border-[#1E3A5F] bg-[#1E3A5F] text-white'
                            : 'border-slate-200 bg-slate-50 text-[#1E3A5F]',
                        )}
                      >
                        <Plus className="size-4" />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    inert={!open || undefined}
                    className={cn(
                      'grid transition-all duration-300 ease-out',
                      open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-5 text-[15px] leading-relaxed text-slate-600 md:px-6 md:pb-6">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
