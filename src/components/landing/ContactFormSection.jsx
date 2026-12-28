// =========================================================
// BLOQUE 1: IMPORTS Y CONSTANTES DEL FORMULARIO
// =========================================================

import { useState } from 'react' // Hook para manejar campos, errores y estado de envío
import { CheckCircle2, ChevronDown, MessageCircle } from 'lucide-react' // Íconos del formulario
import { SectionHeading } from './SectionHeading' // Encabezado reutilizable
import { LandingButton } from './LandingButton' // Botón de envío estilizado
import { clinic, cn, whatsappUrl } from './siteData' // Datos de la clínica y generador de WhatsApp

const sedeOptions = [
  'Sede Bazán y Bustos',
  'Sede Av. Ángel Vicente Peñaloza',
  'Indistinto',
] // Opciones de sede preferida para la consulta

const fieldClass =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 text-[15px] text-slate-900 shadow-xs transition-colors placeholder:text-slate-400 focus-visible:border-[#1E3A5F] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1E3A5F]/20 aria-invalid:border-red-600 aria-invalid:ring-red-600/15' // Estilo compartido de inputs y textarea

// =========================================================
// BLOQUE 2: COMPONENTE DE FORMULARIO DE CONSULTA
// =========================================================

// Valida la consulta y abre WhatsApp en una pestaña nueva con el mensaje prearmado.
export function ContactFormSection() {
  const [name, setName] = useState('') // Nombre y apellido del paciente
  const [phone, setPhone] = useState('') // Teléfono o WhatsApp de contacto
  const [sede, setSede] = useState(sedeOptions[2]) // Sede preferida seleccionada
  const [consulta, setConsulta] = useState('') // Texto de la consulta
  const [errors, setErrors] = useState({}) // Errores de validación por campo
  const [sentUrl, setSentUrl] = useState(null) // URL generada para mostrar el aviso de respaldo

  // Valida los campos obligatorios y abre WhatsApp con el mensaje estructurado.
  const handleSubmit = (event) => {
    event.preventDefault()
    const form = event.currentTarget

    const nextErrors = {}
    if (!name.trim()) nextErrors.name = 'Ingresá tu nombre y apellido.'
    if (!phone.trim()) nextErrors.phone = 'Ingresá un teléfono o WhatsApp de contacto.'
    if (!consulta.trim()) nextErrors.consulta = 'Contanos brevemente en qué podemos ayudarte.'

    setErrors(nextErrors)

    const firstInvalid = Object.keys(nextErrors)[0]
    if (firstInvalid) {
      setSentUrl(null)
      const field = form.elements.namedItem(firstInvalid)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    const message = [
      `Hola ${clinic.name}, soy ${name.trim()}.`,
      `Sede preferida: ${sede}.`,
      `Teléfono: ${phone.trim()}.`,
      `Consulta: ${consulta.trim()}`,
    ].join('\n')

    const url = whatsappUrl(message)
    window.open(url, '_blank', 'noopener,noreferrer')
    setSentUrl(url)
  }

  // =========================================================
  // BLOQUE 3: RETURN / JSX
  // =========================================================

  return (
    <section id="consulta" className="scroll-mt-24 bg-white py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-start lg:gap-14">
          <div>
            <SectionHeading
              title="Envianos tu consulta"
              description="Completá el formulario y te respondemos por WhatsApp para coordinar tu turno o despejar tus dudas. También podés llamarnos o acercarte a cualquiera de nuestras dos sedes."
            />
          </div>

          <form
            noValidate
            onSubmit={handleSubmit}
            aria-label="Formulario de consulta"
            className="landing-shadow-soft rounded-3xl border border-slate-200 bg-white p-6 md:p-8"
          >
            <div className="flex flex-col gap-5">
              {/* Campo: Nombre y apellido */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="consulta-nombre" className="text-sm font-medium text-slate-900">
                  Nombre y apellido{' '}
                  <span className="text-[#1E3A5F]" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="consulta-nombre"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'consulta-nombre-error' : undefined}
                  className={cn(fieldClass, 'h-12')}
                />
                {errors.name ? (
                  <p id="consulta-nombre-error" role="alert" className="text-sm text-red-600">
                    {errors.name}
                  </p>
                ) : null}
              </div>

              {/* Campo: Teléfono / WhatsApp */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="consulta-telefono" className="text-sm font-medium text-slate-900">
                  Teléfono / WhatsApp{' '}
                  <span className="text-[#1E3A5F]" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="consulta-telefono"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'consulta-telefono-error' : undefined}
                  className={cn(fieldClass, 'h-12')}
                />
                {errors.phone ? (
                  <p id="consulta-telefono-error" role="alert" className="text-sm text-red-600">
                    {errors.phone}
                  </p>
                ) : null}
              </div>

              {/* Campo: Sede preferida (aislado con .landing-select) */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="consulta-sede" className="text-sm font-medium text-slate-900">
                  Sede preferida
                </label>
                <div className="relative">
                  <select
                    id="consulta-sede"
                    name="sede"
                    value={sede}
                    onChange={(event) => setSede(event.target.value)}
                    className="landing-select h-12 w-full cursor-pointer text-[15px]"
                  >
                    {sedeOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Campo: Consulta */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="consulta-mensaje" className="text-sm font-medium text-slate-900">
                  Consulta{' '}
                  <span className="text-[#1E3A5F]" aria-hidden="true">
                    *
                  </span>
                </label>
                <textarea
                  id="consulta-mensaje"
                  name="consulta"
                  rows={4}
                  required
                  placeholder="Contanos en qué podemos ayudarte o qué tratamiento te interesa."
                  value={consulta}
                  onChange={(event) => setConsulta(event.target.value)}
                  aria-invalid={Boolean(errors.consulta)}
                  aria-describedby={errors.consulta ? 'consulta-mensaje-error' : undefined}
                  className={cn(fieldClass, 'min-h-32 resize-y py-3 leading-relaxed')}
                />
                {errors.consulta ? (
                  <p id="consulta-mensaje-error" role="alert" className="text-sm text-red-600">
                    {errors.consulta}
                  </p>
                ) : null}
              </div>

              <LandingButton
                type="submit"
                className="landing-shadow-soft h-12 w-full rounded-full text-[15px] font-semibold"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Enviar consulta por WhatsApp
              </LandingButton>

              {sentUrl ? (
                <p
                  role="status"
                  className="flex items-start gap-2.5 rounded-2xl border border-[#c5d3e3] bg-[#eef3f8] px-4 py-3 text-sm leading-relaxed text-slate-900"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                  <span>
                    Abrimos WhatsApp en una pestaña nueva con tu consulta. Si no se abrió,{' '}
                    <a
                      href={sentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#1E3A5F] underline underline-offset-2 transition-colors hover:text-[#162C47]"
                    >
                      tocá acá para abrirla
                    </a>
                    .
                  </span>
                </p>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
