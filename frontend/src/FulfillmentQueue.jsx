import { useState } from 'react'

export default function FulfillmentQueue() {
    const [returns, setReturns] = useState(null)
    const [busy, setBusy] = useState(false)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    async function refreshQueue() {
        const response = await fetch('/api/staff/fulfillment')
        if (!response.ok) {
            throw new Error(`Could not load the fulfillment queue (${response.status}).`)
        }
        setReturns(await response.json())
    }

    async function loadQueue() {
        setBusy(true)
        setError('')

        try {
            await refreshQueue()
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function markReceived(returnId) {
        setBusy(true)
        setMessage('')
        setError('')

        try {
            const response = await fetch(`/api/returns/${returnId}/receive`, {
                method: 'POST',
            })
            const result = await response.json().catch(() => null)

            if (!response.ok || result === null) {
                throw new Error(
                    result?.detail ?? `Could not confirm receipt (${response.status}).`
                )
            }

            setMessage(`Return #${result.id} marked received.`)
            await refreshQueue()
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function issueRefund(returnId) {
        setBusy(true)
        setMessage('')
        setError('')

        try {
            const createResponse = await fetch(`/api/returns/${returnId}/refund`, {
                method: 'POST',
            })
            const refund = await createResponse.json().catch(() => null)

            if (!createResponse.ok || refund?.id == null) {
                throw new Error(
                    refund?.detail ?? `Could not prepare the refund (${createResponse.status}).`
                )
            }

            const payResponse = await fetch(`/api/refunds/${refund.id}/pay`, {
                method: 'POST',
            })
            const payment = await payResponse.json().catch(() => null)

            if (!payResponse.ok || payment?.status !== 'succeeded') {
                throw new Error(
                    payment?.detail ?? `Could not confirm the refund (${payResponse.status}).`
                )
            }

            setMessage(`Return #${returnId} refunded. Reference: ${payment.payment_reference}.`)
            await refreshQueue()
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    return (
        <section aria-labelledby="fulfillment-heading">
            <h2 id="fulfillment-heading">Fulfillment queue</h2>

            <button type="button" onClick={loadQueue} disabled={busy}>
                {busy ? 'Working…' : 'Load fulfillment queue'}
            </button>

            {error && <p role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}
            {returns?.length === 0 && <p>No returns awaiting fulfillment.</p>}

            {returns?.length > 0 && (
                <ul>
                    {returns.map((entry) => (
                        <li key={entry.return_id}>
                            <strong>Return #{entry.return_id} — {entry.product_name}</strong>
                            <p>Return status: {entry.return_status}</p>
                            <p>Refund status: {entry.refund_status}</p>

                            {entry.return_status === 'awaiting_item' && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => markReceived(entry.return_id)}
                                >
                                    Mark received
                                </button>
                            )}
                            {entry.return_status === 'received' && (
                                <button
                                    type="button"
                                    disabled={busy || entry.paid_amount_cents == null}
                                    onClick={() => issueRefund(entry.return_id)}
                                >
                                    Issue mock refund
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}