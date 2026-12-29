import type { ScaleConfig } from 'src/shared/types'

export type ScaleChangeHandler = <K extends keyof ScaleConfig>(
    field: K,
    value: ScaleConfig[K]
) => void
