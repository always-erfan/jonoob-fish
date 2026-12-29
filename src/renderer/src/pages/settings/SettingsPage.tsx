import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { scaleService } from '@/services/scale.service'
import { logger } from '@/utils/logger'
import { cn } from '@/libs/utils'
import type { ScaleConfig, ScalePortInfo } from 'src/shared/types'
import { SettingsField, SettingsSection, settingsInputClass } from './SettingsSection'
import {
    Cable,
    Gauge,
    Info,
    Loader2,
    RefreshCw,
    RotateCcw,
    Save,
    Scale,
    Settings2,
    Usb,
} from 'lucide-react'

const appVersion = '1.0.1'

const BAUD_RATES = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200]

const DEFAULT_SETTINGS: ScaleConfig = {
    useSimulator: false,
    port: 'AUTO',
    baudRate: 9600,
}

export function SettingsPage() {
    const [settings, setSettings] = useState<ScaleConfig>(DEFAULT_SETTINGS)
    const [availablePorts, setAvailablePorts] = useState<ScalePortInfo[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isLoadingPorts, setIsLoadingPorts] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        void loadSettings()
        void loadPorts()
    }, [])

    const loadSettings = async () => {
        setIsLoading(true)
        try {
            const config = await scaleService.getConfig()
            if (config) {
                setSettings(config)
            }
        } catch (error) {
            logger.error('Failed to load scale settings', error)
        } finally {
            setIsLoading(false)
        }
    }

    const loadPorts = async () => {
        setIsLoadingPorts(true)
        try {
            setAvailablePorts(await scaleService.listPorts())
        } catch (error) {
            logger.error('Failed to load serial ports', error)
        } finally {
            setIsLoadingPorts(false)
        }
    }

    const handleChange = <K extends keyof ScaleConfig>(field: K, value: ScaleConfig[K]) => {
        setSettings((prev) => ({ ...prev, [field]: value }))
    }

    const handleSave = async () => {
        const port = settings.port.trim()
        const normalizedPort = !port || port.toUpperCase() === 'AUTO' ? 'AUTO' : port

        if (!Number.isInteger(settings.baudRate) || settings.baudRate <= 0) {
            toast.error('نرخ انتقال (Baud Rate) معتبر نیست')
            return
        }

        setIsSaving(true)
        try {
            const result = await scaleService.setConfig({
                ...settings,
                port: normalizedPort,
            })

            if (!result.success) {
                toast.error(result.error || 'خطا در ذخیره تنظیمات ترازو')
                return
            }

            const saved = await scaleService.getConfig()
            if (saved) {
                setSettings(saved)
            }
            toast.success('تنظیمات ترازو با موفقیت ذخیره شد')
        } catch (error) {
            logger.error('Failed to save scale settings', error)
            toast.error('خطا در ذخیره تنظیمات ترازو')
        } finally {
            setIsSaving(false)
        }
    }

    if (isLoading) {
        return (
            <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-xs text-muted-foreground">در حال بارگذاری تنظیمات...</p>
            </div>
        )
    }

    return (
        <div className="mx-auto w-full max-w-5xl space-y-4">
            <header className="relative overflow-hidden rounded-3xl border border-border bg-card px-5 py-5 shadow-sm md:px-7">
                <div className="pointer-events-none absolute -left-16 -top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 right-10 h-40 w-40 rounded-full bg-accent/60 blur-3xl" />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
                            <Settings2 className="h-6 w-6" />
                        </span>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="page-heading">تنظیمات</h1>
                                <Badge
                                    variant="secondary"
                                    className="rounded-full bg-primary/10 text-[10px] text-primary hover:bg-primary/10"
                                >
                                    نسخه {appVersion}
                                </Badge>
                            </div>
                            <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                                پیکربندی اتصال و ارتباط با ترازوی فروشگاه
                            </p>
                        </div>
                    </div>
                    <Button
                        onClick={handleSave}
                        disabled={isSaving}
                        size="lg"
                        className="w-full rounded-xl sm:w-auto"
                    >
                        {isSaving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="h-4 w-4" />
                        )}
                        {isSaving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}
                    </Button>
                </div>
            </header>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                <SettingsSection
                    icon={Scale}
                    title="تنظیمات ترازو"
                    description="پورت سریال، نرخ انتقال داده و حالت اتصال ترازو را مشخص کنید"
                >
                    <div className="space-y-5">
                        <label
                            htmlFor="useSimulator"
                            className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-secondary/20 px-3.5 py-3 transition-colors hover:bg-secondary/40"
                        >
                            <Checkbox
                                id="useSimulator"
                                checked={settings.useSimulator}
                                onCheckedChange={(checked) =>
                                    handleChange('useSimulator', checked === true)
                                }
                                className="mt-0.5"
                            />
                            <span className="min-w-0">
                                <span className="block text-[12px] font-medium">
                                    استفاده از ترازوی شبیه‌ساز
                                </span>
                                <span className="mt-0.5 block text-[10px] leading-5 text-muted-foreground">
                                    در این حالت به پورت سریال متصل نمی‌شود و مقادیر تستی تولید
                                    می‌شوند.
                                </span>
                            </span>
                        </label>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <SettingsField
                                label="پورت سریال"
                                htmlFor="port"
                                hint="AUTO برای تشخیص خودکار"
                                icon={Usb}
                            >
                                <Input
                                    id="port"
                                    list="scale-ports"
                                    value={settings.port}
                                    onChange={(e) => handleChange('port', e.target.value)}
                                    disabled={settings.useSimulator}
                                    dir="ltr"
                                    placeholder="AUTO"
                                    className={cn(
                                        settingsInputClass,
                                        'text-left font-mono disabled:cursor-not-allowed disabled:opacity-60'
                                    )}
                                />
                                <datalist id="scale-ports">
                                    {availablePorts.map((port) => (
                                        <option key={port.path} value={port.path} />
                                    ))}
                                </datalist>
                            </SettingsField>

                            <SettingsField
                                label="نرخ انتقال (Baud Rate)"
                                htmlFor="baudRate"
                                hint="پیش‌فرض: 9600"
                                icon={Gauge}
                            >
                                <Select
                                    value={String(settings.baudRate)}
                                    onValueChange={(value) =>
                                        handleChange('baudRate', Number(value))
                                    }
                                    disabled={settings.useSimulator}
                                >
                                    <SelectTrigger
                                        id="baudRate"
                                        dir="ltr"
                                        className={cn(
                                            settingsInputClass,
                                            'text-left font-mono disabled:cursor-not-allowed disabled:opacity-60'
                                        )}
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {BAUD_RATES.map((rate) => (
                                            <SelectItem
                                                key={rate}
                                                value={String(rate)}
                                                className="font-mono"
                                            >
                                                {rate}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </SettingsField>
                        </div>

                        <div className="rounded-xl border border-dashed border-border bg-secondary/20 px-3.5 py-3">
                            <div className="mb-2.5 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-medium">
                                    <Cable className="h-3.5 w-3.5 text-muted-foreground" />
                                    پورت‌های شناسایی‌شده
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={loadPorts}
                                    disabled={isLoadingPorts || settings.useSimulator}
                                    className="h-7 rounded-lg px-2 text-[10px]"
                                >
                                    <RefreshCw
                                        className={cn(
                                            'h-3 w-3',
                                            isLoadingPorts && 'animate-spin'
                                        )}
                                    />
                                    بروزرسانی
                                </Button>
                            </div>

                            {settings.useSimulator ? (
                                <p className="text-[10px] leading-5 text-muted-foreground">
                                    حالت شبیه‌ساز فعال است؛ نیازی به انتخاب پورت نیست.
                                </p>
                            ) : availablePorts.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {availablePorts.map((port) => {
                                        const isSelected = settings.port === port.path
                                        return (
                                            <button
                                                key={port.path}
                                                type="button"
                                                onClick={() => handleChange('port', port.path)}
                                                className={cn(
                                                    'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] transition-colors',
                                                    isSelected
                                                        ? 'border-primary/30 bg-primary/10 text-primary'
                                                        : 'border-border bg-card text-foreground hover:border-primary/25 hover:bg-primary/5'
                                                )}
                                            >
                                                <Usb className="h-3 w-3" />
                                                <span dir="ltr" className="font-mono">
                                                    {port.path}
                                                </span>
                                                {port.manufacturer && (
                                                    <span className="text-muted-foreground">
                                                        {port.manufacturer}
                                                    </span>
                                                )}
                                            </button>
                                        )
                                    })}
                                </div>
                            ) : (
                                <p className="text-[10px] leading-5 text-muted-foreground">
                                    {isLoadingPorts
                                        ? 'در حال شناسایی پورت‌ها...'
                                        : 'پورتی شناسایی نشد. می‌توانید نام پورت را دستی وارد کنید.'}
                                </p>
                            )}
                        </div>
                    </div>
                </SettingsSection>

                <aside className="space-y-4">
                    <section className="rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-xs font-bold">
                            <Info className="h-4 w-4 text-primary" />
                            راهنمای سریع
                        </div>
                        <ul className="mt-3 space-y-2.5 text-[10px] leading-5 text-muted-foreground">
                            <li>
                                مقدار <span className="font-mono text-foreground">AUTO</span>{' '}
                                پورت USB ترازو را به‌صورت خودکار شناسایی می‌کند.
                            </li>
                            <li>
                                مقدار پیش‌فرض نرخ انتقال{' '}
                                <span className="font-mono text-foreground">9600</span> است.
                            </li>
                            <li>
                                پس از ذخیره تنظیمات، اتصال ترازو را دوباره برقرار کنید تا مقادیر
                                جدید اعمال شوند.
                            </li>
                        </ul>
                    </section>

                    <section className="rounded-2xl border border-dashed border-border bg-secondary/30 p-4">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <p className="text-[11px] font-medium">مقادیر پیش‌فرض</p>
                                <p className="mt-1 font-mono text-[10px] text-muted-foreground" dir="ltr">
                                    AUTO · 9600 · Real
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setSettings(DEFAULT_SETTINGS)}
                                className="h-8 rounded-lg px-2.5 text-[10px]"
                            >
                                <RotateCcw className="h-3 w-3" />
                                بازنشانی
                            </Button>
                        </div>
                        <p className="mt-3 text-[10px] leading-5 text-muted-foreground">
                            برای اعمال مقادیر پیش‌فرض، پس از بازنشانی دکمه ذخیره تنظیمات را
                            بزنید.
                        </p>
                    </section>
                </aside>
            </div>
        </div>
    )
}
