// =========================================================
// BLOQUE 1: IMPORTS Y CONSTANTES DEL CHAT
// =========================================================

import { useEffect, useRef, useState } from 'react' // Hooks de estado, referencia y ciclo de vida
import { BotMessageSquare, Send, X } from 'lucide-react' // Íconos del widget y botones de acción

// Mensaje inicial del asistente sin emojis, alineado al tono de Grupo Dental Alba
const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: '¡Hola! Soy el asistente virtual del Grupo Dental Alba. ¿En qué puedo ayudarte hoy?',
}

// Accesos rápidos que se muestran solo antes de enviar el primer mensaje
const QUICK_REPLIES = [
  { label: 'Turnos', text: 'Quiero sacar un turno' },
  { label: 'Obras sociales', text: 'Que obras sociales y coberturas aceptan?' },
  { label: 'Horarios', text: 'Cuales son sus horarios de atencion?' },
  { label: 'Servicios', text: 'Que tratamientos y servicios ofrecen?' },
]

// =========================================================
// BLOQUE 2: COMPONENTE PRINCIPAL DEL WIDGET
// =========================================================

export default function ChatWidget() {
  const [open, setOpen] = useState(false) // Controla si la ventana del chat está desplegada
  const [input, setInput] = useState('') // Texto actual del campo de entrada
  const [loading, setLoading] = useState(false) // Bloquea envíos duplicados mientras responde el API
  const [messages, setMessages] = useState([INITIAL_MESSAGE]) // Historial de mensajes de la sesión
  const bottomRef = useRef(null) // Ancla al final del historial para autoscroll

  // Desplaza suavemente al último mensaje cuando llega una respuesta o se abre el panel
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, open])

  // Envía el historial real de conversación (sin el saludo local) al endpoint serverless de Vercel
  async function sendMessage(rawText) {
    const text = rawText.trim()
    if (!text || loading) return

    const userMessage = { id: crypto.randomUUID(), role: 'user', text }
    const nextMessages = [...messages, userMessage]
    const apiMessages = nextMessages.filter((msg) => msg.id !== INITIAL_MESSAGE.id)

    setMessages(nextMessages)
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Error de conexión')

      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', text: data.reply },
      ])
    } catch {
      // Fallback amigable si falla la red o el endpoint
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: 'Ahora mismo no pude conectarme. Podés dejarnos tu consulta en el formulario de contacto de la web.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  // Intercepta el submit del formulario para evitar recarga de página
  function handleSubmit(event) {
    event.preventDefault()
    sendMessage(input)
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end sm:right-6 sm:bottom-6">
      {open && (
        <section
          aria-label="Chat de consultas de Grupo Dental Alba"
          className="mb-3 flex h-[480px] w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Cabecera institucional con logo, nombre e indicador de disponibilidad */}
          <header className="flex items-center justify-between gap-3 bg-[#1E3A5F] px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 p-1.5 ring-1 ring-white/20">
                <img
                  src="/logoGDA.svg"
                  alt="Grupo Dental Alba"
                  className="h-full w-full object-contain"
                />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold">Grupo Dental Alba</h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/85">
                  <span
                    className="size-2 shrink-0 rounded-full bg-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="truncate">En línea · responde al instante</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar chat"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
            >
              <X className="size-4" />
            </button>
          </header>

          {/* Historial de mensajes y sugerencias iniciales */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
              >
                <p
                  className={
                    msg.role === 'user'
                      ? 'max-w-[82%] rounded-2xl rounded-br-sm bg-[#1E3A5F] px-3.5 py-2.5 text-sm leading-relaxed text-white'
                      : 'max-w-[85%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-700 shadow-xs'
                  }
                >
                  {msg.text}
                </p>
              </div>
            ))}

            {/* Botones rápidos visibles solo al inicio de la conversación */}
            {messages.length === 1 && !loading && (
              <div className="flex flex-wrap gap-2 pt-1">
                {QUICK_REPLIES.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => sendMessage(option.text)}
                    className="cursor-pointer rounded-full border border-[#1E3A5F]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#1E3A5F] transition-colors hover:bg-[#1E3A5F] hover:text-white"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}

            {/* Indicador temporal mientras espera la respuesta del modelo */}
            {loading && (
              <div className="flex justify-start">
                <p className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                  Escribiendo...
                </p>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Formulario de envío */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Escribí tu mensaje..."
              aria-label="Escribí tu mensaje"
              className="h-10 flex-1 rounded-full border border-[#1E3A5F]/40 px-4 text-sm text-slate-800 outline-none focus:border-[#1E3A5F]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Enviar mensaje"
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-sm font-medium text-white transition-colors hover:bg-[#162C47] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Enviar</span>
              <Send className="size-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* Botón flotante para abrir o cerrar el asistente */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Cerrar asistente virtual' : 'Abrir asistente virtual'}
        className={`flex h-14 cursor-pointer items-center justify-center rounded-full bg-[#1E3A5F] text-white shadow-xl shadow-[#1E3A5F]/45 transition-all hover:scale-105 hover:bg-[#162C47] hover:shadow-2xl hover:shadow-[#1E3A5F]/55 active:scale-95 ${
          open ? 'w-14' : 'gap-2.5 px-5'
        }`}
      >
        {open ? (
          <X className="size-6" />
        ) : (
          <>
            <BotMessageSquare className="size-6 shrink-0" />
            <span className="text-sm font-medium whitespace-nowrap">
              Asistente virtual
            </span>
          </>
        )}
      </button>
    </div>
  )
}