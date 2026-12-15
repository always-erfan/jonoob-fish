import type {
  PosFrameContext,
  PosPaymentRequest,
  PosPaymentResult,
  PosSerialFrame
} from '../../../shared/types'

export interface IPosService {
  connect(): Promise<void>
  disconnect(): Promise<void>
  isConnected(): boolean
  getError(): string | null
  sendRaw(data: Buffer, context?: PosFrameContext): Promise<void>
  onData(callback: (frame: PosSerialFrame) => void): void
  onStatusChange(callback: (connected: boolean, error: string | null) => void): void
  onPaymentChange(callback: (payment: PosPaymentResult) => void): void
  startPayment(request: PosPaymentRequest): Promise<PosPaymentResult>
  cancelPayment(): Promise<void>
  getActivePayment(): PosPaymentResult | null
  getLastPayment(): PosPaymentResult | null
}
