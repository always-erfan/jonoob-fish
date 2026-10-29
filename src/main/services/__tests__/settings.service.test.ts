import { describe, it, expect, beforeEach } from 'vitest'
import Database from 'better-sqlite3'
import { SettingModel } from '../../database/models/SettingModel'

const db = new Database(':memory:')
const settingModel = new SettingModel(db)
settingModel.createTable()

describe('SettingModel', () => {
  beforeEach(() => {
    db.exec('DELETE FROM settings')
  })

  it('should create and retrieve a setting', () => {
    settingModel.create({ key: 'store_name', value: 'ماهی جنوب' })
    
    const result = settingModel.findByKey('store_name')
    
    expect(result).toBeDefined()
    expect(result?.value).toBe('ماهی جنوب')
  })

  it('should update an existing setting', () => {
    settingModel.create({ key: 'currency', value: 'تومان' })
    settingModel.updateByKey('currency', { value: 'ریال' })
    
    const result = settingModel.findByKey('currency')
    expect(result?.value).toBe('ریال')
  })
})