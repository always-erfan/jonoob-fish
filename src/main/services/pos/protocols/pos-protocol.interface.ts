import type {
  PosPaymentRequest,
  PosPaymentState,
  PosProtocolDescriptor
} from '../../../../shared/types'

export interface PosFrameParser {
  feed(chunk: Buffer): Buffer[]
  reset(): void
}

export interface PosPaymentSignal {
  state: PosPaymentState
  traceNumber?: string | null
  rrn?: string | null
  maskedPan?: string | null
  message?: string | null
  errorCode?: string | null
}

/**
 * A protocol only describes framing and payment semantics.
 * Serial transport stays independent from this layer.
 */
export interface PosProtocol {
  readonly info: PosProtocolDescriptor
  createParser(): PosFrameParser
  encodePayment?(request: PosPaymentRequest): Buffer
  decodePayment?(frame: Buffer): PosPaymentSignal | null
  encodeCancel?(): Buffer | null
}
