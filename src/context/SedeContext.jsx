import { createContext, useContext, useState } from 'react'

export const SEDES = ['Sede Bazán y Bustos', 'Sede Av. Ángel Vicente Peñaloza']

const SedeContext = createContext(null)

export function SedeProvider({ children }) {
  const [sede, setSede] = useState(SEDES[0])

  return (
    <SedeContext.Provider value={{ sede, setSede, sedes: SEDES }}>
      {children}
    </SedeContext.Provider>
  )
}

export function useSede() {
  const context = useContext(SedeContext)
  if (!context) {
    throw new Error('useSede debe usarse dentro de un SedeProvider')
  }
  return context
}
