import { IScaleService } from './scale.interface'

export class RealScaleService implements IScaleService {
  private connected = false
  private currentWeight = 0
  private stable = false
  private error: string | null = null
  private port: string
  // @ts-ignore never used value
  private baudRate: number

  private weightListeners: Array<(weight: number, stable: boolean) => void> = []
  private statusListeners: Array<(connected: boolean, error: string | null) => void> = []

  constructor(port: string, baudRate: number) {
    this.port = port
    this.baudRate = baudRate
  }

  async connect(): Promise<void> {
    try {
      // TODO: Implement real scale connection using serialport
      // const { SerialPort } = require('serialport')
      // const { ReadlineParser } = require('@serialport/parser-readline')
      //
      // this.serialPort = new SerialPort({
      //   path: this.port,
      //   baudRate: this.baudRate
      // })
      //
      // this.parser = this.serialPort.pipe(new ReadlineParser({ delimiter: '\r\n' }))
      // this.parser.on('data', (data: string) => {
      //   const weight = this.parseWeight(data)
      //   if (weight !== null) {
      //     this.currentWeight = weight
      //     this.notifyWeightChange()
      //   }
      // })

      this.connected = true
      this.error = null
      this.notifyStatusChange()
      console.log(`🔌 Real scale connected to ${this.port}`)
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Connection failed'
      this.connected = false
      this.notifyStatusChange()
      throw err
    }
  }

  async disconnect(): Promise<void> {
    this.connected = false
    this.currentWeight = 0
    this.stable = false
    this.error = null
    this.notifyStatusChange()
    this.notifyWeightChange()
    console.log('🔌 Real scale disconnected')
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

  onWeightChange(callback: (weight: number, stable: boolean) => void): void {
    this.weightListeners.push(callback)
  }

  onStatusChange(callback: (connected: boolean, error: string | null) => void): void {
    this.statusListeners.push(callback)
  }
  // @ts-ignore never used value
  private parseWeight(data: string): number | null {
    // TODO: Implement based on Mahak 16000A protocol
    // Common formats:
    // "ST,GS,+  1.250 kg"
    // "NW,+  1.250 kg"
    const match = data.match(/([+-]?\s*\d+\.?\d*)\s*kg/)
    if (match) {
      const weightStr = match[1].replace(/\s/g, '')
      return parseFloat(weightStr)
    }
    return null
  }

  private notifyWeightChange(): void {
    this.weightListeners.forEach((cb) => cb(this.currentWeight, this.stable))
  }

  private notifyStatusChange(): void {
    this.statusListeners.forEach((cb) => cb(this.connected, this.error))
  }
}
