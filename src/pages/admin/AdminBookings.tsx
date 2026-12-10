import { useEffect, useState } from 'react'
import { Calendar, Receipt } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import ManualReceiptModal from '../../components/ManualReceiptModal'
import api from '../../api/axios'
import StatusPill from '../../components/StatusPill'
import { formatMoney } from '../../utils/currency'
import type { Booking } from '../../types'

// jsPDF drags in html2canvas/dompurify for its (unused here) image support, so this stays a
// dynamic import — only loaded once an admin actually downloads a receipt.
const downloadBookingReceipt = (booking: Booking) =>
  import('../../utils/receipt').then((m) => m.downloadBookingReceipt(booking))

function todayISO() {
  return new Date().toISOString().split('T')[0]
}

const POLL_INTERVAL_MS = 30000

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('en-NG', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export default function AdminBookings() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [manualReceiptOpen, setManualReceiptOpen] = useState(false)

  const refresh = () => api.get<Booking[]>('/api/admin/bookings').then(({ data }) => setBookings(data))

  const load = () => {
    setLoading(true)
    refresh().finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // Guests check in/out from their own tracker page — poll so those updates show up here
    // without having to manually reload.
    const interval = setInterval(refresh, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [])

  const markRefunded = async (id: string) => {
    setBusyId(id)
    try {
      const { data } = await api.patch<Booking>(`/api/admin/bookings/${id}/refund`)
      setBookings(prev => prev.map(b => b.id === id ? data : b))
    } finally {
      setBusyId(null)
    }
  }

  const markPaid = async (id: string) => {
    setBusyId(id)
    try {
      const { data } = await api.patch<Booking>(`/api/admin/bookings/${id}/mark-paid`)
      setBookings(prev => prev.map(b => b.id === id ? data : b))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <DashboardLayout>
      <div className="page-shell">
        <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 className="page-title">Bookings</h1>
            <p className="page-subtitle">All bookings across the platform.</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => setManualReceiptOpen(true)}>
            <Receipt size={14} /> Manual receipt
          </button>
        </div>

        {manualReceiptOpen && <ManualReceiptModal onClose={() => setManualReceiptOpen(false)} />}

        {loading && <div style={{ textAlign: 'center', padding: '60px 0' }}><span className="spinner spinner-dark" /></div>}

        {!loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {bookings.map(b => (
              <div key={b.id} className="surface-card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <p style={{ fontSize: 14.5, fontWeight: 700, color: '#111827', margin: '0 0 4px' }}>{b.propertyTitle}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 13, color: '#6B7280', flexWrap: 'wrap' }}>
                      <span>{b.guestName}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={13} /> {b.checkInDate} → {b.checkOutDate}
                      </span>
                      <span>Ref: {b.paymentReference}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#095C46' }}>{formatMoney(b.total, b.currency)}</span>
                    {b.paidAt && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => downloadBookingReceipt(b)}
                        title="Download receipt"
                      >
                        <Receipt size={14} /> Receipt
                      </button>
                    )}
                    {b.status === 'CONFIRMED' ? (
                      b.checkInDate < todayISO() ? (
                        <span className="status-pill status-pending"><span className="status-dot" />Check-in overdue</span>
                      ) : (
                        <span className="status-pill status-paid"><span className="status-dot" />Pending check-in</span>
                      )
                    ) : (
                      <StatusPill status={b.status} />
                    )}
                  </div>
                </div>

                {(b.checkedInAt || b.checkedOutAt) && (
                  <div style={{ display: 'flex', gap: 14, fontSize: 12, color: '#9CA3AF', marginTop: 6 }}>
                    {b.checkedInAt && <span>Checked in {formatTime(b.checkedInAt)}</span>}
                    {b.checkedOutAt && <span>Checked out {formatTime(b.checkedOutAt)}</span>}
                  </div>
                )}

                {b.status === 'PENDING_PAYMENT' && (
                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button className="btn btn-secondary btn-sm" disabled={busyId === b.id} onClick={() => markPaid(b.id)}>
                      {busyId === b.id ? <span className="spinner spinner-dark" /> : 'Mark as paid manually'}
                    </button>
                    <span style={{ fontSize: 12, color: '#9CA3AF' }}>For bank transfer / cash — bypasses the card gateway.</span>
                  </div>
                )}

                {b.refundStatus === 'PENDING' && (
                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="status-pill status-pending"><span className="status-dot" />Refund pending</span>
                    <button className="btn btn-primary btn-sm" disabled={busyId === b.id} onClick={() => markRefunded(b.id)}>
                      Mark refunded
                    </button>
                  </div>
                )}
                {b.refundStatus === 'PROCESSED' && (
                  <div style={{ marginTop: 12 }}>
                    <span className="status-pill status-delivered"><span className="status-dot" />Refunded</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
