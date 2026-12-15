import type {
  PosProtocolDescriptor,
  PosProtocolId
} from '../../../../shared/types'
import { ackNakProtocol } from './ack-nak.protocol'
import type { PosProtocol } from './pos-protocol.interface'
import { customEcrProtocol, rawSerialProtocol } from './raw-serial.protocol'
import {
  iso8583Protocol,
  nexoOpiProtocol,
  zvtProtocol
} from './reference-protocols'
import { stxEtxProtocol } from './stx-etx.protocol'

const registry = new Map<PosProtocolId, PosProtocol>()

export const registerPosProtocol = (protocol: PosProtocol): void => {
  registry.set(protocol.info.id, protocol)
}

registerPosProtocol(rawSerialProtocol)
registerPosProtocol(customEcrProtocol)
registerPosProtocol(stxEtxProtocol)
registerPosProtocol(ackNakProtocol)
registerPosProtocol(zvtProtocol)
registerPosProtocol(nexoOpiProtocol)
registerPosProtocol(iso8583Protocol)

export const getPosProtocol = (id: PosProtocolId): PosProtocol => {
  return registry.get(id) ?? rawSerialProtocol
}

export const listPosProtocols = (): PosProtocolDescriptor[] => {
  return Array.from(registry.values()).map((protocol) => ({
    ...protocol.info
  }))
}
