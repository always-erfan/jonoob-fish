
import { SerialPort } from 'serialport'
import { IScaleService } from './scale.interface'

export class RealScaleService implements IScaleService {
  private connected = false
  private currentWeight = 0
  private stable = false
  private error: string | null = null

  private readonly port: string
  private readonly baudRate: number

  private serialPort: SerialPort | null = null
  private receiveBuffer = Buffer.alloc(0)
  private intentionalDisconnect = false

  private readonly FRAME_SIZE = 4
  private readonly STABILITY_TOLERANCE = 0
  private readonly STABILITY_SAMPLES = 5

  private recentWeights: number[] = []

  private weightListeners: Array<
    (weight: number, stable: boolean) => void
  > = []

  private statusListeners: Array<
    (connected: boolean, error: string | null) => void
  > = []

  constructor(port: string, baudRate: number) {
    this.port = port
    this.baudRate = baudRate
  }

  async connect(): Promise<void> {
    if (this.serialPort?.isOpen && this.connected) {
      return
    }

    if (!this.port.trim()) {
      throw new Error('Scale port is not configured')
    }

    if (!Number.isInteger(this.baudRate) || this.baudRate <= 0) {
      throw new Error('Invalid scale baud rate')
    }

    if (this.serialPort) {
      await this.disconnect()
    }

    let serialPort: SerialPort

    try {
      serialPort = new SerialPort({
        path: this.port,
        baudRate: this.baudRate,
        autoOpen: false
      })
    } catch (err) {
      this.error =
        err instanceof Error
          ? err.message
          : 'Failed to initialize serial port'

      this.connected = false
      this.notifyStatusChange()
      throw err
    }

    this.serialPort = serialPort
    this.receiveBuffer = Buffer.alloc(0)
    this.recentWeights = []
    this.stable = false
    this.intentionalDisconnect = false

    try {
      await new Promise<void>((resolve, reject) => {
        let settled = false

        serialPort.once('open', () => {
          if (this.serialPort !== serialPort) {
            if (serialPort.isOpen) {
              serialPort.close()
            }
            return
          }

          if (settled) return

          settled = true
          this.connected = true
          this.error = null

          this.notifyStatusChange()

          console.log(
            `Scale connected: ${this.port} (${this.baudRate})`
          )

          resolve()
        })

        serialPort.on('error', (err) => {
          if (this.serialPort !== serialPort) return

          console.error('Scale serial port error:', err)

          this.error = err.message

          if (!settled) {
            settled = true
            this.connected = false
            this.notifyStatusChange()
            reject(err)
            return
          }

          this.notifyStatusChange()
        })

        serialPort.on('close', () => {
          if (this.serialPort !== serialPort) return

          console.log('Scale serial port closed')

          this.connected = false
          this.serialPort = null

          if (!this.intentionalDisconnect) {
            this.error = 'Scale connection was closed unexpectedly'
          }

          this.notifyStatusChange()
        })

        serialPort.on('data', (data: Buffer) => {
          if (this.serialPort !== serialPort) return

          this.handleIncomingData(data)
        })

        serialPort.open((err) => {
          if (err && !settled) {
            settled = true
            reject(err)
          }
        })
      })
    } catch (err) {
      if (this.serialPort === serialPort) {
        this.serialPort = null
      }

      this.connected = false
      this.error =
        err instanceof Error
          ? err.message
          : 'Scale connection failed'

      this.notifyStatusChange()

      console.error('Failed to connect to scale:', err)
      throw err
    }
  }

  async disconnect(): Promise<void> {
    const serialPort = this.serialPort

    this.intentionalDisconnect = true

    try {
      if (serialPort?.isOpen) {
        await new Promise<void>((resolve, reject) => {
          serialPort.close((err) => {
            if (err) {
              reject(err)
              return
            }

            resolve()
          })
        })
      }
    } finally {
      if (this.serialPort === serialPort) {
        this.serialPort = null
      }

      this.connected = false
      this.currentWeight = 0
      this.stable = false
      this.error = null

      this.receiveBuffer = Buffer.alloc(0)
      this.recentWeights = []

      this.notifyStatusChange()
      this.notifyWeightChange()

      this.intentionalDisconnect = false

      console.log('Scale disconnected')
    }
  }

  private handleIncomingData(data: Buffer): void {
    if (!data.length) return

    this.receiveBuffer = Buffer.concat([
      this.receiveBuffer,
      data
    ])

    while (this.receiveBuffer.length >= this.FRAME_SIZE) {
      const frame = this.receiveBuffer.subarray(0, this.FRAME_SIZE)

      this.receiveBuffer = this.receiveBuffer.subarray(
        this.FRAME_SIZE
      )

      this.processFrame(frame)
    }
  }

  private processFrame(frame: Buffer): void {
    const hex = [...frame]
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join(' ')

    // Scale protocol: 32-bit little-endian integer
    const weight32 = frame.readInt32LE(0)

    // Also inspect the 16-bit interpretation
    const weight16 = frame.readInt16LE(0)

    console.log('\n========== SCALE DATA ==========')
    console.log('[HEX]', hex)
    console.log('[INT32 LE]', weight32)
    console.log('[INT16 LE]', weight16)
    console.log('================================')

    this.updateWeight(weight32)
  }

  private updateWeight(weight: number): void {
    if (!Number.isFinite(weight)) {
      return
    }

    const previousWeight = this.currentWeight

    this.currentWeight = weight

    this.recentWeights.push(weight)

    if (this.recentWeights.length > this.STABILITY_SAMPLES) {
      this.recentWeights.shift()
    }

    this.updateStability()

    if (
      previousWeight !== this.currentWeight ||
      this.recentWeights.length === this.STABILITY_SAMPLES
    ) {
      this.notifyWeightChange()
    }
  }

  private updateStability(): void {
    if (this.recentWeights.length < this.STABILITY_SAMPLES) {
      this.stable = false
      return
    }

    const min = Math.min(...this.recentWeights)
    const max = Math.max(...this.recentWeights)

    this.stable =
      max - min <= this.STABILITY_TOLERANCE
  }

  isConnected(): boolean {
    return this.connected
  }

  getWeight(): number {
    return this.currentWeight
  }

  isStable(): boolean {
    return this.stable
  }

  getError(): string | null {
    return this.error
  }

  onWeightChange(
    callback: (weight: number, stable: boolean) => void
  ): void {
    this.weightListeners.push(callback)
  }

  onStatusChange(
    callback: (connected: boolean, error: string | null) => void
  ): void {
    this.statusListeners.push(callback)
  }

  private notifyWeightChange(): void {
    this.weightListeners.forEach(callback => {
      try {
        callback(this.currentWeight, this.stable)
      } catch (err) {
        console.error('Scale weight listener error:', err)
      }
    })
  }

  private notifyStatusChange(): void {
    this.statusListeners.forEach(callback => {
      try {
        callback(this.connected, this.error)
      } catch (err) {
        console.error('Scale status listener error:', err)
      }
    })
  }
}
