import type { PosFrameParser, PosProtocol } from './pos-protocol.interface'

const ENQ = 0x05
const ACK = 0x06
const NAK = 0x15
const CONTROL_BYTES = new Set([ENQ, ACK, NAK])

/**
 * Separates ACK/NAK/ENQ control bytes from payload data so the serial monitor
 * can display flow-control traffic. It does not assign payment meaning to
 * those control characters.
 */
export class AckNakParser implements PosFrameParser {
  private pending: number[] = []

  feed(chunk: Buffer): Buffer[] {
    const frames: Buffer[] = []

    for (const byte of chunk) {
      if (CONTROL_BYTES.has(byte)) {
        this.flush(frames)
        frames.push(Buffer.from([byte]))
      } else {
        this.pending.push(byte)
      }
    }

    this.flush(frames)

    return frames
  }

  reset(): void {
    this.pending = []
  }

  private flush(frames: Buffer[]): void {
    if (!this.pending.length) return
    frames.push(Buffer.from(this.pending))
    this.pending = []
  }
}

export const ackNakProtocol: PosProtocol = {
  info: {
    id: 'ack-nak',
    label: 'ACK / NAK',
    support: 'reference-only',
    paymentSupported: false,
    description:
      'Control-character separation for ACK/NAK/ENQ diagnostics. Payment sequencing is not assumed.'
  },
  createParser: () => new AckNakParser()
}
