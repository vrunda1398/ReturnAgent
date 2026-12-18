import { useState } from 'react'

const statusLabels = {
  not_started: 'Not started',
  pending: 'Pending',
  succeeded: 'Completed',
}

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

export default function RefundStatus({ returnId }) {
  const [refund, setRefund] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function checkRefund() {
    setLoading(true)
    setError('')
    setRefund(null)

    try {
      const response = await fetch(`/api/returns/${returnId}/refund`)
      if (!response.ok) {
        throw new Error(`Could not load refund status (${response.status}).`)
      }
      setRefund(await response.json())
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section aria-label="Refund status">
      <button type="button" onClick={checkRefund} disabled={loading}>
        {loading ? 'Checking…' : 'Check refund status'}
      </button>

      {error && <p role="alert">{error}</p>}

      {refund && (
        <div role="status">
          <p>Refund status: {statusLabels[refund.refund_status] ?? refund.refund_status}</p>
          {refund.amount_cents != null && (
            <p>Amount: {dollars.format(refund.amount_cents / 100)}</p>
          )}
          {refund.payment_reference && (
            <p>Payment reference: {refund.payment_reference}</p>
          )}
        </div>
      )}
    </section>
  )
}