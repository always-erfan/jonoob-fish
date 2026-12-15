import type {
  PosConfig,
  PosDataBits,
  PosFlowControl,
  PosParity,
  PosPaymentRequest,
  PosStopBits
} from '../../../shared/types'

const MAX_HEX_PAYLOAD_BYTES = 4096
const MAX_DISPLAY_BYTES = 4096

export interface SafeFramePayload {
  hex: string
  ascii: string
  sensitive: boolean
}

const printable = (byte: number): boolean => byte >= 0x20 && byte <= 0x7e

const asciiView = (buffer: Buffer): string => {
  let out = ''

  for (const byte of buffer) {
    out += printable(byte) ? String.fromCharCode(byte) : '\n'
  }

  return out
}

const luhnValid = (digits: string): boolean => {
  let sum = 0
  let double = false

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let value = Number(digits[i])

    if (double) {
      value *= 2
      if (value > 9) value -= 9
    }

    sum += value
    double = !double
  }

  return sum % 10 === 0
}

/**
 * Detects card-like data (track 2 / PAN) before a frame is logged or exposed.
 * PIN blocks and card numbers must never be persisted or written to logs.
 */
export const containsSensitiveCardData = (buffer: Buffer): boolean => {
  const view = asciiView(buffer)

  if (/%B\d{12,19}\^/.test(view)) return true
  if (/\d{12,19}[=D]\d{4}/.test(view)) return true

  const pattern = /(?:\d[ -]?){13,19}/g
  let match: RegExpExecArray | null

  while ((match = pattern.exec(view))) {
    const digits = match[0].replace(/\D/g, '')

    if (
      digits.length >= 13 &&
      digits.length <= 19 &&
      luhnValid(digits)
    ) {
      return true
    }
  }

  return false
}

export const toHex = (buffer: Buffer): string => {
  return [...buffer]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join(' ')
    .toUpperCase()
}

export const toAscii = (buffer: Buffer): string => {
  const visible = buffer.subarray(0, MAX_DISPLAY_BYTES)
  let out = ''

  for (const byte of visible) {
    if (byte === 0x5c) out += '\\\\'
    else if (byte === 0x0a) out += '\\n'
    else if (byte === 0x0d) out += '\\r'
    else if (byte === 0x09) out += '\\t'
    else if (printable(byte)) out += String.fromCharCode(byte)
    else out += '\\x' + byte.toString(16).padStart(2, '0').toUpperCase()
  }

  if (buffer.length > MAX_DISPLAY_BYTES) {
    out += ` ... (${buffer.length - MAX_DISPLAY_BYTES} bytes truncated)`
  }

  return out
}

export const toSafeFramePayload = (buffer: Buffer): SafeFramePayload => {
  if (containsSensitiveCardData(buffer)) {
    return {
      hex: '[REDACTED]',
      ascii: '[REDACTED - SENSITIVE CARD DATA]',
      sensitive: true
    }
  }

  return {
    hex: toHex(buffer),
    ascii: toAscii(buffer),
    sensitive: false
  }
}

export const parseHexInput = (input: string): Buffer => {
  if (typeof input !== 'string') {
    throw new Error('Hex payload is required')
  }

  const cleaned = input
    .replace(/0x/gi, '')
    .replace(/[\s,;:_-]/g, '')

  if (!cleaned) {
    throw new Error('Hex payload is empty')
  }

  if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
    throw new Error('Hex payload contains invalid characters')
  }

  if (cleaned.length % 2 !== 0) {
    throw new Error('Hex payload must contain an even number of digits')
  }

  const buffer = Buffer.from(cleaned, 'hex')

  if (buffer.length > MAX_HEX_PAYLOAD_BYTES) {
    throw new Error(`Hex payload is larger than ${MAX_HEX_PAYLOAD_BYTES} bytes`)
  }

  return buffer
}

export const validatePosConfig = (config: PosConfig): void => {
  if (!config || typeof config !== 'object') {
    throw new Error('Invalid POS configuration')
  }

  if (!config.useSimulator) {
    if (!config.port || !config.port.trim()) {
      throw new Error('POS port is not configured')
    }

    if (!Number.isInteger(config.baudRate) || config.baudRate <= 0) {
      throw new Error('Invalid POS baud rate')
    }

    if (![5, 6, 7, 8].includes(config.dataBits)) {
      throw new Error('Invalid POS data bits')
    }

    if (![1, 1.5, 2].includes(config.stopBits)) {
      throw new Error('Invalid POS stop bits')
    }

    if (!['none', 'even', 'odd', 'mark', 'space'].includes(config.parity)) {
      throw new Error('Invalid POS parity')
    }

    if (!['none', 'rtscts', 'xonxoff'].includes(config.flowControl)) {
      throw new Error('Invalid POS flow control')
    }
  }

  if (
    !Number.isFinite(config.paymentTimeoutMs) ||
    config.paymentTimeoutMs < 5000 ||
    config.paymentTimeoutMs > 300000
  ) {
    throw new Error('POS payment timeout must be between 5000 and 300000 ms')
  }
}

export const validatePaymentRequest = (request: PosPaymentRequest): void => {
  if (!request || typeof request !== 'object') {
    throw new Error('Invalid payment request')
  }

  if (
    typeof request.requestId !== 'string' ||
    !request.requestId.trim()
  ) {
    throw new Error('Payment requestId is required')
  }

  if (!Number.isFinite(request.amount) || request.amount <= 0) {
    throw new Error('Payment amount must be greater than zero')
  }

  if (request.amount > Number.MAX_SAFE_INTEGER) {
    throw new Error('Payment amount is too large')
  }

  if (
    request.timeoutMs !== undefined &&
    (!Number.isFinite(request.timeoutMs) ||
      request.timeoutMs < 1000 ||
      request.timeoutMs > 300000)
  ) {
    throw new Error('Invalid payment timeout')
  }
}

export const serialOptionsFromConfig = (
  config: PosConfig
): {
  path: string
  baudRate: number
  dataBits: PosDataBits
  stopBits: PosStopBits
  parity: PosParity
  rtscts: boolean
  xon: boolean
  xoff: boolean
  autoOpen: boolean
} => {
  const flowControl: PosFlowControl = config.flowControl

  return {
    path: config.port,
    baudRate: config.baudRate,
    dataBits: config.dataBits,
    stopBits: config.stopBits,
    parity: config.parity,
    rtscts: flowControl === 'rtscts',
    xon: flowControl === 'xonxoff',
    xoff: flowControl === 'xonxoff',
    autoOpen: false
  }
}
