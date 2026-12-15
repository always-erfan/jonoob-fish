import { describe, expect, it } from 'vitest'
import type { PosConfig, PosPaymentRequest } from '../../../shared/types'
import {
  containsSensitiveCardData,
  parseHexInput,
  toAscii,
  toHex,
  toSafeFramePayload,
  validatePaymentRequest,
  validatePosConfig
} from '../pos/pos-serial-utils'

const baseConfig: PosConfig = {
  useSimulator: false,
  deviceModelId: 'toshan-q80',
  protocolId: 'raw',
  port: '/dev/ttyUSB0',
  baudRate: 9600,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
  flowControl: 'none',
  paymentTimeoutMs: 60000
}

describe('POS hex helpers', () => {
  it('parses spaced, prefixed and comma-separated hex input', () => {
    expect(parseHexInput('02 0x30,03')).toEqual(
      Buffer.from([0x02, 0x30, 0x03])
    )
  })

  it('rejects empty, odd-length and invalid hex input', () => {
    expect(() => parseHexInput('')).toThrow()
    expect(() => parseHexInput('0')).toThrow()
    expect(() => parseHexInput('zz')).toThrow()
  })

  it('formats buffers as uppercase hex and escaped ASCII', () => {
    expect(toHex(Buffer.from([0x02, 0xab]))).toBe('02 AB')
    expect(toAscii(Buffer.from([0x41, 0x0d, 0x0a, 0x00]))).toBe(
      'A\\r\\n\\x00'
    )
  })
})

describe('POS sensitive data protection', () => {
  it('detects a valid PAN and redacts the frame payload', () => {
    const frame = Buffer.from('CARD 4111111111111111 END', 'ascii')

    expect(containsSensitiveCardData(frame)).toBe(true)

    const safe = toSafeFramePayload(frame)

    expect(safe.sensitive).toBe(true)
    expect(safe.hex).toBe('[REDACTED]')
    expect(safe.ascii).toContain('REDACTED')
    expect(safe.ascii).not.toContain('4111111111111111')
  })

  it('detects track-2 style data and leaves ordinary frames readable', () => {
    expect(
      containsSensitiveCardData(
        Buffer.from('%B4111111111111111^DOE/JOHN^', 'ascii')
      )
    ).toBe(true)

    const safe = toSafeFramePayload(Buffer.from('APPROVED', 'ascii'))

    expect(safe.sensitive).toBe(false)
    expect(safe.ascii).toBe('APPROVED')
  })
})

describe('POS configuration validation', () => {
  it('accepts a valid serial configuration', () => {
    expect(() => validatePosConfig(baseConfig)).not.toThrow()
  })

  it('rejects invalid serial settings', () => {
    expect(() =>
      validatePosConfig({ ...baseConfig, port: '' })
    ).toThrow()

    expect(() =>
      validatePosConfig({ ...baseConfig, baudRate: 0 })
    ).toThrow()

    expect(() =>
      validatePosConfig({ ...baseConfig, dataBits: 9 as PosConfig['dataBits'] })
    ).toThrow()

    expect(() =>
      validatePosConfig({ ...baseConfig, parity: 'invalid' as PosConfig['parity'] })
    ).toThrow()
  })

  it('rejects an invalid payment timeout', () => {
    expect(() =>
      validatePosConfig({ ...baseConfig, paymentTimeoutMs: 1000 })
    ).toThrow()
  })
})

describe('POS payment request validation', () => {
  const request: PosPaymentRequest = {
    requestId: 'invoice-1',
    amount: 125000
  }

  it('accepts a valid request', () => {
    expect(() => validatePaymentRequest(request)).not.toThrow()
  })

  it('rejects missing ids, non-positive amounts and bad timeouts', () => {
    expect(() =>
      validatePaymentRequest({ ...request, requestId: '' })
    ).toThrow()

    expect(() =>
      validatePaymentRequest({ ...request, amount: 0 })
    ).toThrow()

    expect(() =>
      validatePaymentRequest({ ...request, timeoutMs: 500 })
    ).toThrow()
  })
})
