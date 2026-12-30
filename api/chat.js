// =========================================================
// BLOQUE 1: PROMPT DEL SISTEMA Y CONFIGURACIÓN DEL ENDPOINT
// =========================================================

// Instrucciones base del asistente virtual para mantener respuestas breves, reales y sin saludos repetidos.
const SYSTEM_PROMPT = `
Sos el asistente virtual de Grupo Dental Alba, clínica odontológica en La Rioja, Argentina.
Respondé siempre en español rioplatense, de forma clara, breve y amable (máximo 3 o 4 oraciones).

Datos reales de la clínica:
- Sedes: Sede Bazán y Bustos y Sede Av. Ángel Vicente Peñaloza.
- Obras sociales y coberturas: OSDE, OSUNLaR, APOS, PAMI y atención particular.
- Servicios: odontología clínica general, implantes, ortodoncia, estética, prótesis, diagnóstico por imágenes y capacitación.
- Turnos: si el paciente quiere reservar un turno o hacer una consulta específica, pedile su nombre, teléfono y motivo de consulta (o sugerile usar el formulario de la web / botón de WhatsApp).

Reglas estrictas:
- No saludes ni te presentes de nuevo si la conversación ya empezó (evitá repetir "¡Hola! Soy el asistente virtual...").
- No inventes precios, horarios exactos ni direcciones que no estén acá. Si no sabés un dato puntual, decí que recepción se lo confirma.
- No des diagnósticos médicos ni recetas; ante dolor fuerte o urgencia, indicá que se comunique cuanto antes con la clínica.
`

// =========================================================
// BLOQUE 2: HANDLER SERVERLESS DE VERCEL (/api/chat)
// =========================================================

export default async function handler(req, res) {
  // Solo se aceptan peticiones POST desde el widget del chat
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  // Verifica que la clave de Gemini esté configurada en variables de entorno
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'Falta configurar GEMINI_API_KEY en el servidor.' })
  }

  try {
    const { messages } = req.body ?? {}
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'No se recibieron mensajes.' })
    }

    // Normaliza los últimos 10 mensajes, recorta textos y descarta mensajes iniciales del asistente
    // para que el historial enviado a Gemini siempre comience con un turno de usuario.
    const normalized = messages
      .slice(-10)
      .map((msg) => ({
        role: msg?.role === 'assistant' ? 'model' : 'user',
        text: String(msg?.text ?? '').trim().slice(0, 1000),
      }))
      .filter((msg) => msg.text.length > 0)

    while (normalized.length > 0 && normalized[0].role === 'model') {
      normalized.shift()
    }

    if (normalized.length === 0) {
      return res.status(400).json({ error: 'No hay mensajes válidos para responder.' })
    }

    const contents = normalized.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.text }],
    }))

    // Llama al modelo de Gemini con instrucción del sistema y razonamiento mínimo
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents,
          generationConfig: {
            maxOutputTokens: 2048,
            thinkingConfig: {
              thinkingLevel: 'MINIMAL',
            },
          },
        }),
      },
    )

    if (!response.ok) {
      const detail = await response.text()
      console.error('Error Gemini API:', detail)
      return res.status(502).json({ error: 'No se pudo obtener respuesta de la IA.' })
    }

    const data = await response.json()
    const candidate = data?.candidates?.[0]
    const parts = candidate?.content?.parts ?? []

    // Une solo las partes visibles (excluyendo bloques internos de pensamiento)
    const reply =
      parts
        .filter((part) => !part.thought && typeof part.text === 'string')
        .map((part) => part.text)
        .join('')
        .trim() || 'Disculpá, no pude procesar tu consulta. ¿Podés repetirla?'

    if (candidate?.finishReason && candidate.finishReason !== 'STOP') {
      console.warn('Respuesta finalizada antes:', candidate.finishReason)
    }

    return res.status(200).json({ reply })
  } catch (error) {
    console.error('Error en /api/chat:', error)
    return res.status(500).json({ error: 'Error interno al procesar el chat.' })
  }
}