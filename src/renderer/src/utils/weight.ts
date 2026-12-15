export const GRAMS_PER_KILOGRAM = 1000

const MAX_QUANTITY_DECIMALS = 3

export const isWeightUnit = (unit: string): boolean => {
    return unit === 'kg' || unit === 'gram'
}

/**
 * The scale reports weight in grams. Products priced per kilogram store their
 * cart quantity in kilograms, while products priced per gram store it in grams.
 */
export const gramsToQuantity = (grams: number, unit: string): number => {
    if (unit !== 'kg') return grams

    return Number((grams / GRAMS_PER_KILOGRAM).toFixed(MAX_QUANTITY_DECIMALS))
}

export const quantityToGrams = (quantity: number, unit: string): number => {
    if (unit !== 'kg') return quantity

    return quantity * GRAMS_PER_KILOGRAM
}

export const formatGrams = (grams: number): string => {
    return new Intl.NumberFormat('fa-IR', {
        maximumFractionDigits: 0
    }).format(Math.round(grams))
}

export const formatWeightForUnit = (quantity: number, unit: string): string => {
    if (!isWeightUnit(unit)) return `${quantity}`

    return `${formatGrams(quantityToGrams(quantity, unit))} گرم`
}
