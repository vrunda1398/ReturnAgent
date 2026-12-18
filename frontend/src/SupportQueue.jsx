import { useState } from 'react'

export default function SupportQueue() {
  const [returns, setReturns] = useState(null)
  const [loading, setLoading] = useState(false)
  const [savingReturnId, setSavingReturnId] = useState(null)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')

  async function loadQueue() {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/support/returns')
      if (!response.ok) {
        throw new Error(`Could not load the review queue (${response.status}).`)
      }

      setReturns(await response.json())
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveDeliveryDate(event, returnId) {
    event.preventDefault()
    const deliveredOn = new FormData(event.currentTarget).get('delivered_on')

    setSavingReturnId(returnId)
    setError('')
    setConfirmation('')

    try {
      const response = await fetch(
        `/api/support/returns/${returnId}/delivery-date`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ delivered_on: deliveredOn }),
        }
      )

      const result = await response.json().catch(() => null)

      if (!response.ok || result === null) {
        throw new Error(
          typeof result?.detail === 'string'
            ? result.detail
            : `Could not save the delivery date (${response.status}).`
        )
      }

      setConfirmation(
        `Return #${result.id} updated. Status: ${result.status}.`
      )
      await loadQueue()
    } catch (error) {
      setError(error.message)
    } finally {
      setSavingReturnId(null)
    }
  }

  const busy = loading || savingReturnId !== null

  return (
    <section aria-labelledby="support-queue-heading">
      <h2 id="support-queue-heading">Support queue</h2>

      <button type="button" onClick={loadQueue} disabled={busy}>
        {loading ? 'Loading…' : 'Load review queue'}
      </button>

      {error && <p role="alert">{error}</p>}
      {confirmation && <p role="status">{confirmation}</p>}
      {returns?.length === 0 && <p>No returns need review.</p>}

      {returns?.length > 0 && (
        <ul>
          {returns.map((entry) => (
            <li key={entry.return_id}>
              <strong>Return #{entry.return_id} — {entry.product_name}</strong>
              <p>Customer reason: {entry.customer_reason}</p>
              <p>Review reason: {entry.review_reason}</p>

              {entry.missing_delivery_date && (
                <form
                  onSubmit={(event) => saveDeliveryDate(event, entry.return_id)}
                >
                  <label>
                    Delivery date{' '}
                    <input
                      type="date"
                      name="delivered_on"
                      required
                      disabled={busy}
                    />
                  </label>

                  <button type="submit" disabled={busy}>
                    {savingReturnId === entry.return_id
                      ? 'Saving…'
                      : 'Save and recheck'}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}