import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'

const testState = vi.hoisted(() => ({
  userDataDir: '',
  saveDialogResult: { canceled: true, filePath: '' }
}))

vi.mock('electron', () => ({
  app: {
    getPath: (name: string) => {
      if (name === 'userData') return testState.userDataDir
      return testState.userDataDir
    }
  },
  dialog: {
    showSaveDialog: async () => testState.saveDialogResult
  }
}))

import { initDatabase, models, closeDatabase } from '../../database'
import { BackupService } from '../backup.service'

let service: BackupService
let categoryId: number

beforeAll(() => {
  testState.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jonoob-backup-test-'))
  initDatabase()
  categoryId = models.category!.create({ name: 'دسته تست', active: 1 })
  service = new BackupService()
})

afterAll(() => {
  closeDatabase()
  fs.rmSync(testState.userDataDir, { recursive: true, force: true })
})

beforeEach(() => {
  testState.saveDialogResult = { canceled: true, filePath: '' }
})

describe('BackupService', () => {
  it('creates a consistent snapshot of the live database', () => {
    const productModel = models.product!
    const product = productModel.create({
      name: 'ماهی تست',
      sku: 'TEST-001',
      category_id: categoryId,
      unit: 'kg',
      purchase_price: 100,
      sale_price: 200,
      current_stock: 5,
      min_stock: 1,
      active: 1
    })

    const result = service.createBackup()

    expect(result.success).toBe(true)
    expect(result.data?.filename.startsWith('backup-')).toBe(true)
    expect(fs.existsSync(result.data!.filepath)).toBe(true)
    expect(result.data!.size).toBeGreaterThan(0)
    expect(product).toBeGreaterThan(0)
  })

  it('restores a backup and reopens the database connection', () => {
    const productModel = models.product!
    const created = service.createBackup()
    expect(created.success).toBe(true)

    const productCountBefore = productModel.findAll().length

    // Mutate the live database after the snapshot
    const extra = productModel.create({
      name: 'محصول اضافه',
      sku: 'TEST-ADD',
      category_id: categoryId,
      unit: 'piece',
      purchase_price: 10,
      sale_price: 20,
      current_stock: 1,
      min_stock: 0,
      active: 1
    })

    expect(productModel.findAll().length).toBe(productCountBefore + 1)

    const restored = service.restoreBackup(created.data!.filename)
    expect(restored.success).toBe(true)

    const productCountAfter = models.product!.findAll().length
    expect(productCountAfter).toBe(productCountBefore)
    expect(models.product!.findById(extra)).toBeUndefined()
  })

  it('rejects path traversal and non db filenames', () => {
    expect(service.restoreBackup('../mahy-jonoub.db').success).toBe(false)
    expect(service.deleteBackup('notes.txt').success).toBe(false)
    expect(service.deleteBackup('subdir/backup-x.db').success).toBe(false)
  })

  it('downloads a backup to a user chosen location', async () => {
    const created = service.createBackup()
    expect(created.success).toBe(true)

    const target = path.join(testState.userDataDir, 'downloaded-copy.db')
    testState.saveDialogResult = { canceled: false, filePath: target }

    const result = await service.downloadBackup(created.data!.filename)

    expect(result.success).toBe(true)
    expect(result.data?.filepath).toBe(target)
    expect(fs.existsSync(target)).toBe(true)
    expect(fs.readFileSync(target).length).toBe(created.data!.size)
  })

  it('reports cancellation when the save dialog is dismissed', async () => {
    const created = service.createBackup()
    const result = await service.downloadBackup(created.data!.filename)

    expect(result.success).toBe(false)
    expect(result.error).toBe('CANCELLED')
  })

  it('lists backups newest first and deletes a backup', () => {
    const created = service.createBackup()
    const list = service.listBackups()

    expect(list.success).toBe(true)
    expect(list.data!.some((item) => item.filename === created.data!.filename)).toBe(true)

    const removed = service.deleteBackup(created.data!.filename)
    expect(removed.success).toBe(true)
    expect(fs.existsSync(created.data!.filepath)).toBe(false)
  })

  it('keeps the pre-restore safety snapshot visible in the backup list', () => {
    const created = service.createBackup()
    const restored = service.restoreBackup(created.data!.filename)
    expect(restored.success).toBe(true)

    const list = service.listBackups()
    expect(list.success).toBe(true)
    expect(list.data!.some((item) => item.filename.startsWith('pre-restore-'))).toBe(true)
  })
})
