import type { PosFrameParser, PosProtocol } from './pos-protocol.interface'

const STX = 0x02
const ETX = 0x03
const MAX_BUFFER_BYTES = 64 * 1024

/**
 * Generic STX/ETX framing helper.
 * This is intentionally framing-only: the meaning of the bytes between STX
 * and ETX is device-specific and must be verified before enabling payment.
 */
export class StxEtxParser implements PosFrameParser {
  private buffer = Buffer.alloc(0)

  feed(chunk: Buffer): Buffer[] {
    if (!chunk.length) return []

    this.buffer = Buffer.concat([this.buffer, chunk])

    if (this.buffer.length > MAX_BUFFER_BYTES) {
      this.buffer = this.buffer.subarray(this.buffer.length - MAX_BUFFER_BYTES)
    }

    const frames: Buffer[] = []

    while (this.buffer.length > 0) {
      const start = this.buffer.indexOf(STX)

      if (start === -1) {
        this.buffer = Buffer.alloc(0)
        break
      }

      if (start > 0) {
        this.buffer = this.buffer.subarray(start)
      }

      const end = this.buffer.indexOf(ETX, 1)

      if (end === -1) break

      frames.push(Buffer.from(this.buffer.subarray(0, end + 1)))
      this.buffer = this.buffer.subarray(end + 1)
    }

    return frames
  }

  reset(): void {
    this.buffer = Buffer.alloc(0)
  }
}

export const stxEtxProtocol: PosProtocol = {
  info: {
    id: 'stx-etx',
    label: 'STX / ETX',
    support: 'reference-only',
    paymentSupported: false,
    description:
      'Generic STX/ETX frame extraction for diagnostics. Payment fields and status codes are not defined without the terminal manual.'
  },
  createParser: () => new StxEtxParser()
}
