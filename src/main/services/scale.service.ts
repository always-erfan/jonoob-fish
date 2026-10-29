import { IScaleService, SimulatorScaleService, createScaleService } from './scale'
import type { ScaleStatus, ScaleConfig, ScaleWeightData } from '../../shared/types'

export class ScaleService {
  private scale: IScaleService | null = null
  private config: ScaleConfig

  private weightListeners: Array<(data: ScaleWeightData) => void> = []
  private statusListeners: Array<(status: ScaleStatus) => void> = []

  constructor() {
    // Default config - can be changed later
    this.config = {
      useSimulator: true,
      port: 'COM3',
      baudRate: 9600
    }
  }

  setConfig(config: ScaleConfig): void {
    this.config = config
  }

  getConfig(): ScaleConfig {
    return { ...this.config }
  }

  async connect(): Promise<{ success: boolean; error?: string }> {
    try {
      // Disconnect existing if any
      if (this.scale && this.scale.isConnected()) {
        await this.scale.disconnect()
      }

      // Create new scale service
      this.scale = createScaleService(this.config)

      // Register internal listeners
      this.scale.onWeightChange((weight, stable) => {
        const data: ScaleWeightData = {
          weight,
          stable,
          timestamp: Date.now()
        }
        this.weightListeners.forEach((cb) => cb(data))
      })
      // @ts-ignore never used value
      this.scale.onStatusChange((connected, error) => {
        const status = this.getStatus()
        this.statusListeners.forEach((cb) => cb(status))
      })

      // Connect
      await this.scale.connect()

      return { success: true }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Connection failed'
      }
    }
  }

  async disconnect(): Promise<{ success: boolean }> {
    if (this.scale) {
      await this.scale.disconnect()
      this.scale = null
    }
    return { success: true }
  }

  getStatus(): ScaleStatus {
    if (!this.scale) {
      return {
        connected: false,
        port: null,
        weight: 0,
        stable: false,
        error: null
      }
    }

    return {
      connected: this.scale.isConnected(),
      port: this.config.useSimulator ? 'SIMULATOR' : this.config.port,
      weight: this.scale.getWeight(),
      stable: this.scale.isStable(),
      error: this.scale.getError()
    }
  }

  getWeight(): number {
    return this.scale?.getWeight() ?? 0
  }

  isStable(): boolean {
    return this.scale?.isStable() ?? false
  }

  onWeightChange(callback: (data: ScaleWeightData) => void): void {
    this.weightListeners.push(callback)
  }

  onStatusChange(callback: (status: ScaleStatus) => void): void {
    this.statusListeners.push(callback)
  }

  // Simulator-specific methods (only work in simulator mode)
  simulatorSetWeight(weight: number): void {
    if (this.scale instanceof SimulatorScaleService) {
      this.scale.setTargetWeight(weight)
    }
  }

  simulatorSetInstantWeight(weight: number): void {
    if (this.scale instanceof SimulatorScaleService) {
      this.scale.setInstantWeight(weight)
    }
  }

  simulatorUnstable(): void {
    if (this.scale instanceof SimulatorScaleService) {
      this.scale.simulateUnstable()
    }
  }

  simulatorError(message: string): void {
    if (this.scale instanceof SimulatorScaleService) {
      this.scale.simulateError(message)
    }
  }

  simulatorClearError(): void {
    if (this.scale instanceof SimulatorScaleService) {
      this.scale.clearError()
    }
  }

  isSimulatorMode(): boolean {
    return this.config.useSimulator
  }
}

export const scaleService = new ScaleService()
