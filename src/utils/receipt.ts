import { jsPDF } from 'jspdf'
import type { Booking } from '../types'

const MARGIN = 56
const INK = '#111827'
const MUTED = '#6B7280'
const BORDER = '#E5E7EB'
const PRIMARY = '#095C46'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' })
}

// jsPDF's core Helvetica font is WinAnsi-only — it has no ₦ glyph and renders it as "¦", so
// amounts use the ISO currency code instead of currency.ts's symbol-based formatMoney.
function pdfMoney(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString()}`
}

function hr(doc: jsPDF, y: number) {
  const width = doc.internal.pageSize.getWidth()
  doc.setDrawColor(BORDER)
  doc.line(MARGIN, y, width - MARGIN, y)
}

function sectionLabel(doc: jsPDF, text: string, y: number) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(MUTED)
  doc.text(text.toUpperCase(), MARGIN, y)
}

function keyValueRow(doc: jsPDF, label: string, value: string, y: number, bold = false) {
  const width = doc.internal.pageSize.getWidth()
  doc.setFont('helvetica', bold ? 'bold' : 'normal')
  doc.setFontSize(bold ? 12 : 11)
  doc.setTextColor(bold ? INK : MUTED)
  doc.text(label, MARGIN, y)
  doc.setTextColor(INK)
  doc.text(value, width - MARGIN, y, { align: 'right' })
}

/** Label above, value below — used for fields whose value can be long (property title, stay
 * dates) so it never collides with the right-aligned numbers keyValueRow is meant for. */
function stackedField(doc: jsPDF, label: string, value: string, y: number): number {
  const width = doc.internal.pageSize.getWidth()
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(MUTED)
  doc.text(label, MARGIN, y)
  y += 14
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(INK)
  const lines = doc.splitTextToSize(value, width - MARGIN * 2)
  doc.text(lines, MARGIN, y)
  return y + lines.length * 13 + 12
}

/** Builds a one-page PDF receipt for a paid booking. Kept separate from the download
 * trigger below so the layout logic can run (and be checked) outside a browser too. */
export function buildReceiptPdf(booking: Booking): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const width = doc.internal.pageSize.getWidth()
  let y = 70

  doc.setFillColor(PRIMARY)
  doc.roundedRect(MARGIN, y - 24, 32, 32, 8, 8, 'F')
  doc.setTextColor('#FFFFFF')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text('U', MARGIN + 16, y - 2, { align: 'center' })

  doc.setTextColor(INK)
  doc.setFontSize(17)
  doc.text('Unyimi', MARGIN + 44, y - 6)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(MUTED)
  doc.text('Payment Receipt', MARGIN + 44, y + 10)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(INK)
  doc.text(`Receipt No. ${booking.paymentReference}`, width - MARGIN, y - 6, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(MUTED)
  doc.text(`Date issued: ${formatDate(new Date().toISOString())}`, width - MARGIN, y + 10, { align: 'right' })

  y += 34
  hr(doc, y)
  y += 26

  sectionLabel(doc, 'Billed to', y)
  y += 16
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.setTextColor(INK)
  doc.text(booking.guestName, MARGIN, y)
  y += 16
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.setTextColor(MUTED)
  doc.text(booking.guestEmail, MARGIN, y)
  y += 14
  doc.text(booking.guestPhone, MARGIN, y)
  y += 24

  hr(doc, y)
  y += 26

  sectionLabel(doc, 'Details', y)
  y += 18
  y = stackedField(doc, 'Property', booking.propertyTitle, y)
  y = stackedField(doc, 'Stay dates', `${booking.checkInDate} - ${booking.checkOutDate} (${booking.nights} night${booking.nights === 1 ? '' : 's'})`, y)
  y = stackedField(doc, 'Guests', String(booking.guestCount), y)

  hr(doc, y)
  y += 26

  keyValueRow(doc, 'Subtotal', pdfMoney(booking.subtotal, booking.currency), y)
  y += 18
  if (booking.cleaningFee) {
    keyValueRow(doc, 'Cleaning fee', pdfMoney(booking.cleaningFee, booking.currency), y)
    y += 18
  }
  if (booking.serviceCharge) {
    keyValueRow(doc, 'Service charge', pdfMoney(booking.serviceCharge, booking.currency), y)
    y += 18
  }
  y += 8
  hr(doc, y)
  y += 22
  keyValueRow(doc, 'Total paid', pdfMoney(booking.total, booking.currency), y, true)
  y += 34

  hr(doc, y)
  y += 26
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(MUTED)
  doc.text('Thank you for choosing Unyimi.', width / 2, y, { align: 'center' })

  return doc
}

/** Triggers the browser download of the receipt PDF for a paid booking. */
export function downloadBookingReceipt(booking: Booking) {
  buildReceiptPdf(booking).save(`unyimi-receipt-${booking.paymentReference}.pdf`)
}
