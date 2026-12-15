import { afterEach, describe, expect, it } from 'vitest'
import { PosService } from '../pos.service'
import type { PosSerialFrame } from '../../../shared/types'

const services: PosService[] = []

const createService = (): PosService => {
  const service = new PosService()
  services.push(service)
  return service
}

const delay = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

afterEach(async () => {
  for (const service of services.splice(0)) {
    await service.disconnect()
  }
})

describe('PosService', () => {
  it('starts in safe simulator mode with the Q80 profile', () => {
    const service = createService()
    const config = service.getConfig()
    const status = service.getStatus()

    expect(config.useSimulator).toBe(true)
    expect(config.deviceModelId).toBe('toshan-q80')
    expect(config.protocolId).toBe('raw')
    expect(status.connected).toBe(false)
    expect(status.state).toBe('disconnected')
    expect(status.paymentSupported).toBe(false)
  })

  it('exposes device profiles and protocol descriptors', () => {
    const service = createService()

    expect(service.getDevices().some((device) => device.id === 'toshan-q80')).toBe(true)
    expect(service.getProtocols().some((protocol) => protocol.id === 'zvt')).toBe(true)
  })

  it('validates configuration before saving it', () => {
    const service = createService()
    const valid = service.setConfig({
      ...service.getConfig(),
      useSimulator: false,
      port: '/dev/ttyUSB0'
    })

    expect(valid.success).toBe(true)

    const invalid = service.setConfig({
      ...service.getConfig(),
      useSimulator: false,
      port: ''
    })

    expect(invalid.success).toBe(false)
    expect(invalid.error).toContain('port')
  })

  it('refuses raw data and payments while disconnected', async () => {
    const service = createService()

    const sendResult = await service.sendRaw('05')

    expect(sendResult.success).toBe(false)
    expect(sendResult.error).toContain('not connected')

    const paymentResult = await service.startPayment({
      requestId: 'offline-1',
      amount: 1000
    })

    expect(paymentResult.success).toBe(false)
  })

  it('connects the simulator and echoes raw data without faking payments', async () => {
    const service = createService()
    const frames: PosSerialFrame[] = []

    service.onFrame((frame) => frames.push(frame))

    const connected = await service.connect()

    expect(connected.success).toBe(true)
    expect(service.getStatus().connected).toBe(true)

    const sendResult = await service.sendRaw('05')

    expect(sendResult.success).toBe(true)

    await delay(250)

    expect(frames.some((frame) => frame.direction === 'tx')).toBe(true)
    expect(
      frames.some(
        (frame) => frame.direction === 'rx' && frame.hex === '06'
      )
    ).toBe(true)

    const payment = await service.startPayment({
      requestId: 'sim-payment-1',
      amount: 1000
    })

    expect(payment.success).toBe(true)
    expect(payment.data?.state).toBe('failed')
    expect(payment.data?.errorCode).toBe('PROTOCOL_NOT_SUPPORTED')
    expect(payment.data?.simulated).toBe(false)
  })

  it('redacts sensitive received data in the frame history', async () => {
    const service = createService()
    await service.connect()

    const result = service.simulatorInjectRx(
      Buffer.from('CARD 4111111111111111 END', 'ascii').toString('hex')
    )

    expect(result.success).toBe(true)

    const frames = service.getFrames()
    const rx = frames.find((frame) => frame.direction === 'rx')

    expect(rx?.sensitive).toBe(true)
    expect(rx?.hex).toBe('[REDACTED]')
    expect(rx?.ascii).not.toContain('4111111111111111')
  })
})
