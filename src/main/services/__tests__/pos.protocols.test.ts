import { describe, expect, it } from 'vitest'
import { getPosDevice, listPosDevices } from '../pos/device-profiles'
import { AckNakParser } from '../pos/protocols/ack-nak.protocol'
import { getPosProtocol, listPosProtocols } from '../pos/protocols/protocol.registry'
import { RawSerialParser } from '../pos/protocols/raw-serial.protocol'
import { StxEtxParser } from '../pos/protocols/stx-etx.protocol'

describe('POS protocol parsers', () => {
  it('passes raw serial chunks through unchanged', () => {
    const parser = new RawSerialParser()

    expect(parser.feed(Buffer.from([0x41, 0x42]))).toEqual([
      Buffer.from([0x41, 0x42])
    ])
  })

  it('extracts complete STX/ETX frames and keeps partial data buffered', () => {
    const parser = new StxEtxParser()

    expect(parser.feed(Buffer.from('A'))).toEqual([])

    const first = parser.feed(
      Buffer.concat([
        Buffer.from([0x02]),
        Buffer.from('ONE', 'ascii'),
        Buffer.from([0x03])
      ])
    )

    expect(first).toEqual([
      Buffer.concat([
        Buffer.from([0x02]),
        Buffer.from('ONE', 'ascii'),
        Buffer.from([0x03])
      ])
    ])

    expect(
      parser.feed(
        Buffer.concat([
          Buffer.from([0x02]),
          Buffer.from('TWO', 'ascii')
        ])
      )
    ).toEqual([])

    expect(parser.feed(Buffer.from([0x03]))).toEqual([
      Buffer.concat([
        Buffer.from([0x02]),
        Buffer.from('TWO', 'ascii'),
        Buffer.from([0x03])
      ])
    ])
  })

  it('separates ACK/NAK/ENQ control bytes from payload data', () => {
    const parser = new AckNakParser()

    const frames = parser.feed(
      Buffer.from([0x06, 0x41, 0x42, 0x15, 0x05])
    )

    expect(frames).toEqual([
      Buffer.from([0x06]),
      Buffer.from([0x41, 0x42]),
      Buffer.from([0x15]),
      Buffer.from([0x05])
    ])
  })
})

describe('POS protocol registry', () => {
  it('registers the documented protocol entry points', () => {
    const ids = listPosProtocols().map((protocol) => protocol.id)

    expect(ids).toContain('raw')
    expect(ids).toContain('custom')
    expect(ids).toContain('stx-etx')
    expect(ids).toContain('ack-nak')
    expect(ids).toContain('zvt')
    expect(ids).toContain('nexo-opi')
    expect(ids).toContain('iso8583')
  })

  it('does not claim payment support without a verified implementation', () => {
    for (const protocol of listPosProtocols()) {
      expect(protocol.paymentSupported).toBe(false)
    }

    expect(getPosProtocol('zvt').info.support).toBe('unavailable')
    expect(getPosProtocol('nexo-opi').info.support).toBe('unavailable')
    expect(getPosProtocol('iso8583').info.support).toBe('unavailable')
  })
})

describe('POS device profiles', () => {
  it('declares the Q80 as a raw-serial profile without payment support', () => {
    const q80 = getPosDevice('toshan-q80')

    expect(q80.model).toBe('Q80')
    expect(q80.protocolId).toBe('raw')
    expect(q80.protocolVerified).toBe(false)
    expect(q80.paymentSupported).toBe(false)
  })

  it('falls back to the first profile for an unknown device', () => {
    const fallback = getPosDevice('unknown-device')

    expect(fallback.id).toBe(listPosDevices()[0].id)
  })
})
