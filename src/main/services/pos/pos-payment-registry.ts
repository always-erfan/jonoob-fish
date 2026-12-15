import type {
  PosPaymentRequest,
  PosPaymentResult,
  PosPaymentState
} from '../../../shared/types'

const TERMINAL_STATES: PosPaymentState[] = [
  'approved',
  'declined',
  'cancelled',
  'timeout',
  'failed',
  'unknown'
]

const MAX_COMPLETED_PAYMENTS = 200

export const isTerminalPaymentState = (state: PosPaymentState): boolean => {
  return TERMINAL_STATES.includes(state)
}

export const createPaymentResult = (
  request: PosPaymentRequest,
  currency: string,
  state: PosPaymentState,
  startedAt: number,
  overrides: Partial<PosPaymentResult> = {}
): PosPaymentResult => {
  return {
    requestId: request.requestId,
    state,
    approved: state === 'approved',
    amount: request.amount,
    currency,
    reference: request.reference ?? null,
    traceNumber: null,
    rrn: null,
    maskedPan: null,
    message: null,
    errorCode: null,
    startedAt,
    completedAt: isTerminalPaymentState(state) ? startedAt : null,
    duplicate: false,
    simulated: false,
    ...overrides
  }
}

export interface BeginPaymentResult {
  accepted: boolean
  duplicate: boolean
  result: PosPaymentResult
}

/**
 * Keeps one active payment and remembers completed request ids so the same
 * request cannot be sent to the terminal twice.
 */
export class PosPaymentRegistry {
  private active: PosPaymentResult | null = null
  private completed = new Map<string, PosPaymentResult>()

  begin(
    request: PosPaymentRequest,
    currency: string,
    now: number = Date.now()
  ): BeginPaymentResult {
    const completed = this.completed.get(request.requestId)

    if (completed) {
      return {
        accepted: false,
        duplicate: true,
        result: { ...completed, duplicate: true }
      }
    }

    if (this.active) {
      if (this.active.requestId === request.requestId) {
        return {
          accepted: false,
          duplicate: true,
          result: { ...this.active, duplicate: true }
        }
      }

      return {
        accepted: false,
        duplicate: false,
        result: createPaymentResult(
          request,
          currency,
          'failed',
          now,
          {
            errorCode: 'PAYMENT_IN_PROGRESS',
            message: 'Another payment is already in progress'
          }
        )
      }
    }

    const result = createPaymentResult(
      request,
      currency,
      'preparing',
      now
    )

    this.active = result

    return {
      accepted: true,
      duplicate: false,
      result: { ...result }
    }
  }

  update(patch: Partial<PosPaymentResult>): PosPaymentResult | null {
    if (!this.active) return null

    this.active = { ...this.active, ...patch }

    return { ...this.active }
  }

  complete(
    patch: Partial<PosPaymentResult>,
    now: number = Date.now()
  ): PosPaymentResult | null {
    if (!this.active) return null

    const result: PosPaymentResult = {
      ...this.active,
      ...patch,
      completedAt: now,
      duplicate: false
    }

    this.active = null
    this.completed.set(result.requestId, result)
    this.trim()

    return { ...result }
  }

  getActive(): PosPaymentResult | null {
    return this.active ? { ...this.active } : null
  }

  getCompleted(requestId: string): PosPaymentResult | null {
    const result = this.completed.get(requestId)
    return result ? { ...result } : null
  }

  clear(): void {
    this.active = null
    this.completed.clear()
  }

  private trim(): void {
    while (this.completed.size > MAX_COMPLETED_PAYMENTS) {
      const oldest = this.completed.keys().next().value

      if (oldest === undefined) break

      this.completed.delete(oldest)
    }
  }
}
