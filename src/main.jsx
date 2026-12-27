// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { StrictMode } from 'react' // Activa verificaciones adicionales de React en desarrollo
import { createRoot } from 'react-dom/client' // Punto de montaje moderno de React 19
import { ThemeProvider } from './context/ThemeContext.jsx' // Proveedor global de modo claro/oscuro
import './index.css' // Estilos globales de Tailwind CSS v4 y reglas del odontograma
import App from './App.jsx' // Componente raíz con las rutas de Odontrace

// =========================================================
// BLOQUE 2: MONTAJE DE LA APLICACIÓN
// =========================================================

// Renderiza la aplicación envuelta en StrictMode y ThemeProvider dentro del contenedor #root.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
)
