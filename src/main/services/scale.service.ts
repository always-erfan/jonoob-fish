
import {
  IScaleService,
  SimulatorScaleService,
  createScaleService
} from './scale'

import { SerialPort } from 'serialport'

import type {
  ScaleStatus,
  ScaleConfig,
  ScalePortInfo,
  ScaleWeightData
} from '../../shared/types'

type SerialPortInfo = Awaited<ReturnType<typeof SerialPort.list>>[number]

export class ScaleService {
  private scale: IScaleService | null = null
  private config: ScaleConfig

  private weightListeners: Array<(data: ScaleWeightData) => void> = []
  private statusListeners: Array<(status: ScaleStatus) => void> = []

  private connecting = false

  constructor() {
    this.config = {
      useSimulator: false,
      port: 'AUTO',
      baudRate: 9600
    }
  }

  setConfig(config: ScaleConfig): void {
    this.config = config
  }

  getConfig(): ScaleConfig {
    return { ...this.config }
  }

  async listPorts(): Promise<ScalePortInfo[]> {
    const ports = await SerialPort.list()

    return ports.map((port) => ({
      path: port.path,
      manufacturer: port.manufacturer,
      vendorId: port.vendorId,
      productId: port.productId
    }))
  }

  /**
   * Detect connected USB serial devices.
   */
  private async detectScalePort(): Promise<string> {
    const ports = await SerialPort.list()

    if (ports.length === 0) {
      throw new Error('No serial ports found on this system.')
    }

    // Prefer ports with USB device information.
    const identifiedPorts = ports.filter((port) => {
      return Boolean(
        port.vendorId ||
        port.productId ||
        port.pnpId ||
        port.manufacturer
      )
    })

    // If USB metadata identifies exactly one device, use it.
    if (identifiedPorts.length === 1) {
      return identifiedPorts[0].path
    }

    if (identifiedPorts.length > 1) {
      throw new Error(
        `Multiple USB serial devices found: ${identifiedPorts
          .map((port) => port.path)
          .join(', ')}. Please select the scale port manually.`
      )
    }

    // Fallback based on operating system.
    let candidates: SerialPortInfo[] = []

    switch (process.platform) {
      case 'win32':
        candidates = ports.filter((port) =>
          /^COM\d+$/i.test(port.path)
        )
        break

      case 'linux':
        candidates = ports.filter((port) =>
          /^\/dev\/tty(USB|ACM)\d+$/i.test(port.path) ||
          /^\/dev\/serial\/by-id\//i.test(port.path)
        )
        break

      case 'darwin':
        candidates = ports.filter((port) =>
          /^\/dev\/cu\.(usbserial|usbmodem)/i.test(port.path)
        )
        break

      default:
        throw new Error(
          `Automatic serial port detection is not supported on ${process.platform}.`
        )
    }

    if (candidates.length === 0) {
      throw new Error(
        `No USB serial device detected. Available ports: ${ports.map((port) => port.path).join(', ') || 'None'
        }`
      )
    }

    if (candidates.length > 1) {
      throw new Error(
        `Multiple serial ports detected: ${candidates
          .map((port) => port.path)
          .join(', ')}. Please select the scale port manually.`
      )
    }

    return candidates[0].path
  }

  async connect(): Promise<{ success: boolean; error?: string }> {
    if (this.connecting) {
      return {
        success: false,
        error: 'Scale connection is already in progress.'
      }
    }

    this.connecting = true

    try {
      // Disconnect previous instance.
      if (this.scale) {
        await this.scale.disconnect()
        this.scale = null
      }

      // Automatically detect the serial port.
      if (
        !this.config.useSimulator &&
        this.config.port.trim().toUpperCase() === 'AUTO'
      ) {
        const detectedPort = await this.detectScalePort()

        this.config = {
          ...this.config,
          port: detectedPort
        }

        console.log(`🔍 Scale port detected: ${detectedPort}`)
      }

      // Create scale service.
      this.scale = createScaleService(this.config)

      // Register weight listener.
      this.scale.onWeightChange((weight, stable) => {
        const data: ScaleWeightData = {
          weight,
          stable,
          timestamp: Date.now()
        }

        this.weightListeners.forEach((callback) => callback(data))
      })

      // Register status listener.
      this.scale.onStatusChange(() => {
        const status = this.getStatus()

        this.statusListeners.forEach((callback) => callback(status))
      })

      // Connect to scale.
      await this.scale.connect()

      console.log(`🔌 Scale connected on ${this.config.port}`)

      return { success: true }
    } catch (err) {
      const error =
        err instanceof Error ? err.message : 'Connection failed'

      console.error('Failed to connect to scale:', error)

      return {
        success: false,
        error
      }
    } finally {
      this.connecting = false
    }
  }

  async disconnect(): Promise<{ success: boolean }> {
    if (this.scale) {
      await this.scale.disconnect()
      this.scale = null
    }

    this.statusListeners.forEach((callback) =>
      callback(this.getStatus())
    )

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
      port: this.config.useSimulator
        ? 'SIMULATOR'
        : this.config.port,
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

  // Simulator methods.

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
