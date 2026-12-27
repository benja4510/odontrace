// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { createContext, useContext, useEffect, useState } from 'react' // Hooks de React para crear y consumir el contexto global de tema

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const THEME_STORAGE_KEY = 'odontrace-theme' // Clave donde se guarda la preferencia del usuario en localStorage
const ThemeContext = createContext(null) // Contexto global que comparte theme, isDark y toggleTheme

// Lee el tema inicial desde localStorage y usa 'light' si todavía no hay nada guardado.
function getInitialTheme() {
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

// =========================================================
// BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
// =========================================================

// Proveedor global que sincroniza la clase "dark" en <html> y persiste la elección en localStorage.
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme) // Tema actual: 'light' o 'dark'

  // Aplica o quita la clase "dark" en el elemento raíz <html> cada vez que cambia el tema.
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignora errores si localStorage no está disponible en el navegador
    }
  }, [theme])

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Alterna el tema global entre modo claro y modo oscuro al pulsar el botón del header.
  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const isDark = theme === 'dark' // Atajo booleano útil para íconos, tooltips y el odontograma

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <ThemeContext.Provider value={{ theme, isDark, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

// Hook personalizado para leer o cambiar el tema desde cualquier componente envuelto en ThemeProvider.
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme debe usarse dentro de un ThemeProvider')
  }
  return context
}
