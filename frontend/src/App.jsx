import { useEffect, useState } from 'react'
import SupportQueue from './SupportQueue'
import RefundStatus from './RefundStatus'
import FulfillmentQueue from './FulfillmentQueue'

export default function App() {
  const [items, setItems] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [selectedItemId, setSelectedItemId] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submissionMessage, setSubmissionMessage] = useState('')
  const [eligibilityMessage, setEligibilityMessage] = useState('')

  const [returnId, setReturnId] = useState(null)
  const [explanation, setExplanation] = useState(null)
  const [explanationError, setExplanationError] = useState('')
  const [explaining, setExplaining] = useState(false)

  useEffect(() => {
    async function loadItems() {
      try {
        const response = await fetch('/api/order-items')
        if (!response.ok) {
          throw new Error(`Could not load order items (${response.status}).`)
        }

        setItems(await response.json())
      } catch (error) {
        setLoadError(error.message)
      }
    }

    loadItems()
  }, [])

  async function submitReturn(event) {
    event.preventDefault()
    if (!selectedItemId || !reason.trim() || submitting || explaining) return

    setSubmitting(true)
    setSubmissionMessage('')
    setEligibilityMessage('')
    setReturnId(null)
    setExplanation(null)
    setExplanationError('')

    try {
      const response = await fetch('/api/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_item_id: Number(selectedItemId),
          reason: reason.trim(),
        }),
      })

      if (!response.ok) {
        throw new Error(`Could not submit return (${response.status}).`)
      }

      const savedReturn = await response.json()
      setReturnId(savedReturn.id)
      setSubmissionMessage(`Return #${savedReturn.id} is ${savedReturn.status}.`)

      try {
        const eligibilityResponse = await fetch(
          `/api/returns/${savedReturn.id}/eligibility`
        )

        if (!eligibilityResponse.ok) {
          throw new Error(`Deadline check failed (${eligibilityResponse.status}).`)
        }

        const check = await eligibilityResponse.json()

        if (check.result === 'needs_review') {
          setEligibilityMessage(`Deadline needs review. ${check.reason}`)
        } else {
          const outcome = check.result === 'within_window' ? 'within' : 'outside'
          setEligibilityMessage(
            `Submitted ${check.days_elapsed} days after delivery, ` +
            `${outcome} the ${check.window_days}-day return window.`
          )
        }
      } catch (error) {
        setEligibilityMessage(
          `Your return was saved, but the deadline check could not be completed. ${error.message}`
        )
      }
    } catch (error) {
      setSubmissionMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function explainDecision() {
    if (returnId === null || submitting || explaining) return

    setExplaining(true)
    setExplanation(null)
    setExplanationError('')

    try {
      const response = await fetch(`/api/returns/${returnId}/explain`, {
        method: 'POST',
      })

      const result = await response.json().catch(() => null)

      if (!response.ok || result === null) {
        throw new Error(
          typeof result?.detail === 'string'
            ? result.detail
            : `Explanation unavailable (${response.status}).`
        )
      }

      setExplanation(result)
    } catch (error) {
      setExplanationError(error.message)
    } finally {
      setExplaining(false)
    }
  }

  return (
    <main>
      <h1>Request a return</h1>

      {loadError ? (
        <p role="alert">{loadError}</p>
      ) : items === null ? (
        <p>Loading order items…</p>
      ) : items.length === 0 ? (
        <p>No order items found.</p>
      ) : (
        <form onSubmit={submitReturn}>
          <label>
            Order item{' '}
            <select
              value={selectedItemId}
              onChange={(event) => setSelectedItemId(event.target.value)}
              required
            >
              <option value="" disabled>Choose an item</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.product_name}
                </option>
              ))}
            </select>
          </label>

          <p>
            <label>
              Reason for return{' '}
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={1000}
                required
              />
            </label>
          </p>

          <button
            type="submit"
            disabled={submitting || explaining || !selectedItemId || !reason.trim()}
          >
            {submitting ? 'Submitting…' : 'Submit return'}
          </button>

          {submissionMessage && <p role="status">{submissionMessage}</p>}
          {eligibilityMessage && <p role="status">{eligibilityMessage}</p>}

          {returnId !== null && (
            <button
              type="button"
              onClick={explainDecision}
              disabled={submitting || explaining}
            >
              {explaining ? 'Generating explanation…' : 'Explain decision'}
            </button>
          )}

          {explanationError && <p role="alert">{explanationError}</p>}

          {explanation && (
            <section aria-label="Decision explanation">
              <p>{explanation.explanation ?? explanation.reason}</p>

              {explanation.policy_text && (
                <>
                  <p>Deadline policy effective {explanation.policy_effective_from}</p>
                  <blockquote>{explanation.policy_text}</blockquote>
                </>
              )}

              {explanation.matching_clause &&
                explanation.matching_clause.clause_key !== 'return_window' && (
                  <>
                    <p>Policy guidance for your return reason</p>
                    <blockquote>{explanation.matching_clause.clause_text}</blockquote>
                  </>
                )}
            </section>
          )}
          {returnId !== null && <RefundStatus key={returnId} returnId={returnId} />}
        </form>
      )}
      <SupportQueue />
      <FulfillmentQueue />
    </main>
  )
}