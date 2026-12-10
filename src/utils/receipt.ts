import { jsPDF } from 'jspdf'
import type { Booking } from '../types'
import type { ReceiptInput } from './receiptTypes'

const MARGIN = 56
const INK = '#111827'
const MUTED = '#6B7280'
const BORDER = '#E5E7EB'
const PRIMARY = '#095C46'

function formatDate(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' })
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

/** Builds a one-page PDF receipt. Kept separate from the download triggers below so the
 * layout logic can run (and be checked) outside a browser too. */
export function buildReceiptPdf(input: ReceiptInput): jsPDF {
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
  doc.setFontSize(9)
  doc.setTextColor(MUTED)
  doc.text('Payment Receipt', MARGIN + 44, y + 6)
  // Brand motto — subtle and small on purpose (requirement: must not compete with the receipt
  // title, reference, or amounts above/below it). Italic + brand-green ties it to the logo color
  // without adding visual weight.
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(8.5)
  doc.setTextColor(PRIMARY)
  doc.text('Stay Easy. Feel at Home.', MARGIN + 44, y + 17)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor('#9CA3AF')
  doc.text('Beautiful stays. Trusted hosts.', MARGIN + 44, y + 27)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(INK)
  doc.text(`Receipt No. ${input.receiptNumber}`, width - MARGIN, y - 6, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(MUTED)
  doc.text(`Date issued: ${formatDate(input.issueDateIso)}`, width - MARGIN, y + 10, { align: 'right' })

  y += 51
  hr(doc, y)
  y += 26

  sectionLabel(doc, 'Billed to', y)
  y += 16
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.setTextColor(INK)
  doc.text(input.clientName, MARGIN, y)
  if (input.clientEmail) {
    y += 16
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10.5)
    doc.setTextColor(MUTED)
    doc.text(input.clientEmail, MARGIN, y)
  }
  if (input.clientPhone) {
    y += 14
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10.5)
    doc.setTextColor(MUTED)
    doc.text(input.clientPhone, MARGIN, y)
  }
  y += 24

  hr(doc, y)
  y += 26

  sectionLabel(doc, 'Details', y)
  y += 18
  y = stackedField(doc, 'For', input.description, y)
  if (input.stayDates) y = stackedField(doc, 'Stay dates', input.stayDates, y)
  if (input.guestCount) y = stackedField(doc, 'Guests', input.guestCount, y)

  hr(doc, y)
  y += 26

  keyValueRow(doc, 'Subtotal', pdfMoney(input.subtotal, input.currency), y)
  y += 18
  for (const item of input.extraLineItems) {
    if (!item.amount) continue
    keyValueRow(doc, item.label, pdfMoney(item.amount, input.currency), y)
    y += 18
  }
  const total = input.subtotal + input.extraLineItems.reduce((sum, item) => sum + item.amount, 0)
  y += 8
  hr(doc, y)
  y += 22
  keyValueRow(doc, 'Total paid', pdfMoney(total, input.currency), y, true)
  y += 34

  if (input.notes) {
    hr(doc, y)
    y += 26
    y = stackedField(doc, 'Notes', input.notes, y)
  }

  hr(doc, y)
  y += 26
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(MUTED)
  doc.text('Thank you for choosing Unyimi.', width / 2, y, { align: 'center' })

  return doc
}

export function downloadReceipt(input: ReceiptInput) {
  buildReceiptPdf(input).save(`unyimi-receipt-${input.receiptNumber}.pdf`)
}

function bookingToReceiptInput(booking: Booking): ReceiptInput {
  return {
    receiptNumber: booking.paymentReference,
    issueDateIso: new Date().toISOString(),
    clientName: booking.guestName,
    clientEmail: booking.guestEmail,
    clientPhone: booking.guestPhone,
    description: booking.propertyTitle,
    stayDates: `${booking.checkInDate} - ${booking.checkOutDate} (${booking.nights} night${booking.nights === 1 ? '' : 's'})`,
    guestCount: String(booking.guestCount),
    subtotal: booking.subtotal,
    extraLineItems: [
      { label: 'Cleaning fee', amount: booking.cleaningFee },
      { label: 'Service charge', amount: booking.serviceCharge },
    ],
    currency: booking.currency,
    notes: '',
  }
}

/** Triggers the browser download of the receipt PDF for a paid booking. */
export function downloadBookingReceipt(booking: Booking) {
  downloadReceipt(bookingToReceiptInput(booking))
}
