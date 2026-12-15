export type PosProtocolId =
  | 'raw'
  | 'custom'
  | 'stx-etx'
  | 'ack-nak'
  | 'zvt'
  | 'nexo-opi'
  | 'iso8583'

export type PosProtocolSupport =
  | 'validated'
  | 'experimental'
  | 'reference-only'
  | 'unavailable'

export type PosConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error'

export type PosFrameDirection = 'rx' | 'tx'

export type PosFrameContext =
  | 'incoming'
  | 'manual'
  | 'payment'
  | 'protocol'
  | 'simulator'
  | 'system'

export type PosParity = 'none' | 'even' | 'odd' | 'mark' | 'space'

export type PosStopBits = 1 | 1.5 | 2

export type PosDataBits = 5 | 6 | 7 | 8

export type PosFlowControl = 'none' | 'rtscts' | 'xonxoff'

export type PosPaymentState =
  | 'preparing'
  | 'awaiting_card'
  | 'processing'
  | 'approved'
  | 'declined'
  | 'cancelled'
  | 'timeout'
  | 'failed'
  | 'unknown'

export interface PosSerialFrame {
  id: number
  timestamp: number
  direction: PosFrameDirection
  context: PosFrameContext
  byteLength: number
  hex: string
  ascii: string
  sensitive: boolean
  simulated: boolean
}

export interface PosDeviceDescriptor {
  id: string
  label: string
  manufacturer: string
  model: string
  protocolId: PosProtocolId
  protocolVerified: boolean
  paymentSupported: boolean
  notes: string
  defaults: Partial<
    Pick<
      PosConfig,
      'baudRate' | 'dataBits' | 'stopBits' | 'parity' | 'flowControl'
    >
  >
}

export interface PosProtocolDescriptor {
  id: PosProtocolId
  label: string
  support: PosProtocolSupport
  paymentSupported: boolean
  description: string
}

export interface PosConfig {
  useSimulator: boolean
  deviceModelId: string
  protocolId: PosProtocolId
  port: string
  baudRate: number
  dataBits: PosDataBits
  stopBits: PosStopBits
  parity: PosParity
  flowControl: PosFlowControl
  paymentTimeoutMs: number
}

export interface PosPaymentRequest {
  requestId: string
  amount: number
  currency?: string
  reference?: string | null
  timeoutMs?: number
}

export interface PosPaymentResult {
  requestId: string
  state: PosPaymentState
  approved: boolean
  amount: number
  currency: string
  reference: string | null
  traceNumber: string | null
  rrn: string | null
  maskedPan: string | null
  message: string | null
  errorCode: string | null
  startedAt: number
  completedAt: number | null
  duplicate: boolean
  simulated: boolean
}

export interface PosStatus {
  connected: boolean
  state: PosConnectionState
  port: string | null
  deviceModelId: string
  deviceLabel: string
  protocolId: PosProtocolId
  protocolLabel: string
  protocolSupport: PosProtocolSupport
  paymentSupported: boolean
  error: string | null
  connectedAt: number | null
  lastRxAt: number | null
  lastTxAt: number | null
  rxBytes: number
  txBytes: number
  activePayment: PosPaymentResult | null
  lastPayment: PosPaymentResult | null
}
