import { IScaleService } from './scale.interface'

export class SimulatorScaleService implements IScaleService {
  private connected = false
  private currentWeight = 0
  private targetWeight = 0
  private stable = false
  private error: string | null = null
  private weightChangeInterval: ReturnType<typeof setInterval> | null = null
  private stableCheckInterval: ReturnType<typeof setInterval> | null = null
  private lastStableWeight = 0
  private stableCount = 0

  private weightListeners: Array<(weight: number, stable: boolean) => void> = []
  private statusListeners: Array<(connected: boolean, error: string | null) => void> = []

  async connect(): Promise<void> {
    this.connected = true
    this.error = null
    this.notifyStatusChange()

    // Simulate weight fluctuations
    this.weightChangeInterval = setInterval(() => {
      if (!this.connected) return

      if (this.targetWeight > 0) {
        const diff = this.targetWeight - this.currentWeight
        if (Math.abs(diff) > 0.001) {
          // Move towards target gradually
          this.currentWeight += diff * 0.15
          // Add small noise
          this.currentWeight += (Math.random() - 0.5) * 0.01
        } else {
          this.currentWeight = this.targetWeight
        }
      } else {
        // Small random fluctuations when empty
        this.currentWeight = Math.max(0, this.currentWeight + (Math.random() - 0.5) * 0.005)
      }

      this.notifyWeightChange()
    }, 100)

    // Simulate stability detection
    this.stableCheckInterval = setInterval(() => {
      if (!this.connected) return

      const diff = Math.abs(this.currentWeight - this.lastStableWeight)
      if (diff < 0.005) {
        this.stableCount++
        if (this.stableCount >= 3) {
          if (!this.stable) {
            this.stable = true
            this.notifyWeightChange()
          }
        }
      } else {
        this.stableCount = 0
        if (this.stable) {
          this.stable = false
          this.notifyWeightChange()
        }
      }
      this.lastStableWeight = this.currentWeight
    }, 200)

    console.log('🎮 Simulator scale connected')
  }

  async disconnect(): Promise<void> {
    this.connected = false
    this.currentWeight = 0
    this.targetWeight = 0
    this.stable = false
    this.error = null

    if (this.weightChangeInterval) {
      clearInterval(this.weightChangeInterval)
      this.weightChangeInterval = null
    }

    if (this.stableCheckInterval) {
      clearInterval(this.stableCheckInterval)
      this.stableCheckInterval = null
    }

    this.notifyStatusChange()
    this.notifyWeightChange()
    console.log('🎮 Simulator scale disconnected')
  }

  isConnected(): boolean {
    return this.connected
  }

  getWeight(): number {
    return Math.round(this.currentWeight * 1000) / 1000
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

  // Simulator-specific methods
  setTargetWeight(weight: number): void {
    this.targetWeight = weight
  }

  setInstantWeight(weight: number): void {
    this.currentWeight = weight
    this.targetWeight = weight
    this.notifyWeightChange()
  }

  simulateUnstable(): void {
    this.stableCount = 0
    this.stable = false
    this.notifyWeightChange()
  }

  simulateError(message: string): void {
    this.error = message
    this.connected = false
    this.notifyStatusChange()
  }

  clearError(): void {
    this.error = null
    this.connected = true
    this.notifyStatusChange()
  }

  private notifyWeightChange(): void {
    const weight = this.getWeight()
    this.weightListeners.forEach((cb) => cb(weight, this.stable))
  }

  private notifyStatusChange(): void {
    this.statusListeners.forEach((cb) => cb(this.connected, this.error))
  }
}
