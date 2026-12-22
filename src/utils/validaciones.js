const SOLO_TEXTO_REGEX = /^[\p{L}\s'\u2019-]+$/u
const TIENE_NUMEROS_REGEX = /\d/

const TELEFONO_REGEX = /^\+?[\d\s-]+$/
const TIENE_LETRAS_REGEX = /\p{L}/u
const SOLO_DIGITOS_REGEX = /^\d+$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Valida campos de solo texto (nombre, apellido, especialidad, etc.).
 * Permite letras (incluyendo tildes, ñ, Ñ), espacios, apóstrofes y guiones.
 */
export function validarSoloTexto(
  valor,
  { requerido = false, etiqueta = 'Este campo' } = {},
) {
  const texto = String(valor ?? '').trim()

  if (!texto) {
    return requerido ? `${etiqueta} es obligatorio.` : null
  }

  if (TIENE_NUMEROS_REGEX.test(texto)) {
    return `${etiqueta} solo admite letras, no se permiten números.`
  }

  if (!SOLO_TEXTO_REGEX.test(texto)) {
    return `${etiqueta} solo admite letras, espacios, apóstrofes y guiones.`
  }

  return null
}

/**
 * Valida campos de teléfono.
 * Permite únicamente números, espacios, guiones y un '+' opcional al inicio.
 */
export function validarTelefono(valor, { requerido = false } = {}) {
  const texto = String(valor ?? '').trim()

  if (!texto) {
    return requerido ? 'El teléfono es obligatorio.' : null
  }

  if (TIENE_LETRAS_REGEX.test(texto)) {
    return 'El teléfono solo admite números, no se permiten letras.'
  }

  if (!TELEFONO_REGEX.test(texto) || !TIENE_NUMEROS_REGEX.test(texto)) {
    return "El teléfono solo admite números, espacios, guiones y un '+' al inicio."
  }

  return null
}

/**
 * Valida DNI: únicamente números, sin puntos, espacios ni letras.
 */
export function validarDNI(valor, { requerido = true } = {}) {
  const texto = String(valor ?? '').trim()

  if (!texto) {
    return requerido ? 'El DNI es obligatorio.' : null
  }

  if (TIENE_LETRAS_REGEX.test(texto)) {
    return 'El DNI solo admite números, no se permiten letras.'
  }

  if (!SOLO_DIGITOS_REGEX.test(texto)) {
    return 'El DNI solo admite números, sin puntos ni espacios.'
  }

  return null
}

/**
 * Validación básica de formato de correo electrónico.
 */
export function validarEmail(valor, { requerido = false } = {}) {
  const texto = String(valor ?? '').trim()

  if (!texto) {
    return requerido ? 'El email es obligatorio.' : null
  }

  if (!EMAIL_REGEX.test(texto)) {
    return 'Ingresá un correo electrónico válido.'
  }

  return null
}

export const getFieldInputClass = (baseClass, hasError) =>
  hasError
    ? `${baseClass} border-red-500 focus:border-red-500 focus:ring-red-500/20`
    : `${baseClass} border-slate-200 focus:border-teal-600 focus:ring-teal-600/20`
