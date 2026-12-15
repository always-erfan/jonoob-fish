import { describe, expect, it } from 'vitest'
import {
    formatGrams,
    formatWeightForUnit,
    gramsToQuantity,
    isWeightUnit,
    quantityToGrams
} from './weight'

describe('POS weight helpers', () => {
    it('identifies weight-based product units', () => {
        expect(isWeightUnit('kg')).toBe(true)
        expect(isWeightUnit('gram')).toBe(true)
        expect(isWeightUnit('piece')).toBe(false)
        expect(isWeightUnit('package')).toBe(false)
    })

    it('converts grams to kilograms for kg products', () => {
        expect(gramsToQuantity(250, 'kg')).toBe(0.25)
        expect(gramsToQuantity(253, 'kg')).toBe(0.253)
        expect(gramsToQuantity(1000, 'kg')).toBe(1)
    })

    it('keeps grams untouched for gram products', () => {
        expect(gramsToQuantity(250, 'gram')).toBe(250)
        expect(quantityToGrams(250, 'gram')).toBe(250)
    })

    it('converts cart quantities back to grams', () => {
        expect(quantityToGrams(0.25, 'kg')).toBe(250)
        expect(quantityToGrams(0.253, 'kg')).toBe(253)
    })

    it('formats weights as whole grams without decimals', () => {
        expect(formatGrams(250)).toBe('۲۵۰')
        expect(formatGrams(250.4)).toBe('۲۵۰')
        expect(formatGrams(250)).not.toContain('٫')
    })

    it('formats cart quantities in grams for weight products', () => {
        expect(formatWeightForUnit(0.25, 'kg')).toBe('۲۵۰ گرم')
        expect(formatWeightForUnit(250, 'gram')).toBe('۲۵۰ گرم')
        expect(formatWeightForUnit(2, 'piece')).toBe('2')
    })
})
