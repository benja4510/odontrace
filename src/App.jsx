import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { SedeProvider } from './context/SedeContext'
import PanelLayout from './layouts/PanelLayout'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/panel/DashboardPage'
import PacientesPage from './pages/panel/PacientesPage'
import TurnosPage from './pages/panel/TurnosPage'
import HistoriaClinicaPage from './pages/panel/HistoriaClinicaPage'
import FacturacionPage from './pages/panel/FacturacionPage'
import CatalogosPage from './pages/panel/CatalogosPage'

function App() {
  return (
    <SedeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route path="/panel" element={<PanelLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="pacientes" element={<PacientesPage />} />
            <Route path="turnos" element={<TurnosPage />} />
            <Route path="historia-clinica" element={<HistoriaClinicaPage />} />
            <Route path="facturacion" element={<FacturacionPage />} />
            <Route path="catalogos" element={<CatalogosPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SedeProvider>
  )
}

export default App
