import { RawSerialParser } from './raw-serial.protocol'
import type { PosProtocol } from './pos-protocol.interface'

/**
 * Reference entries only. These protocols are registered so the architecture
 * can grow without touching the POS service, but no payment frame is encoded
 * or decoded until a compatible terminal/PSP document is verified.
 */
const referenceParser = (): RawSerialParser => new RawSerialParser()

export const zvtProtocol: PosProtocol = {
  info: {
    id: 'zvt',
    label: 'ZVT',
    support: 'unavailable',
    paymentSupported: false,
    description:
      'Reference entry only. ZVT payment messages are not implemented or verified for any terminal in this project.'
  },
  createParser: referenceParser
}

export const nexoOpiProtocol: PosProtocol = {
  info: {
    id: 'nexo-opi',
    label: 'Nexo / OPI',
    support: 'unavailable',
    paymentSupported: false,
    description:
      'Reference entry only. Nexo/OPI message schemas and terminal compatibility must be verified before enabling payment.'
  },
  createParser: referenceParser
}

export const iso8583Protocol: PosProtocol = {
  info: {
    id: 'iso8583',
    label: 'ISO 8583',
    support: 'unavailable',
    paymentSupported: false,
    description:
      'Reference entry only. ISO 8583 requires a defined host/PSP dialect; no generic payment message is generated.'
  },
  createParser: referenceParser
}
