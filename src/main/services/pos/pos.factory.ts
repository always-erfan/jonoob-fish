import type { PosConfig } from '../../../shared/types'
import { getPosDevice } from './device-profiles'
import { IPosService } from './pos.interface'
import { getPosProtocol } from './protocols/protocol.registry'
import { RealPosService } from './real-pos.service'
import { SimulatorPosService } from './simulator-pos.service'

export const createPosService = (config: PosConfig): IPosService => {
  const device = getPosDevice(config.deviceModelId)
  const protocol = getPosProtocol(config.protocolId)

  if (config.useSimulator) {
    console.log(
      `Simulator POS terminal selected (${device.label}, ${protocol.info.label})`
    )

    return new SimulatorPosService(config, protocol)
  }

  console.log(
    `Using real POS terminal on ${config.port} (${device.label}, ${protocol.info.label})`
  )

  return new RealPosService(config, protocol)
}
