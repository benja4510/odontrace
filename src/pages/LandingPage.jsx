// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import "../styles/landing.css"; // Tipografías y variables aisladas bajo .odontrace-landing
import { SiteHeader } from "../components/landing/SiteHeader"; // Cabecera fija con acceso al sistema /panel
import { HeroCarousel } from "../components/landing/HeroCarousel"; // Carrusel principal con los dos banners
import { ServicesSection } from "../components/landing/ServicesSection"; // Grilla de especialidades
import { DiagnosticSection } from "../components/landing/DiagnosticSection"; // Sector de diagnóstico por imagen
import { LocationsSection } from "../components/landing/LocationsSection"; // Bloques alternados de ambas sedes + mapa
import { InsurersSection } from "../components/landing/InsurersSection"; // Obras sociales y coberturas
import { WhyUsSection } from "../components/landing/WhyUsSection"; // Diferenciales del equipo y Odontrace
import { FaqSection } from "../components/landing/FaqSection"; // Acordeón de preguntas frecuentes
import { ContactFormSection } from "../components/landing/ContactFormSection"; // Formulario conectado a WhatsApp
import { SiteFooter } from "../components/landing/SiteFooter"; // Pie de página con redes y sedes
import ChatWidget from "../components/landing/ChatWidget"; // Botón flotante de Chat con IA (solo en landing pública)
import { Reveal } from "../components/landing/Reveal"; // Animación suave fade-up al hacer scroll

// =========================================================
// BLOQUE 2: COMPONENTE PRINCIPAL DE LA LANDING PÚBLICA
// =========================================================

// Landing pública de Grupo Dental Alba montada en la ruta "/" e independiente del tema oscuro del panel.
export default function LandingPage() {
  return (
    <div className="odontrace-landing min-h-screen">
      {/* Enlace accesible para saltar directo al contenido principal */}
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-[#1E3A5F] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Saltar al contenido
      </a>

      {/* Header superior fijo */}
      <SiteHeader />

      {/* Secciones públicas de la clínica */}
      <main id="contenido">
        <section
          id="inicio"
          className="relative scroll-mt-24 bg-slate-950 pt-20"
        >
          <HeroCarousel />
        </section>

        <div className="banner">
          <div className="banner-pista">
            {[0, 1].map((grupo) => (
              <ul key={grupo} aria-hidden={grupo === 1}>
                <li>
                  Acompañando la salud bucal de las familias riojanas desde 2002
                </li>
                <li>
                  Dos sedes en La Rioja para que elijas la que te quede más
                  cómoda
                </li>
                <li>
                  Atendemos OSDE, OSUNLaR, APOS, PAMI y pacientes particulares
                </li>
                <li>Profesionales matriculados en cada especialidad</li>
                <li>
                  Implantología, ortodoncia, estética dental y odontopediatría
                </li>
                <li>Pedí tu turno por WhatsApp y coordinamos día y horario</li>
              </ul>
            ))}
          </div>
        </div>

        <Reveal>
          <ServicesSection />
        </Reveal>

        <Reveal delay={60}>
          <DiagnosticSection />
        </Reveal>

        <Reveal>
          <LocationsSection />
        </Reveal>

        <Reveal>
          <InsurersSection />
        </Reveal>

        <Reveal>
          <WhyUsSection />
        </Reveal>

        <Reveal>
          <FaqSection />
        </Reveal>

        <Reveal>
          <ContactFormSection />
        </Reveal>
      </main>

      {/* Pie de página y botón flotante */}
      <SiteFooter />
      <ChatWidget />
    </div>
  );
}
