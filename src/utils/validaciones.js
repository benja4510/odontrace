// =========================================================
// BLOQUE 1: EXPRESIONES REGULARES (reglas de formato)
// =========================================================

const SOLO_TEXTO_REGEX = /^[\p{L}\s'\u2019-]+$/u // Solo letras Unicode (con tildes y ñ), espacios, apóstrofes y guiones
const TIENE_NUMEROS_REGEX = /\d/ // Detecta si el texto contiene al menos un dígito (0-9)

const TELEFONO_REGEX = /^\+?[\d\s-]+$/ // Permite '+' opcional al inicio seguido de dígitos, espacios o guiones
const TIENE_LETRAS_REGEX = /\p{L}/u // Detecta si el texto contiene al menos una letra
const SOLO_DIGITOS_REGEX = /^\d+$/ // Exige que toda la cadena sea únicamente números
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/ // Validación básica con formato usuario@dominio.extensión

// =========================================================
// BLOQUE 2: FUNCIONES DE VALIDACIÓN (reutilizables en formularios)
// =========================================================

// Valida campos de solo texto (nombre, apellido, especialidad) al escribir o al enviar el formulario.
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

// Valida campos de teléfono (solo números, espacios, guiones y '+' al inicio) al escribir o enviar.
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

// Valida el DNI exigiendo solo dígitos (sin puntos, espacios ni letras) al escribir o enviar.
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

// Valida el formato básico de correo electrónico cuando el usuario escribe o envía el formulario.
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

// =========================================================
// BLOQUE 3: AYUDANTES DE ESTILO (clases CSS dinámicas)
// =========================================================

// Devuelve las clases del input resaltando el borde en rojo si hay error de validación.
export const getFieldInputClass = (baseClass, hasError) =>
  hasError
    ? `${baseClass} border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500 dark:focus:border-red-400`
    : `${baseClass} border-slate-200 focus:border-teal-600 focus:ring-teal-600/20 dark:border-slate-700 dark:focus:border-teal-500 dark:focus:ring-teal-500/20`
