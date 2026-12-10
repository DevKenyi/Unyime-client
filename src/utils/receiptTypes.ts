// Kept separate from receipt.ts (which pulls in jsPDF) so callers that just need the shape or
// a receipt number — like ManualReceiptModal before the user hits "download" — don't statically
// drag the PDF-building code (and jsPDF's bundle weight) into their chunk.

export interface ReceiptLineItem {
  label: string
  amount: number
}

export interface ReceiptInput {
  receiptNumber: string
  issueDateIso: string
  clientName: string
  clientEmail: string
  clientPhone: string
  description: string
  /** Pre-formatted — e.g. "2026-12-20 - 2026-12-23 (3 nights)". Omitted entirely when blank. */
  stayDates: string
  guestCount: string
  subtotal: number
  extraLineItems: ReceiptLineItem[]
  currency: string
  notes: string
}

/** `UNY-20261210-A1B2` — used as the default receipt number for manually entered receipts,
 * which (unlike bookings) have no payment reference to key off of. */
export function generateReceiptNumber(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `UNY-${stamp}-${rand}`
}
