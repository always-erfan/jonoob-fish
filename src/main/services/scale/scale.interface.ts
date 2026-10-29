export interface IScaleService {
  connect(): Promise<void>
  disconnect(): Promise<void>
  isConnected(): boolean
  getWeight(): number
  isStable(): boolean
  onWeightChange(callback: (weight: number, stable: boolean) => void): void
  onStatusChange(callback: (connected: boolean, error: string | null) => void): void
  getError(): string | null
}
