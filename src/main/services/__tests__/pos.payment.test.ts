import { describe, expect, it } from 'vitest'
import type { PosPaymentRequest } from '../../../shared/types'
import {
  isTerminalPaymentState,
  PosPaymentRegistry
} from '../pos/pos-payment-registry'

const request: PosPaymentRequest = {
  requestId: 'invoice-42',
  amount: 250000,
  reference: 'INV-42'
}

describe('POS payment registry', () => {
  it('keeps one active payment and prevents duplicate requests', () => {
    const registry = new PosPaymentRegistry()
    const first = registry.begin(request, 'IRT', 1000)

    expect(first.accepted).toBe(true)
    expect(first.duplicate).toBe(false)
    expect(registry.getActive()?.requestId).toBe('invoice-42')

    const duplicate = registry.begin(request, 'IRT', 1001)

    expect(duplicate.accepted).toBe(false)
    expect(duplicate.duplicate).toBe(true)
    expect(duplicate.result.requestId).toBe('invoice-42')
  })

  it('rejects a different request while a payment is in progress', () => {
    const registry = new PosPaymentRegistry()
    registry.begin(request, 'IRT', 1000)

    const second = registry.begin(
      { requestId: 'invoice-43', amount: 1000 },
      'IRT',
      1001
    )

    expect(second.accepted).toBe(false)
    expect(second.duplicate).toBe(false)
    expect(second.result.errorCode).toBe('PAYMENT_IN_PROGRESS')
    expect(second.result.state).toBe('failed')
  })

  it('remembers completed requests so they are never sent twice', () => {
    const registry = new PosPaymentRegistry()
    registry.begin(request, 'IRT', 1000)

    const completed = registry.complete(
      {
        state: 'approved',
        approved: true,
        traceNumber: '123456',
        maskedPan: '****1111'
      },
      2000
    )

    expect(completed?.state).toBe('approved')
    expect(completed?.completedAt).toBe(2000)
    expect(registry.getActive()).toBeNull()

    const again = registry.begin(request, 'IRT', 3000)

    expect(again.accepted).toBe(false)
    expect(again.duplicate).toBe(true)
    expect(again.result.traceNumber).toBe('123456')
  })

  it('classifies terminal states correctly', () => {
    expect(isTerminalPaymentState('approved')).toBe(true)
    expect(isTerminalPaymentState('declined')).toBe(true)
    expect(isTerminalPaymentState('cancelled')).toBe(true)
    expect(isTerminalPaymentState('timeout')).toBe(true)
    expect(isTerminalPaymentState('failed')).toBe(true)
    expect(isTerminalPaymentState('unknown')).toBe(true)
    expect(isTerminalPaymentState('awaiting_card')).toBe(false)
    expect(isTerminalPaymentState('processing')).toBe(false)
  })
})
