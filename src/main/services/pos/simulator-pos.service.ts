import type {
  PosConfig,
  PosFrameContext,
  PosPaymentRequest,
  PosPaymentResult,
  PosSerialFrame
} from '../../../shared/types'
import { IPosService } from './pos.interface'
import { createPaymentResult } from './pos-payment-registry'
import type { PosFrameParser, PosProtocol } from './protocols/pos-protocol.interface'
import {
  containsSensitiveCardData,
  toSafeFramePayload,
  validatePaymentRequest
} from './pos-serial-utils'

const SIMULATED_RESPONSE_DELAY_MS = 150

export class SimulatorPosService implements IPosService {
  private connected = false
  private error: string | null = null

  private readonly config: PosConfig
  private readonly protocol: PosProtocol
  private readonly parser: PosFrameParser

  private timers = new Set<ReturnType<typeof setTimeout>>()
  private frameId = 1
  private lastPayment: PosPaymentResult | null = null

  private dataListeners: Array<(frame: PosSerialFrame) => void> = []

  private statusListeners: Array<
    (connected: boolean, error: string | null) => void
  > = []

  private paymentListeners: Array<(payment: PosPaymentResult) => void> = []

  constructor(config: PosConfig, protocol: PosProtocol) {
    this.config = config
    this.protocol = protocol
    this.parser = protocol.createParser()
  }

  async connect(): Promise<void> {
    this.connected = true
    this.error = null
    this.parser.reset()
    this.notifyStatusChange()
    console.log(
      `Simulator POS terminal connected (${this.config.deviceModelId}, ${this.protocol.info.label})`
    )
  }

  async disconnect(): Promise<void> {
    this.clearTimers()
    this.connected = false
    this.error = null
    this.parser.reset()
    this.notifyStatusChange()
    console.log('Simulator POS terminal disconnected')
  }

  isConnected(): boolean {
    return this.connected
  }

  getError(): string | null {
    return this.error
  }

  async sendRaw(
    data: Buffer,
    context: PosFrameContext = 'manual'
  ): Promise<void> {
    if (!data.length) {
      throw new Error('Cannot send an empty POS payload')
    }

    if (!this.connected) {
      throw new Error('POS terminal is not connected')
    }

    this.emitFrame('tx', data, context, true)
    this.scheduleSimulatedResponse(data)
  }

  onData(callback: (frame: PosSerialFrame) => void): void {
    this.dataListeners.push(callback)
  }

  onStatusChange(
    callback: (connected: boolean, error: string | null) => void
  ): void {
    this.statusListeners.push(callback)
  }

  onPaymentChange(callback: (payment: PosPaymentResult) => void): void {
    this.paymentListeners.push(callback)
  }

  async startPayment(request: PosPaymentRequest): Promise<PosPaymentResult> {
    validatePaymentRequest(request)

    const currency = request.currency?.trim() || 'IRT'

    if (
      !this.protocol.info.paymentSupported ||
      typeof this.protocol.encodePayment !== 'function'
    ) {
      return createPaymentResult(
        request,
        currency,
        'failed',
        Date.now(),
        {
          errorCode: 'PROTOCOL_NOT_SUPPORTED',
          message: `Payment is disabled for protocol "${this.protocol.info.label}" until it is implemented and verified`
        }
      )
    }

    return createPaymentResult(
      request,
      currency,
      'failed',
      Date.now(),
      {
        errorCode: 'SIMULATOR_PAYMENT_DISABLED',
        message:
          'The simulator does not fabricate payment results. Connect a real terminal with a validated protocol.',
        simulated: true
      }
    )
  }

  async cancelPayment(): Promise<void> {
    // Simulator never starts a payment, so there is nothing to cancel.
  }

  getActivePayment(): PosPaymentResult | null {
    return null
  }

  getLastPayment(): PosPaymentResult | null {
    return this.lastPayment
  }

  simulateIncoming(data: Buffer): void {
    if (!this.connected) {
      throw new Error('Simulator POS terminal is not connected')
    }

    if (!data.length) {
      throw new Error('Cannot inject an empty POS payload')
    }

    const frames = this.parser.feed(data)

    for (const frame of frames) {
      this.emitFrame('rx', frame, 'simulator', true)
    }
  }

  simulateError(message: string): void {
    this.clearTimers()
    this.connected = false
    this.error = message
    this.notifyStatusChange()
  }

  clearError(): void {
    this.error = null
    this.connected = true
    this.notifyStatusChange()
  }

  private scheduleSimulatedResponse(data: Buffer): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer)

      if (!this.connected) return

      const response = this.buildSimulatedResponse(data)

      for (const frame of this.parser.feed(response)) {
        this.emitFrame('rx', frame, 'simulator', true)
      }
    }, SIMULATED_RESPONSE_DELAY_MS)

    this.timers.add(timer)
  }

  private buildSimulatedResponse(data: Buffer): Buffer {
    if (containsSensitiveCardData(data)) {
      return Buffer.from(
        'SIMULATED ECHO (sensitive data redacted)',
        'ascii'
      )
    }

    if (data.includes(0x05)) {
      return Buffer.from([0x06])
    }

    if (data[0] === 0x02) {
      return Buffer.concat([
        Buffer.from([0x02]),
        Buffer.from('SIMULATED ECHO', 'ascii'),
        Buffer.from([0x03])
      ])
    }

    return Buffer.from(
      `SIMULATED ECHO: ${data.toString('hex').toUpperCase()}`,
      'ascii'
    )
  }

  private emitFrame(
    direction: 'rx' | 'tx',
    data: Buffer,
    context: PosFrameContext,
    simulated: boolean
  ): void {
    const safe = toSafeFramePayload(data)

    const frame: PosSerialFrame = {
      id: this.frameId++,
      timestamp: Date.now(),
      direction,
      context,
      byteLength: data.length,
      hex: safe.hex,
      ascii: safe.ascii,
      sensitive: safe.sensitive,
      simulated
    }

    this.dataListeners.forEach((callback) => {
      try {
        callback(frame)
      } catch (err) {
        console.error('Simulator POS frame listener error:', err)
      }
    })
  }

  private clearTimers(): void {
    for (const timer of this.timers) {
      clearTimeout(timer)
    }

    this.timers.clear()
  }

  private notifyStatusChange(): void {
    this.statusListeners.forEach((callback) => {
      try {
        callback(this.connected, this.error)
      } catch (err) {
        console.error('Simulator POS status listener error:', err)
      }
    })
  }
}
