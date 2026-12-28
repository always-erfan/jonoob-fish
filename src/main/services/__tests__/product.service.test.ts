import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'

const testState = vi.hoisted(() => ({
  userDataDir: ''
}))

vi.mock('electron', () => ({
  app: {
    getPath: () => testState.userDataDir
  }
}))

import { initDatabase, getDatabase, closeDatabase, seedDefaultData, models } from '../../database'
import { productService } from '../product.service'

let categoryId: number

beforeAll(() => {
  testState.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jonoob-product-test-'))
  initDatabase()
  seedDefaultData()
  categoryId = models.category!.findAll()[0].id!
})

beforeEach(() => {
  getDatabase().exec(`DELETE FROM products`)
})

afterAll(() => {
  closeDatabase()
  fs.rmSync(testState.userDataDir, { recursive: true, force: true })
})

describe('ProductService', () => {
  it('creates products without SKU, barcode, purchase price or stock fields', () => {
    const first = productService.create({
      name: 'محصول بدون فیلدهای اضافه',
      category_id: categoryId,
      unit: 'kg',
      sale_price: 120000
    })
    expect(first.success).toBe(true)

    const product = models.product!.findById(first.data!.id)!
    expect(product).toMatchObject({
      name: 'محصول بدون فیلدهای اضافه',
      category_id: categoryId,
      unit: 'kg',
      sale_price: 120000,
      purchase_price: 0,
      current_stock: 0,
      min_stock: 0,
      barcode: null,
      active: 1
    })
    expect(product.sku).toMatch(/^AUTO-/)

    const second = productService.create({
      name: 'محصول دوم',
      category_id: categoryId,
      unit: 'piece',
      sale_price: 50000
    })
    expect(second.success).toBe(true)
    const secondProduct = models.product!.findById(second.data!.id)!
    expect(secondProduct.sku).toBeTruthy()
    expect(secondProduct.sku).not.toBe(product.sku)
  })

  it('keeps hidden fields unchanged when updating product from the simplified form', () => {
    const created = productService.create({
      name: 'محصول اولیه',
      sku: 'KEEP-SKU',
      barcode: '123456',
      category_id: categoryId,
      unit: 'kg',
      purchase_price: 45000,
      sale_price: 80000,
      current_stock: 12,
      min_stock: 3
    })
    expect(created.success).toBe(true)

    const updated = productService.update(created.data!.id, {
      name: 'محصول ویرایش‌شده',
      sale_price: 90000
    })
    expect(updated.success).toBe(true)

    const product = models.product!.findById(created.data!.id)!
    expect(product).toMatchObject({
      name: 'محصول ویرایش‌شده',
      sale_price: 90000,
      sku: 'KEEP-SKU',
      barcode: '123456',
      purchase_price: 45000,
      current_stock: 12,
      min_stock: 3
    })
  })
})
