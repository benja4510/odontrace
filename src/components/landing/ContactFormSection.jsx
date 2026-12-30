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

const phoneAllowedRegex = /^[\d+\-\s()]+$/ // Permite solo números y separadores telefónicos habituales (sin letras)

// =========================================================
// BLOQUE 2: COMPONENTE DE FORMULARIO DE CONSULTA
// =========================================================

// Valida la consulta y abre WhatsApp en una pestaña nueva con el mensaje prearmado.
export function ContactFormSection() {
  const [name, setName] = useState('') // Nombre y apellido del paciente
  const [phone, setPhone] = useState('') // Teléfono o WhatsApp de contacto
  const [sede, setSede] = useState(sedeOptions[2]) // Sede preferida seleccionada (por defecto: Indistinto)
  const [consulta, setConsulta] = useState('') // Texto de la consulta
  const [errors, setErrors] = useState({}) // Errores de validación por campo
  const [sentUrl, setSentUrl] = useState(null) // URL generada para mostrar el enlace de respaldo

  // Valida los campos obligatorios, verifica el formato del teléfono y abre WhatsApp con el mensaje.
  const handleSubmit = (event) => {
    event.preventDefault() // Evita que el navegador recargue la página
    const form = event.currentTarget

    const trimmedPhone = phone.trim() // Teléfono sin espacios al inicio o al final
    const phoneDigits = trimmedPhone.replace(/\D/g, '') // Extrae solo los dígitos para controlar la longitud mínima

    const nextErrors = {}
    if (!name.trim()) nextErrors.name = 'Ingresá tu nombre y apellido.'

    if (!trimmedPhone) {
      nextErrors.phone = 'Ingresá un teléfono o WhatsApp de contacto.'
    } else if (!phoneAllowedRegex.test(trimmedPhone) || phoneDigits.length < 8) {
      nextErrors.phone = 'Ingresá un número de teléfono válido (sin letras).'
    }

    if (!consulta.trim()) nextErrors.consulta = 'Contanos brevemente en qué podemos ayudarte.'

    setErrors(nextErrors)

    // Si hay algún error, limpia el aviso de envío y enfoca el primer campo inválido
    const firstInvalid = Object.keys(nextErrors)[0]
    if (firstInvalid) {
      setSentUrl(null)
      const field = form.elements.namedItem(firstInvalid)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    // Arma el mensaje estructurado para recepción
    const message = [
      `Hola ${clinic.name}, soy ${name.trim()}.`,
      `Sede preferida: ${sede}.`,
      `Teléfono: ${trimmedPhone}.`,
      `Consulta: ${consulta.trim()}`,
    ].join('\n')

    // Genera la URL de WhatsApp y la abre en una pestaña nueva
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
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-stretch lg:gap-14">
          {/* Columna izquierda: título, bajada y foto alineada al borde inferior con la tarjeta visible */}
          <div className="flex flex-col gap-6 lg:h-full">
            <SectionHeading
              title="Envianos tu consulta"
              description="Completá el formulario y te respondemos por WhatsApp para coordinar tu turno o despejar tus dudas. También podés llamarnos o acercarte a cualquiera de nuestras dos sedes."
            />

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs lg:min-h-[260px] lg:flex-1">
              <img
                src="/contacto.jpg"
                alt="Tarjeta de Grupo Dental Alba, portalapicero en forma de muela y notebook sobre el escritorio"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover object-[50%_92%] lg:aspect-auto lg:h-full"
              />
            </div>
          </div>

          {/* Columna derecha: formulario estirado al mismo alto sin hueco blanco inferior */}
          <form
            noValidate
            onSubmit={handleSubmit}
            aria-label="Formulario de consulta"
            className="landing-shadow-soft rounded-3xl border border-slate-200 bg-white p-6 md:p-8 lg:flex lg:h-full lg:flex-col"
          >
            <div className="flex flex-1 flex-col gap-5">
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
                  inputMode="tel"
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
              <div className="flex flex-1 flex-col gap-1.5">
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
                  className={cn(fieldClass, 'min-h-32 flex-1 resize-y py-3 leading-relaxed')}
                />
                {errors.consulta ? (
                  <p id="consulta-mensaje-error" role="alert" className="text-sm text-red-600">
                    {errors.consulta}
                  </p>
                ) : null}
              </div>

              {/* Botón de envío */}
              <LandingButton
                type="submit"
                className="landing-shadow-soft h-12 w-full rounded-full text-[15px] font-semibold"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Enviar consulta por WhatsApp
              </LandingButton>

              {/* Aviso breve de uso de datos */}
              <p className="text-center text-xs leading-relaxed text-slate-500">
                Usamos tus datos únicamente para responder tu consulta y coordinar turnos con recepción.
              </p>

              {/* Aviso de respaldo si el navegador bloquea la pestaña nueva */}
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