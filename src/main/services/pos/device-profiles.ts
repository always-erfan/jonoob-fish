import type { PosDeviceDescriptor } from '../../../shared/types'

/**
 * Supported terminal models are declared as profiles. A profile is only a
 * connection preset; it never implies that a payment protocol is verified.
 */
const DEVICE_PROFILES: PosDeviceDescriptor[] = [
  {
    id: 'toshan-q80',
    label: 'Toshan Techno Q80',
    manufacturer: 'Toshan Techno',
    model: 'Q80',
    protocolId: 'raw',
    protocolVerified: false,
    paymentSupported: false,
    notes:
      'Protocol documentation for the Q80 is not available in this project. Only raw RS232 diagnostics are enabled. Payment stays disabled until the vendor protocol is identified and verified.',
    defaults: {
      baudRate: 9600,
      dataBits: 8,
      stopBits: 1,
      parity: 'none',
      flowControl: 'none'
    }
  },
  {
    id: 'generic-rs232-ecr',
    label: 'Generic RS232 ECR',
    manufacturer: 'Generic',
    model: 'RS232',
    protocolId: 'raw',
    protocolVerified: false,
    paymentSupported: false,
    notes:
      'Generic raw serial device. No payment protocol is assumed; use it for diagnostics or as a base for a verified custom implementation.',
    defaults: {
      baudRate: 9600,
      dataBits: 8,
      stopBits: 1,
      parity: 'none',
      flowControl: 'none'
    }
  },
  {
    id: 'generic-stx-etx',
    label: 'Generic STX/ETX terminal',
    manufacturer: 'Generic',
    model: 'STX/ETX',
    protocolId: 'stx-etx',
    protocolVerified: false,
    paymentSupported: false,
    notes:
      'Framing preset only. STX/ETX extraction is available, but payment fields and status codes are device-specific and unverified.',
    defaults: {
      baudRate: 9600,
      dataBits: 8,
      stopBits: 1,
      parity: 'none',
      flowControl: 'none'
    }
  },
  {
    id: 'custom-rs232',
    label: 'Custom RS232 terminal',
    manufacturer: 'Custom',
    model: 'Custom',
    protocolId: 'custom',
    protocolVerified: false,
    paymentSupported: false,
    notes:
      'Custom device entry for a vendor-specific implementation. Raw serial communication is available; payment must be enabled only after the protocol is implemented and verified.',
    defaults: {
      baudRate: 9600,
      dataBits: 8,
      stopBits: 1,
      parity: 'none',
      flowControl: 'none'
    }
  }
]

const cloneProfile = (profile: PosDeviceDescriptor): PosDeviceDescriptor => ({
  ...profile,
  defaults: { ...profile.defaults }
})

export const listPosDevices = (): PosDeviceDescriptor[] => {
  return DEVICE_PROFILES.map(cloneProfile)
}

export const getPosDevice = (id: string): PosDeviceDescriptor => {
  const profile = DEVICE_PROFILES.find((item) => item.id === id)
  return cloneProfile(profile ?? DEVICE_PROFILES[0])
}
