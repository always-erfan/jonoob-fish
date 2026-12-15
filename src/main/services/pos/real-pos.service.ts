import { SerialPort } from 'serialport'
import type {
  PosConfig,
  PosFrameContext,
  PosPaymentRequest,
  PosPaymentResult,
  PosSerialFrame
} from '../../../shared/types'
import { IPosService } from './pos.interface'
import {
  createPaymentResult,
  isTerminalPaymentState,
  PosPaymentRegistry
} from './pos-payment-registry'
import type { PosFrameParser, PosProtocol } from './protocols/pos-protocol.interface'
import {
  serialOptionsFromConfig,
  toSafeFramePayload,
  validatePaymentRequest
} from './pos-serial-utils'

const CONNECT_TIMEOUT_MS = 10000

export class RealPosService implements IPosService {
  private connected = false
  private error: string | null = null

  private readonly config: PosConfig
  private readonly protocol: PosProtocol
  private readonly parser: PosFrameParser
  private readonly payments = new PosPaymentRegistry()

  private serialPort: SerialPort | null = null
  private intentionalDisconnect = false
  private frameId = 1

  private lastPayment: PosPaymentResult | null = null
  private paymentTimer: ReturnType<typeof setTimeout> | null = null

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
    if (this.serialPort?.isOpen && this.connected) {
      return
    }

    if (this.serialPort) {
      await this.disconnect()
    }

    let serialPort: SerialPort

    try {
      serialPort = new SerialPort(serialOptionsFromConfig(this.config))
    } catch (err) {
      this.error =
        err instanceof Error
          ? err.message
          : 'Failed to initialize POS serial port'

      this.connected = false
      this.notifyStatusChange()
      throw err
    }

    this.serialPort = serialPort
    this.parser.reset()
    this.intentionalDisconnect = false

    try {
      await new Promise<void>((resolve, reject) => {
        let settled = false

        const connectTimer = setTimeout(() => {
          if (settled) return

          settled = true
          this.connected = false
          this.error = 'POS connection timed out'
          this.serialPort = null

          if (serialPort.isOpen) {
            serialPort.close()
          }

          this.notifyStatusChange()
          reject(new Error('POS connection timed out'))
        }, CONNECT_TIMEOUT_MS)

        serialPort.once('open', () => {
          clearTimeout(connectTimer)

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
            `POS terminal connected: ${this.config.port} (${this.config.baudRate} ${this.config.dataBits}${this.config.parity.charAt(0).toUpperCase()}${this.config.stopBits})`
          )

          resolve()
        })

        serialPort.on('error', (err) => {
          if (this.serialPort !== serialPort) return

          console.error('POS serial port error:', err.message)

          this.error = err.message

          if (!settled) {
            settled = true
            clearTimeout(connectTimer)
            this.connected = false
            this.notifyStatusChange()
            reject(err)
            return
          }

          this.notifyStatusChange()
        })

        serialPort.on('close', () => {
          if (this.serialPort !== serialPort) return

          console.log('POS serial port closed')

          this.connected = false
          this.serialPort = null

          if (this.intentionalDisconnect) {
            this.error = null
          } else {
            this.error = 'POS connection was closed unexpectedly'

            this.finishPayment(
              'unknown',
              'CONNECTION_CLOSED',
              'The serial connection closed before a final payment response was received'
            )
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
            clearTimeout(connectTimer)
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
        err instanceof Error ? err.message : 'POS connection failed'

      this.notifyStatusChange()

      console.error('Failed to connect to POS terminal:', err)
      throw err
    }
  }

  async disconnect(): Promise<void> {
    const serialPort = this.serialPort

    this.intentionalDisconnect = true

    if (this.payments.getActive()) {
      this.finishPayment(
        'unknown',
        'CONNECTION_CLOSED',
        'The connection was closed before a final payment response was received'
      )
    }

    this.clearPaymentTimer()

    try {
      if (serialPort?.isOpen) {
        await new Promise<void>((resolve) => {
          let finished = false

          const finish = (): void => {
            if (finished) return
            finished = true
            resolve()
          }

          const fallback = setTimeout(finish, 1500)

          serialPort.close(() => {
            clearTimeout(fallback)
            finish()
          })
        })
      }
    } finally {
      if (this.serialPort === serialPort) {
        this.serialPort = null
      }

      this.connected = false
      this.error = null

      this.parser.reset()
      this.clearPaymentTimer()

      this.notifyStatusChange()

      this.intentionalDisconnect = false

      console.log('POS terminal disconnected')
    }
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

    const serialPort = this.serialPort

    if (!this.connected || !serialPort?.isOpen) {
      throw new Error('POS terminal is not connected')
    }

    try {
      await new Promise<void>((resolve, reject) => {
        serialPort.write(data, (err) => {
          if (err) {
            reject(err)
            return
          }

          serialPort.drain((drainError) => {
            if (drainError) {
              reject(drainError)
              return
            }

            resolve()
          })
        })
      })
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : 'Failed to write to POS port'
      this.notifyStatusChange()
      throw err
    }

    this.emitFrame('tx', data, context)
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

    if (!this.connected) {
      return createPaymentResult(
        request,
        currency,
        'failed',
        Date.now(),
        {
          errorCode: 'NOT_CONNECTED',
          message: 'POS terminal is not connected'
        }
      )
    }

    const begun = this.payments.begin(request, currency)

    if (!begun.accepted) {
      return begun.result
    }

    this.publishPayment(begun.result)

    let payload: Buffer

    try {
      payload = this.protocol.encodePayment(request)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to encode payment request'

      return (
        this.finishPayment('failed', 'PROTOCOL_ENCODE_ERROR', message) ??
        begun.result
      )
    }

    if (!Buffer.isBuffer(payload) || payload.length === 0) {
      return (
        this.finishPayment(
          'failed',
          'EMPTY_PAYMENT_FRAME',
          'The protocol produced an empty payment frame'
        ) ?? begun.result
      )
    }

    const timeoutMs = Math.min(
      Math.max(request.timeoutMs ?? this.config.paymentTimeoutMs, 1000),
      300000
    )

    this.clearPaymentTimer()
    this.paymentTimer = setTimeout(() => {
      this.handlePaymentTimeout()
    }, timeoutMs)

    try {
      await this.sendRaw(payload, 'payment')
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to send payment request'

      return (
        this.finishPayment('failed', 'SERIAL_WRITE_FAILED', message) ??
        begun.result
      )
    }

    const waiting = this.payments.update({
      state: 'awaiting_card',
      message: 'Waiting for card'
    })

    if (waiting) {
      this.publishPayment(waiting)
      return waiting
    }

    return begun.result
  }

  async cancelPayment(): Promise<void> {
    const active = this.payments.getActive()

    if (!active) return

    if (this.protocol.encodeCancel) {
      try {
        const cancelFrame = this.protocol.encodeCancel()

        if (cancelFrame?.length) {
          await this.sendRaw(cancelFrame, 'protocol')
        }
      } catch (err) {
        console.error('Failed to send POS cancel frame:', err)
      }
    }

    this.finishPayment(
      'cancelled',
      'CANCELLED_BY_OPERATOR',
      'Payment cancelled by operator'
    )
  }

  getActivePayment(): PosPaymentResult | null {
    return this.payments.getActive()
  }

  getLastPayment(): PosPaymentResult | null {
    return this.lastPayment
  }

  private handleIncomingData(data: Buffer): void {
    if (!data.length) return

    let frames: Buffer[]

    try {
      frames = this.parser.feed(data)
    } catch (err) {
      console.error('POS protocol parser error:', err)
      this.error =
        err instanceof Error ? err.message : 'POS protocol parser error'
      this.notifyStatusChange()
      return
    }

    for (const frame of frames) {
      this.emitFrame('rx', frame, 'incoming')

      if (!this.payments.getActive() || !this.protocol.decodePayment) {
        continue
      }

      try {
        const signal = this.protocol.decodePayment(frame)

        if (signal) {
          this.applyPaymentSignal(signal)
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to decode payment frame'

        this.finishPayment('unknown', 'PROTOCOL_DECODE_ERROR', message)
      }
    }
  }

  private applyPaymentSignal(signal: {
    state: PosPaymentResult['state']
    traceNumber?: string | null
    rrn?: string | null
    maskedPan?: string | null
    message?: string | null
    errorCode?: string | null
  }): void {
    const active = this.payments.getActive()

    if (!active) return

    const patch: Partial<PosPaymentResult> = {
      state: signal.state,
      approved: signal.state === 'approved',
      traceNumber: signal.traceNumber ?? active.traceNumber,
      rrn: signal.rrn ?? active.rrn,
      maskedPan: signal.maskedPan ?? active.maskedPan,
      message: signal.message ?? active.message,
      errorCode: signal.errorCode ?? active.errorCode
    }

    if (isTerminalPaymentState(signal.state)) {
      this.finishPayment(
        signal.state,
        patch.errorCode ?? null,
        patch.message ?? null,
        patch
      )
      return
    }

    const updated = this.payments.update(patch)

    if (updated) {
      this.publishPayment(updated)
    }
  }

  private handlePaymentTimeout(): void {
    this.paymentTimer = null

    if (!this.payments.getActive()) return

    if (this.protocol.encodeCancel) {
      try {
        const cancelFrame = this.protocol.encodeCancel()

        if (cancelFrame?.length) {
          this.sendRaw(cancelFrame, 'protocol').catch((err) => {
            console.error('Failed to send POS timeout cancel frame:', err)
          })
        }
      } catch (err) {
        console.error('Failed to encode POS timeout cancel frame:', err)
      }
    }

    this.finishPayment(
      'timeout',
      'PAYMENT_TIMEOUT',
      'Payment timed out while waiting for the terminal response'
    )
  }

  private finishPayment(
    state: PosPaymentResult['state'],
    errorCode: string | null,
    message: string | null,
    overrides: Partial<PosPaymentResult> = {}
  ): PosPaymentResult | null {
    this.clearPaymentTimer()

    const result = this.payments.complete({
      state,
      approved: state === 'approved',
      errorCode,
      message,
      ...overrides
    })

    if (result) {
      this.publishPayment(result)
    }

    return result
  }

  private publishPayment(payment: PosPaymentResult): void {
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
  }

  private emitFrame(
    direction: 'rx' | 'tx',
    data: Buffer,
    context: PosFrameContext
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
      simulated: false
    }

    if (safe.sensitive) {
      console.log(
        `[POS ${direction.toUpperCase()}] ${data.length} bytes (sensitive data redacted)`
      )
    } else {
      console.log(`[POS ${direction.toUpperCase()}]`, safe.hex)
    }

    this.dataListeners.forEach((callback) => {
      try {
        callback(frame)
      } catch (err) {
        console.error('POS frame listener error:', err)
      }
    })
  }

  private clearPaymentTimer(): void {
    if (this.paymentTimer) {
      clearTimeout(this.paymentTimer)
      this.paymentTimer = null
    }
  }

  private notifyStatusChange(): void {
    this.statusListeners.forEach((callback) => {
      try {
        callback(this.connected, this.error)
      } catch (err) {
        console.error('POS status listener error:', err)
      }
    })
  }
}
