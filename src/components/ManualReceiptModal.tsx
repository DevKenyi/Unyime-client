import { useState } from 'react'
import { X } from 'lucide-react'
import { generateReceiptNumber, type ReceiptInput } from '../utils/receiptTypes'

interface Props {
  onClose: () => void
}

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function parseAmount(value: string): number {
  return Number(value.replace(/[^0-9.]/g, '')) || 0
}

export default function ManualReceiptModal({ onClose }: Props) {
  const [receiptNumber, setReceiptNumber] = useState(generateReceiptNumber)
  const [issueDate, setIssueDate] = useState(todayISO)
  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [description, setDescription] = useState('')
  const [checkInDate, setCheckInDate] = useState('')
  const [checkOutDate, setCheckOutDate] = useState('')
  const [guestCount, setGuestCount] = useState('')
  const [currency, setCurrency] = useState<'NGN' | 'ZAR'>('NGN')
  const [subtotal, setSubtotal] = useState('')
  const [cleaningFee, setCleaningFee] = useState('')
  const [serviceCharge, setServiceCharge] = useState('')
  const [notes, setNotes] = useState('')

  const subtotalAmount = parseAmount(subtotal)
  const cleaningFeeAmount = parseAmount(cleaningFee)
  const serviceChargeAmount = parseAmount(serviceCharge)
  const total = subtotalAmount + cleaningFeeAmount + serviceChargeAmount
  const canGenerate = clientName.trim().length > 0 && description.trim().length > 0 && total > 0

  const handleGenerate = async () => {
    const stayDates = checkInDate && checkOutDate ? `${checkInDate} - ${checkOutDate}` : ''
    const input: ReceiptInput = {
      receiptNumber: receiptNumber.trim(),
      issueDateIso: issueDate,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: clientPhone.trim(),
      description: description.trim(),
      stayDates,
      guestCount: guestCount.trim(),
      subtotal: subtotalAmount,
      extraLineItems: [
        { label: 'Cleaning fee', amount: cleaningFeeAmount },
        { label: 'Service charge', amount: serviceChargeAmount },
      ],
      currency,
      notes: notes.trim(),
    }
    const { downloadReceipt } = await import('../utils/receipt')
    downloadReceipt(input)
    onClose()
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 50,
        display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
        overflowY: 'auto', padding: '40px 16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card"
        style={{ width: '100%', maxWidth: 560, padding: 24 }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>Manual receipt</h2>
            <p style={{ fontSize: 13, color: '#6B7280', margin: '4px 0 0' }}>
              For edge cases not tied to a booking — cash payments, off-platform services, adjustments.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="form-row-2" style={{ display: 'grid', gap: 16 }}>
          <div className="form-group">
            <label>Receipt No.</label>
            <input className="input" value={receiptNumber} onChange={(e) => setReceiptNumber(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Date issued</label>
            <input className="input" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
          </div>
        </div>

        <div className="form-group">
          <label>Client name *</label>
          <input className="input" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Jane Doe" />
        </div>
        <div className="form-row-2" style={{ display: 'grid', gap: 16 }}>
          <div className="form-group">
            <label>Email</label>
            <input className="input" type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input className="input" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} />
          </div>
        </div>

        <div className="form-group">
          <label>For (what's this receipt for) *</label>
          <input
            className="input" value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Cash payment — 3-night stay at Lekki Villa"
          />
        </div>

        <div className="form-row-2" style={{ display: 'grid', gap: 16 }}>
          <div className="form-group">
            <label>Check-in (optional)</label>
            <input className="input" type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Check-out (optional)</label>
            <input className="input" type="date" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} />
          </div>
        </div>

        <div className="form-row-2" style={{ display: 'grid', gap: 16 }}>
          <div className="form-group">
            <label>Guests (optional)</label>
            <input className="input" type="number" min={0} value={guestCount} onChange={(e) => setGuestCount(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Currency</label>
            <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value as 'NGN' | 'ZAR')}>
              <option value="NGN">NGN</option>
              <option value="ZAR">ZAR</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Subtotal *</label>
          <input className="input" inputMode="decimal" value={subtotal} onChange={(e) => setSubtotal(e.target.value)} placeholder="0.00" />
        </div>
        <div className="form-row-2" style={{ display: 'grid', gap: 16 }}>
          <div className="form-group">
            <label>Cleaning fee (optional)</label>
            <input className="input" inputMode="decimal" value={cleaningFee} onChange={(e) => setCleaningFee(e.target.value)} placeholder="0.00" />
          </div>
          <div className="form-group">
            <label>Service charge (optional)</label>
            <input className="input" inputMode="decimal" value={serviceCharge} onChange={(e) => setServiceCharge(e.target.value)} placeholder="0.00" />
          </div>
        </div>

        <div className="form-group">
          <label>Notes (optional)</label>
          <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <p style={{ fontSize: 15, fontWeight: 700, color: '#095C46', textAlign: 'right', margin: '8px 0 16px' }}>
          Total: {currency} {total.toLocaleString()}
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!canGenerate} onClick={handleGenerate}>
            Download PDF
          </button>
        </div>
      </div>
    </div>
  )
}
