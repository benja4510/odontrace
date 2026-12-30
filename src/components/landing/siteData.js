// =========================================================
// BLOQUE 1: HELPERS Y DATOS GENERALES DE LA CLÍNICA
// =========================================================

// Une nombres de clases CSS filtrando valores vacíos o falsos (reemplazo simple de clsx/cn).
export function cn(...inputs) {
  return inputs.filter(Boolean).join(' ')
}

export const clinic = {
  name: 'Grupo Dental Alba', // Nombre público de la clínica
  systemName: 'Odontrace', // Nombre del sistema de gestión interno
  city: 'La Rioja', // Ciudad donde operan ambas sedes
  whatsappNumber: '5493804665350', // Número principal de WhatsApp en formato internacional
  generalMessage: 'Hola Grupo Dental Alba, quiero solicitar un turno.', // Mensaje prearmado general
}

export const internalSystemPath = '/panel' // Ruta interna del panel de Odontrace

export const navLinks = [
  { label: 'Inicio', href: '#inicio' },
  { label: 'Servicios', href: '#servicios' },
  { label: 'Sucursales', href: '#sucursales' },
  { label: 'Equipo', href: '#equipo' },
  { label: 'Contacto', href: '#consulta' },
] // Enlaces principales de navegación en el header y el footer


//DATOS DE LOS SERVICIOS Y ESPECIALIDADES ODONTOLÓGICAS 
export const SERVICIOS = [
  {
    id: 'implantologia',
    title: 'Implantología',
    description:
      'Reemplazos dentales permanentes y de aspecto natural con implantes de titanio y coronas de cerámica.',
    image: '/servicios/implantologia.jpeg',
    alt: 'Implantología dental - implante de titanio sobre bandeja clínica',
  },
  {
    id: 'ortodoncia',
    title: 'Ortodoncia',
    description:
      'Alineación dental precisa para niños, adolescentes y adultos con brackets y planes personalizados.',
    image: '/servicios/ortodoncia.jpeg',
    alt: 'Ortodoncia con brackets metálicos',
  },
  {
    id: 'estetica',
    title: 'Estética Dental',
    description:
      'Blanqueamiento profesional, carillas y diseño de sonrisa para lograr armonía y naturalidad.',
    image: '/servicios/estetica.jpeg',
    alt: 'Estética dental - comparación antes y después de blanqueamiento',
  },
  {
    id: 'endodoncia',
    title: 'Endodoncia',
    description:
      'Tratamientos de conducto con instrumental de precisión para aliviar el dolor y conservar tu pieza dental.',
    image: '/servicios/endodoncia.jpeg',
    alt: 'Modelo dental anatómico para endodoncia',
  },
  {
    id: 'odontopediatria',
    title: 'Odontopediatría',
    description:
      'Atención cuidadosa y preventiva para los más chicos, construyendo hábitos saludables desde temprana edad.',
    image: '/servicios/odontopediatria.jpeg',
    alt: 'Revisión odontopediátrica con espejo dental',
  },
  {
    id: 'limpieza',
    title: 'Limpieza y Cuidado Dental',
    description:
      'Control de encías y prevención periódica para mantener tu salud bucal.',
    image: '/servicios/limpieza.jpeg',
    alt: 'Limpieza dental ultrasónica con chorro de agua',
  },
] // Listado de especialidades y servicios mostrados en la landing

// =========================================================
// BLOQUE 2: GENERADORES DE ENLACES (WhatsApp y Google Maps)
// =========================================================

// Construye la URL de WhatsApp con un mensaje codificado correctamente.
export function whatsappUrl(message = clinic.generalMessage) {
  return `https://wa.me/${clinic.whatsappNumber}?text=${encodeURIComponent(message)}`
}

// Construye la URL de WhatsApp personalizada para solicitar turno en una sede específica.
export function locationWhatsappUrl(location) {
  return `https://wa.me/${location.whatsappNumber}?text=${encodeURIComponent(
    `Hola, quiero solicitar un turno en la ${location.name}.`,
  )}`
}

// Construye la URL de búsqueda en Google Maps a partir de la dirección de la sede.
export function locationMapsUrl(location) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.address)}`
}

// =========================================================
// BLOQUE 3: SEDES Y REDES SOCIALES
// =========================================================

export const locations = [
  {
    id: 'bazan-bustos',
    name: 'Sede Bazán y Bustos',
    address: 'Abel Bazán y Bustos 155, La Rioja',
    hours: ['Lun a Vie · 8:00 a 21:30'],
    phone: '(0380) 466-5350',
    phoneHref: 'tel:+543804665350',
    whatsappNumber: '5493804665350',
    photos: [
      {
        src: '/SillonGPA.jpg',
        alt: 'Sillón dental del consultorio de la Sede Bazán y Bustos',
      },
      {
        src: '/GPArecepcionEditada.jpeg',
        alt: 'Recepción de la Sede Bazán y Bustos con el logo de Grupo Dental Alba en la pared',
      },
    ],
  },
  {
    id: 'penaloza',
    name: 'Sede Av. Ángel Vicente Peñaloza',
    address: 'Av. Ángel Vicente Peñaloza 463, La Rioja',
    hours: ['Lun a Vie · 9:00 a 13:00 y 16:00 a 21:00'],
    phone: '(0380) 466-5350',
    phoneHref: 'tel:+543804665350',
    whatsappNumber: '5493804665350',
    photos: [
      {
        src: '/Sede2.jpg',
        alt: 'Sillón dental y equipo del consultorio de la Sede Av. Ángel Vicente Peñaloza',
      },
      {
        src: '/sede2logo.jpg',
        alt: 'Cartel del logo de Grupo Dental Alba en la pared de la Sede Av. Ángel Vicente Peñaloza',
        className: 'scale-125 object-[center_45%]',
      },
    ],
  },
] // Información, horarios y fotos reales (en /public) de cada sede

export const socialLinks = [
  {
    id: 'whatsapp',
    label: 'WhatsApp de Grupo Dental Alba',
    href: whatsappUrl(),
  },
  {
    id: 'instagram',
    label: 'Instagram de Grupo Dental Alba',
    href: 'https://www.instagram.com/grupodentalalba',
  },
  {
    id: 'facebook',
    label: 'Facebook de Grupo Dental Alba',
    href: 'https://www.facebook.com/grupodentalalba',
  },
] // Canales y redes sociales mostrados en el pie de página