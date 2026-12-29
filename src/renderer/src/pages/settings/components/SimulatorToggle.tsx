import { Checkbox } from '@/components/ui/checkbox'

interface SimulatorToggleProps {
    checked: boolean
    onCheckedChange: (checked: boolean) => void
}

export function SimulatorToggle({ checked, onCheckedChange }: SimulatorToggleProps) {
    return (
        <label
            htmlFor="useSimulator"
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-secondary/20 px-3.5 py-3 transition-colors hover:bg-secondary/40"
        >
            <Checkbox
                id="useSimulator"
                checked={checked}
                onCheckedChange={(value) => onCheckedChange(value === true)}
                className="mt-0.5"
            />
            <span className="min-w-0">
                <span className="block text-[12px] font-medium">استفاده از ترازوی شبیه‌ساز</span>
                <span className="mt-0.5 block text-[10px] leading-5 text-muted-foreground">
                    در این حالت به پورت سریال متصل نمی‌شود و مقادیر تستی تولید می‌شوند.
                </span>
            </span>
        </label>
    )
}
