import { SerialPort } from 'serialport'
import type {
  PosConfig,
  PosDeviceDescriptor,
  PosPaymentRequest,
  PosPaymentResult,
  PosProtocolDescriptor,
  PosSerialFrame,
  PosStatus
} from '../../shared/types'
import {
  createPosService,
  getPosDevice,
  getPosProtocol,
  IPosService,
  listPosDevices,
  listPosProtocols,
  SimulatorPosService
} from './pos'
import { parseHexInput, validatePosConfig } from './pos/pos-serial-utils'
import type { ServiceResult } from './service-result'

type SerialPortInfo = Awaited<ReturnType<typeof SerialPort.list>>[number]

const DEFAULT_POS_CONFIG: PosConfig = {
  useSimulator: true,
  deviceModelId: 'toshan-q80',
  protocolId: 'raw',
  port: 'AUTO',
  baudRate: 9600,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
  flowControl: 'none',
  paymentTimeoutMs: 60000
}

const FRAME_HISTORY_LIMIT = 500

export class PosService {
  private device: IPosService | null = null

  private config: PosConfig = { ...DEFAULT_POS_CONFIG }

  private frameListeners: Array<(frame: PosSerialFrame) => void> = []
  private statusListeners: Array<(status: PosStatus) => void> = []
  private paymentListeners: Array<(payment: PosPaymentResult) => void> = []

  private connecting = false
  private lastError: string | null = null
  private connectedAt: number | null = null

  private lastRxAt: number | null = null
  private lastTxAt: number | null = null
  private rxBytes = 0
  private txBytes = 0

  private frames: PosSerialFrame[] = []
  private lastPayment: PosPaymentResult | null = null

  setConfig(config: PosConfig): ServiceResult {
    try {
      validatePosConfig(config)
      this.config = { ...config }
      return { success: true }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Invalid POS configuration'
      }
    }
  }

  getConfig(): PosConfig {
    return { ...this.config }
  }

  getDevices(): PosDeviceDescriptor[] {
    return listPosDevices()
  }

  getProtocols(): PosProtocolDescriptor[] {
    return listPosProtocols()
  }

  /**
   * Detect connected USB serial devices. The same conventions as the scale
   * service are used so both subsystems behave consistently.
   */
  private async detectPosPort(): Promise<string> {
    const ports = await SerialPort.list()

    if (ports.length === 0) {
      throw new Error('No serial ports found on this system.')
    }

    const identifiedPorts = ports.filter((port) => {
      return Boolean(
        port.vendorId ||
        port.productId ||
        port.pnpId ||
        port.manufacturer
      )
    })

    if (identifiedPorts.length === 1) {
      return identifiedPorts[0].path
    }

    if (identifiedPorts.length > 1) {
      throw new Error(
        `Multiple USB serial devices found: ${identifiedPorts
          .map((port) => port.path)
          .join(', ')}. Please select the POS port manually.`
      )
    }

    let candidates: SerialPortInfo[] = []

    switch (process.platform) {
      case 'win32':
        candidates = ports.filter((port) => /^COM\d+$/i.test(port.path))
        break

      case 'linux':
        candidates = ports.filter(
          (port) =>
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
        `No USB serial device detected. Available ports: ${
          ports.map((port) => port.path).join(', ') || 'None'
        }`
      )
    }

    if (candidates.length > 1) {
      throw new Error(
        `Multiple serial ports detected: ${candidates
          .map((port) => port.path)
          .join(', ')}. Please select the POS port manually.`
      )
    }

    return candidates[0].path
  }

  async connect(): Promise<{ success: boolean; error?: string }> {
    if (this.connecting) {
      return {
        success: false,
        error: 'POS connection is already in progress.'
      }
    }

    this.connecting = true
    this.lastError = null
    this.notifyStatusChange()

    try {
      if (this.device) {
        await this.device.disconnect()
        this.device = null
      }

      validatePosConfig(this.config)

      if (
        !this.config.useSimulator &&
        this.config.port.trim().toUpperCase() === 'AUTO'
      ) {
        const detectedPort = await this.detectPosPort()

        this.config = {
          ...this.config,
          port: detectedPort
        }

        console.log(`POS terminal port detected: ${detectedPort}`)
      }

      const device = createPosService(this.config)
      this.device = device

      device.onData((frame) => {
        if (this.device !== device) return
        this.handleFrame(frame)
      })

      device.onStatusChange((connected, error) => {
        if (this.device !== device) return

        if (connected) {
          this.lastError = error
        } else {
          this.connectedAt = null
          this.lastError = error
        }

        this.notifyStatusChange()
      })

      device.onPaymentChange((payment) => {
        if (this.device !== device) return

        if (payment.completedAt !== null) {
          this.lastPayment = payment
        }

        this.paymentListeners.forEach((callback) => {
          try {
            callback(payment)
          } catch (err) {
            console.error('POS payment listener error:', err)
          }
        })
      })

      await device.connect()

      this.connectedAt = Date.now()
      this.lastError = null
      this.notifyStatusChange()

      const deviceProfile = getPosDevice(this.config.deviceModelId)
      const protocol = getPosProtocol(this.config.protocolId)

      console.log(
        `POS terminal connected: ${deviceProfile.label} via ${protocol.info.label}`
      )

      return { success: true }
    } catch (err) {
      const error =
        err instanceof Error ? err.message : 'POS connection failed'

      console.error('Failed to connect to POS terminal:', error)

      if (this.device) {
        try {
          await this.device.disconnect()
        } catch (disconnectError) {
          console.error('Failed to clean up POS device:', disconnectError)
        }

        this.device = null
      }

      this.connectedAt = null
      this.lastError = error
      this.notifyStatusChange()

      return {
        success: false,
        error
      }
    } finally {
      this.connecting = false
      this.notifyStatusChange()
    }
  }

  async disconnect(): Promise<{ success: boolean }> {
    const device = this.device

    this.device = null

    try {
      if (device) {
        await device.disconnect()
      }
    } catch (err) {
      console.error('Failed to disconnect POS terminal:', err)
    }

    this.connectedAt = null
    this.lastError = null
    this.notifyStatusChange()

    return { success: true }
  }

  getStatus(): PosStatus {
    const deviceProfile = getPosDevice(this.config.deviceModelId)
    const protocol = getPosProtocol(this.config.protocolId)
    const deviceError = this.device?.getError() ?? null
    const error = deviceError ?? this.lastError
    const connected = this.device?.isConnected() ?? false

    return {
      connected,
      state: connected
        ? 'connected'
        : this.connecting
          ? 'connecting'
          : error
            ? 'error'
            : 'disconnected',
      port: this.device
        ? this.config.useSimulator
          ? 'SIMULATOR'
          : this.config.port
        : null,
      deviceModelId: deviceProfile.id,
      deviceLabel: deviceProfile.label,
      protocolId: protocol.info.id,
      protocolLabel: protocol.info.label,
      protocolSupport: protocol.info.support,
      paymentSupported: protocol.info.paymentSupported,
      error,
      connectedAt: this.connectedAt,
      lastRxAt: this.lastRxAt,
      lastTxAt: this.lastTxAt,
      rxBytes: this.rxBytes,
      txBytes: this.txBytes,
      activePayment: this.device?.getActivePayment() ?? null,
      lastPayment: this.lastPayment ?? this.device?.getLastPayment() ?? null
    }
  }

  async sendRaw(hex: string): Promise<ServiceResult> {
    try {
      if (!this.device || !this.device.isConnected()) {
        return {
          success: false,
          error: 'POS terminal is not connected'
        }
      }

      const buffer = parseHexInput(hex)

      await this.device.sendRaw(buffer, 'manual')

      return { success: true }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Failed to send POS data'
      }
    }
  }

  async startPayment(
    request: PosPaymentRequest
  ): Promise<ServiceResult<PosPaymentResult>> {
    try {
      if (!this.device) {
        return {
          success: false,
          error: 'POS terminal is not connected'
        }
      }

      const result = await this.device.startPayment(request)

      if (result.completedAt !== null) {
        this.lastPayment = result
      }

      return { success: true, data: result }
    } catch (err) {
      return {
        success: false,
        error:
          err instanceof Error ? err.message : 'Failed to start POS payment'
      }
    }
  }

  async cancelPayment(): Promise<ServiceResult> {
    try {
      if (!this.device) {
        return {
          success: false,
          error: 'POS terminal is not connected'
        }
      }

      await this.device.cancelPayment()

      return { success: true }
    } catch (err) {
      return {
        success: false,
        error:
          err instanceof Error ? err.message : 'Failed to cancel POS payment'
      }
    }
  }

  getActivePayment(): PosPaymentResult | null {
    return this.device?.getActivePayment() ?? null
  }

  getLastPayment(): PosPaymentResult | null {
    return this.lastPayment ?? this.device?.getLastPayment() ?? null
  }

  getFrames(limit: number = 200): PosSerialFrame[] {
    const safeLimit = Math.min(Math.max(Math.trunc(limit) || 200, 1), FRAME_HISTORY_LIMIT)
    return this.frames.slice(-safeLimit)
  }

  clearFrames(): void {
    this.frames = []
    this.lastRxAt = null
    this.lastTxAt = null
    this.rxBytes = 0
    this.txBytes = 0
    this.notifyStatusChange()
  }

  onFrame(callback: (frame: PosSerialFrame) => void): void {
    this.frameListeners.push(callback)
  }

  onStatusChange(callback: (status: PosStatus) => void): void {
    this.statusListeners.push(callback)
  }

  onPaymentChange(callback: (payment: PosPaymentResult) => void): void {
    this.paymentListeners.push(callback)
  }

  simulatorInjectRx(hex: string): ServiceResult {
    try {
      if (!(this.device instanceof SimulatorPosService)) {
        return {
          success: false,
          error: 'POS simulator is not active'
        }
      }

      this.device.simulateIncoming(parseHexInput(hex))

      return { success: true }
    } catch (err) {
      return {
        success: false,
        error:
          err instanceof Error ? err.message : 'Failed to inject POS data'
      }
    }
  }

  simulatorError(message: string): ServiceResult {
    if (this.device instanceof SimulatorPosService) {
      this.device.simulateError(message)
      return { success: true }
    }

    return { success: false, error: 'POS simulator is not active' }
  }

  simulatorClearError(): ServiceResult {
    if (this.device instanceof SimulatorPosService) {
      this.device.clearError()
      return { success: true }
    }

    return { success: false, error: 'POS simulator is not active' }
  }

  isSimulatorMode(): boolean {
    return this.config.useSimulator
  }

  private handleFrame(frame: PosSerialFrame): void {
    this.frames.push(frame)

    if (this.frames.length > FRAME_HISTORY_LIMIT) {
      this.frames.splice(0, this.frames.length - FRAME_HISTORY_LIMIT)
    }

    if (frame.direction === 'rx') {
      this.lastRxAt = frame.timestamp
      this.rxBytes += frame.byteLength
    } else {
      this.lastTxAt = frame.timestamp
      this.txBytes += frame.byteLength
    }

    this.frameListeners.forEach((callback) => {
      try {
        callback(frame)
      } catch (err) {
        console.error('POS frame listener error:', err)
      }
    })
  }

  private notifyStatusChange(): void {
    const status = this.getStatus()

    this.statusListeners.forEach((callback) => {
      try {
        callback(status)
      } catch (err) {
        console.error('POS status listener error:', err)
      }
    })
  }
}

export const posService = new PosService()
