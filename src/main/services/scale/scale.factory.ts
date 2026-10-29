import { IScaleService } from './scale.interface'
import { SimulatorScaleService } from './simulator-scale.service'
import { RealScaleService } from './real-scale.service'
import type { ScaleConfig } from '../../../shared/types'

export const createScaleService = (config: ScaleConfig): IScaleService => {
  if (config.useSimulator) {
    console.log('🎮 Using simulator scale')
    return new SimulatorScaleService()
  } else {
    console.log(`🔌 Using real scale on ${config.port}`)
    return new RealScaleService(config.port, config.baudRate)
  }
}
