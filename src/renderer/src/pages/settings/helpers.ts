import type { ScaleConfig } from 'src/shared/types'

export const APP_VERSION = '1.0.1'

export const BAUD_RATES = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200]

export const DEFAULT_SETTINGS: ScaleConfig = {
    useSimulator: false,
    port: 'AUTO',
    baudRate: 9600,
}

export function normalizePort(port: string): string {
    const trimmed = port.trim()
    return !trimmed || trimmed.toUpperCase() === 'AUTO' ? 'AUTO' : trimmed
}

export function isValidBaudRate(baudRate: number): boolean {
    return Number.isInteger(baudRate) && baudRate > 0
}
