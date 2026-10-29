// src/main/services/setting.service.ts

import { models } from '../database'
import type { ServiceResult } from './service-result'

export interface Setting {
  id?: number
  key: string
  value: string
  description?: string | null
  updated_at?: string
}

export interface StoreSettings {
  store_name: string
  store_address: string
  store_phone: string
  receipt_header: string
  receipt_footer: string
  currency: string
  tax_rate: number
}

export class SettingService {
  getAll(): ServiceResult<Setting[]> {
    try {
      const data = models.setting!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getByKey(key: string): ServiceResult<Setting> {
    try {
      const data = models.setting!.findByKey(key)
      if (!data) {
        return { success: false, error: 'Setting not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  get(key: string, defaultValue: string = ''): string {
    try {
      const setting = models.setting!.findByKey(key)
      return setting?.value ?? defaultValue
    } catch {
      return defaultValue
    }
  }

  set(key: string, value: string, description?: string): ServiceResult {
    try {
      const existing = models.setting!.findByKey(key)
      if (existing) {
        models.setting!.updateByKey(key, {
          value,
          description: description ?? (existing.description as string | undefined)
        })
      } else {
        models.setting!.create({ key, value, description })
      }
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getStoreSettings(): ServiceResult<StoreSettings> {
    try {
      return {
        success: true,
        data: {
          store_name: this.get('store_name', 'ماهی جنوب'),
          store_address: this.get('store_address', ''),
          store_phone: this.get('store_phone', ''),
          receipt_header: this.get('receipt_header', ''),
          receipt_footer: this.get('receipt_footer', ''),
          currency: this.get('currency', 'تومان'),
          tax_rate: parseFloat(this.get('tax_rate', '0'))
        }
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  setStoreSettings(settings: Partial<StoreSettings>): ServiceResult {
    try {
      if (settings.store_name !== undefined) this.set('store_name', settings.store_name)
      if (settings.store_address !== undefined) this.set('store_address', settings.store_address)
      if (settings.store_phone !== undefined) this.set('store_phone', settings.store_phone)
      if (settings.receipt_header !== undefined) this.set('receipt_header', settings.receipt_header)
      if (settings.receipt_footer !== undefined) this.set('receipt_footer', settings.receipt_footer)
      if (settings.currency !== undefined) this.set('currency', settings.currency)
      if (settings.tax_rate !== undefined) this.set('tax_rate', settings.tax_rate.toString())
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  delete(key: string): ServiceResult {
    try {
      models.setting!.deleteByKey(key)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  initDefaults(): ServiceResult {
    try {
      const defaults: Record<string, string> = {
        store_name: 'ماهی جنوب',
        store_address: '',
        store_phone: '',
        receipt_header: '',
        receipt_footer: '',
        currency: 'تومان',
        tax_rate: '0'
      }

      for (const [key, value] of Object.entries(defaults)) {
        const existing = models.setting!.findByKey(key)
        if (!existing) {
          models.setting!.create({ key, value })
        }
      }

      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const settingService = new SettingService()
