import { jsPDF } from 'jspdf'

export function generarReciboPdf({
  numeroRecibo,
  fecha,
  sede,
  paciente,
  afiliado,
  practica,
  metodoPago,
  monto,
}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'landscape' })

  doc.setFontSize(16)
  doc.setTextColor(30, 58, 95) // #1E3A5F
  doc.text('Grupo Dental Alba — Odontrace', 14, 18)

  doc.setFontSize(10)
  doc.setTextColor(80)
  doc.text(`Recibo N.º: ${numeroRecibo}`, 140, 16)
  doc.text(`Fecha: ${fecha}`, 140, 22)
  doc.text(`Sede: ${sede}`, 14, 26)

  doc.line(14, 31, 196, 31)

  doc.setFontSize(11)
  doc.setTextColor(20)
  doc.text(`Paciente: ${paciente}`, 14, 42)
  doc.text(`Afiliado: ${afiliado || 'Particular'}`, 14, 50)
  doc.text(`Práctica / Concepto: ${practica || 'Atención odontológica'}`, 14, 58)
  doc.text(`Medio de pago: ${metodoPago}`, 14, 66)

  doc.setFontSize(14)
  doc.text(`Total abonado: $ ${Number(monto || 0).toLocaleString('es-AR')}`, 14, 80)

  doc.setFontSize(9)
  doc.setTextColor(180, 40, 40)
  doc.text('DOCUMENTO DEMOSTRATIVO — SIN VALIDEZ FISCAL', 14, 132)

  doc.save(`recibo-${numeroRecibo}.pdf`)
}