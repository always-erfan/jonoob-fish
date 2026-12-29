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

export interface ScalePortInfo {
  path: string
  manufacturer?: string
  vendorId?: string
  productId?: string
}

export interface ScaleWeightData {
  weight: number
  stable: boolean
  timestamp: number
}
