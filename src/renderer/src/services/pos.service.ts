import { toast } from 'sonner'
import { logger } from '@/utils/logger'
import type {
  PosConfig,
  PosDeviceDescriptor,
  PosPaymentRequest,
  PosPaymentResult,
  PosProtocolDescriptor,
  PosSerialFrame,
  PosStatus
} from 'src/shared/types'

export const posService = {
  async connect(): Promise<boolean> {
    try {
      const result = await window.api.pos.connect()

      if (!result.success) {
        toast.error(result.error || 'خطا در اتصال به کارتخوان')
        return false
      }

      toast.success('کارتخوان متصل شد')
      return true
    } catch (error) {
      logger.error('Failed to connect POS terminal', error)
      return false
    }
  },

  async disconnect(): Promise<boolean> {
    try {
      const result = await window.api.pos.disconnect()

      if (!result.success) {
        toast.error('خطا در قطع ارتباط کارتخوان')
        return false
      }

      toast.info('کارتخوان قطع شد')
      return true
    } catch (error) {
      logger.error('Failed to disconnect POS terminal', error)
      return false
    }
  },

  async getStatus(): Promise<PosStatus | null> {
    try {
      const result = await window.api.pos.getStatus()

      if (!result.success) return null

      return result.data || null
    } catch (error) {
      logger.error('Failed to get POS status', error)
      return null
    }
  },

  async getConfig(): Promise<PosConfig | null> {
    try {
      const result = await window.api.pos.getConfig()

      if (!result.success) return null

      return result.data || null
    } catch (error) {
      logger.error('Failed to get POS config', error)
      return null
    }
  },

  async setConfig(config: PosConfig): Promise<boolean> {
    try {
      const result = await window.api.pos.setConfig(config)

      if (!result.success) {
        toast.error(result.error || 'خطا در ذخیره تنظیمات کارتخوان')
        return false
      }

      toast.success('تنظیمات کارتخوان ذخیره شد')
      return true
    } catch (error) {
      logger.error('Failed to set POS config', error)
      return false
    }
  },

  async getDevices(): Promise<PosDeviceDescriptor[]> {
    try {
      const result = await window.api.pos.getDevices()

      if (!result.success) return []

      return result.data || []
    } catch (error) {
      logger.error('Failed to get POS devices', error)
      return []
    }
  },

  async getProtocols(): Promise<PosProtocolDescriptor[]> {
    try {
      const result = await window.api.pos.getProtocols()

      if (!result.success) return []

      return result.data || []
    } catch (error) {
      logger.error('Failed to get POS protocols', error)
      return []
    }
  },

  async getFrames(limit = 200): Promise<PosSerialFrame[]> {
    try {
      const result = await window.api.pos.getFrames(limit)

      if (!result.success) return []

      return result.data || []
    } catch (error) {
      logger.error('Failed to get POS frames', error)
      return []
    }
  },

  async clearFrames(): Promise<boolean> {
    try {
      const result = await window.api.pos.clearFrames()
      return result.success
    } catch (error) {
      logger.error('Failed to clear POS frames', error)
      return false
    }
  },

  async sendRaw(hex: string): Promise<boolean> {
    try {
      const result = await window.api.pos.sendRaw(hex)

      if (!result.success) {
        toast.error(result.error || 'خطا در ارسال داده به کارتخوان')
        return false
      }

      toast.success('داده به پورت سریال ارسال شد')
      return true
    } catch (error) {
      logger.error('Failed to send POS data', error)
      return false
    }
  },

  async startPayment(request: PosPaymentRequest): Promise<PosPaymentResult | null> {
    try {
      const result = await window.api.pos.startPayment(request)

      if (!result.success) {
        toast.error(result.error || 'خطا در شروع پرداخت')
        return null
      }

      return result.data || null
    } catch (error) {
      logger.error('Failed to start POS payment', error)
      return null
    }
  },

  async cancelPayment(): Promise<boolean> {
    try {
      const result = await window.api.pos.cancelPayment()

      if (!result.success) {
        toast.error(result.error || 'خطا در لغو پرداخت')
        return false
      }

      return true
    } catch (error) {
      logger.error('Failed to cancel POS payment', error)
      return false
    }
  },

  onFrame(callback: (frame: PosSerialFrame) => void) {
    window.api.pos.onFrame(callback)
  },

  onStatusChange(callback: (status: PosStatus) => void) {
    window.api.pos.onStatusChange(callback)
  },

  onPaymentChange(callback: (payment: PosPaymentResult) => void) {
    window.api.pos.onPaymentChange(callback)
  },

  removeAllListeners() {
    window.api.pos.removeAllListeners()
  },

  // Simulator methods for diagnostics
  async simulatorInjectRx(hex: string) {
    const result = await window.api.pos.simulatorInjectRx(hex)

    if (!result.success) {
      toast.error(result.error || 'خطا در تزریق داده شبیه‌ساز')
    }

    return result.success
  },

  async simulatorError(message: string) {
    const result = await window.api.pos.simulatorError(message)
    return result.success
  },

  async simulatorClearError() {
    const result = await window.api.pos.simulatorClearError()
    return result.success
  }
}
