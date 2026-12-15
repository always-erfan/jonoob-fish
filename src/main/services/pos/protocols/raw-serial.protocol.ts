import type { PosFrameParser, PosProtocol } from './pos-protocol.interface'

/**
 * Raw pass-through parser. Every received chunk is exposed as-is so the
 * operator can inspect HEX/ASCII data without any payment interpretation.
 */
export class RawSerialParser implements PosFrameParser {
  feed(chunk: Buffer): Buffer[] {
    if (!chunk.length) return []
    return [Buffer.from(chunk)]
  }

  reset(): void {
    // Raw parser does not buffer data.
  }
}

export const rawSerialProtocol: PosProtocol = {
  info: {
    id: 'raw',
    label: 'Raw Serial',
    support: 'reference-only',
    paymentSupported: false,
    description:
      'Raw RS232 transport only. No payment command or response layout is assumed.'
  },
  createParser: () => new RawSerialParser()
}

export const customEcrProtocol: PosProtocol = {
  info: {
    id: 'custom',
    label: 'Custom ECR',
    support: 'reference-only',
    paymentSupported: false,
    description:
      'Reserved for a vendor-specific ECR implementation. Raw serial diagnostics are available, but no payment frame is generated.'
  },
  createParser: () => new RawSerialParser()
}
