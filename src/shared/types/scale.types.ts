export interface ScaleStatus {
  connected: boolean
  port: string | null
  weight: number
  stable: boolean
  error: string | null
}

export interface ScaleConfig {
  useSimulator: boolean
  port: string
  baudRate: number
}

export interface ScaleWeightData {
  weight: number
  stable: boolean
  timestamp: number
}
