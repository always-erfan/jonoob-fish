import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/libs/utils'
import { isoToJalaliInput, parseJalaliInput } from '@/libs/jalali'

interface JalaliDateInputProps {
    id?: string
    value: string
    onChange: (isoDate: string) => void
    placeholder?: string
    className?: string
    disabled?: boolean
    ariaLabel?: string
}

export function JalaliDateInput({
    id,
    value,
    onChange,
    placeholder = '1405/09/28',
    className,
    disabled,
    ariaLabel
}: JalaliDateInputProps) {
    const [text, setText] = useState(value ? isoToJalaliInput(value) : '')

    useEffect(() => {
        const formatted = value ? isoToJalaliInput(value) : ''
        setText((current) => {
            if (!value) return current === '' ? current : ''
            if (parseJalaliInput(current) === value) return current
            return formatted
        })
    }, [value])

    const handleChange = (raw: string) => {
        setText(raw)
        const trimmed = raw.trim()
        if (!trimmed) {
            onChange('')
            return
        }
        const iso = parseJalaliInput(raw)
        if (iso) {
            onChange(iso)
        }
    }

    const handleBlur = () => {
        const iso = parseJalaliInput(text)
        if (iso) {
            setText(isoToJalaliInput(iso))
        }
    }

    const hasInvalidValue = text.trim() !== '' && parseJalaliInput(text) === null

    return (
        <Input
            id={id}
            type="text"
            inputMode="numeric"
            dir="ltr"
            aria-label={ariaLabel}
            aria-invalid={hasInvalidValue}
            placeholder={placeholder}
            value={text}
            disabled={disabled}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={handleBlur}
            className={cn('text-left font-mono', hasInvalidValue && 'border-destructive', className)}
        />
    )
}
