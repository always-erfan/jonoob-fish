import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { posService } from '@/services/pos.service'
import { cn } from '@/libs/utils'
import { SettingsField, SettingsSection, settingsInputClass } from './SettingsSection'
import {
    Cable,
    CreditCard,
    PlugZap,
    RefreshCw,
    Save,
    Send,
    ShieldAlert,
    SlidersHorizontal,
    Terminal,
    Trash2,
    Unplug,
    Wallet,
} from 'lucide-react'
import type {
    PosConfig,
    PosDataBits,
    PosDeviceDescriptor,
    PosFlowControl,
    PosParity,
    PosPaymentResult,
    PosPaymentState,
    PosProtocolDescriptor,
    PosProtocolSupport,
    PosSerialFrame,
    PosStatus,
    PosStopBits,
} from 'src/shared/types'

const supportLabels: Record<PosProtocolSupport, string> = {
    validated: 'تأییدشده',
    experimental: 'آزمایشی',
    'reference-only': 'فقط مرجع',
    unavailable: 'پیاده‌سازی‌نشده',
}

const paymentStateLabels: Record<PosPaymentState, string> = {
    preparing: 'آماده‌سازی',
    awaiting_card: 'انتظار برای کارت',
    processing: 'در حال پردازش',
    approved: 'موفق',
    declined: 'ناموفق',
    cancelled: 'لغوشده',
    timeout: 'پایان زمان',
    failed: 'خطا',
    unknown: 'نامشخص',
}

const connectionLabels: Record<string, string> = {
    disconnected: 'قطع',
    connecting: 'در حال اتصال',
    connected: 'متصل',
    error: 'خطا',
}

const paymentBadgeVariant = (
    payment: PosPaymentResult
): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (payment.state === 'approved') return 'default'
    if (payment.state === 'declined' || payment.state === 'failed') {
        return 'destructive'
    }
    if (payment.state === 'unknown' || payment.state === 'timeout') {
        return 'outline'
    }
    return 'secondary'
}

export function PosSettingsPanel() {
    const [config, setConfig] = useState<PosConfig | null>(null)
    const [devices, setDevices] = useState<PosDeviceDescriptor[]>([])
    const [protocols, setProtocols] = useState<PosProtocolDescriptor[]>([])
    const [status, setStatus] = useState<PosStatus | null>(null)
    const [frames, setFrames] = useState<PosSerialFrame[]>([])

    const [txHex, setTxHex] = useState('')
    const [amount, setAmount] = useState('')
    const [reference, setReference] = useState('')
    const [isBusy, setIsBusy] = useState(false)

    useEffect(() => {
        let mounted = true

        const load = async () => {
            const [loadedConfig, loadedDevices, loadedProtocols, loadedStatus, loadedFrames] =
                await Promise.all([
                    posService.getConfig(),
                    posService.getDevices(),
                    posService.getProtocols(),
                    posService.getStatus(),
                    posService.getFrames(200),
                ])

            if (!mounted) return

            if (loadedConfig) setConfig(loadedConfig)
            setDevices(loadedDevices)
            setProtocols(loadedProtocols)
            if (loadedStatus) setStatus(loadedStatus)
            setFrames(loadedFrames)
        }

        load()

        posService.onStatusChange((nextStatus) => {
            if (mounted) setStatus(nextStatus)
        })

        posService.onFrame((frame) => {
            if (!mounted) return

            setFrames((previous) => {
                const next = [...previous, frame]
                return next.length > 200 ? next.slice(next.length - 200) : next
            })
        })

        posService.onPaymentChange((payment) => {
            if (!mounted) return

            setStatus((previous) => {
                if (!previous) return previous

                return {
                    ...previous,
                    activePayment: payment.completedAt === null ? payment : null,
                    lastPayment:
                        payment.completedAt !== null ? payment : previous.lastPayment,
                }
            })
        })

        return () => {
            mounted = false
            posService.removeAllListeners()
        }
    }, [])

    const selectedDevice = devices.find((device) => device.id === config?.deviceModelId)
    const selectedProtocol = protocols.find((protocol) => protocol.id === config?.protocolId)

    const updateConfig = (patch: Partial<PosConfig>) => {
        setConfig((previous) => (previous ? { ...previous, ...patch } : previous))
    }

    const refreshStatus = async () => {
        const nextStatus = await posService.getStatus()
        if (nextStatus) setStatus(nextStatus)
    }

    const handleDeviceChange = (deviceId: string) => {
        const device = devices.find((item) => item.id === deviceId)

        if (!device || !config) return

        setConfig({
            ...config,
            deviceModelId: device.id,
            protocolId: device.protocolId,
            ...device.defaults,
        })
    }

    const handleSave = async () => {
        if (!config) return

        setIsBusy(true)

        try {
            const saved = await posService.setConfig(config)

            if (saved) {
                await refreshStatus()
            }
        } finally {
            setIsBusy(false)
        }
    }

    const handleConnect = async () => {
        if (!config) return

        setIsBusy(true)

        try {
            const saved = await posService.setConfig(config)

            if (!saved) return

            await posService.connect()
            await refreshStatus()
        } finally {
            setIsBusy(false)
        }
    }

    const handleDisconnect = async () => {
        setIsBusy(true)

        try {
            await posService.disconnect()
            await refreshStatus()
        } finally {
            setIsBusy(false)
        }
    }

    const handleSend = async () => {
        if (!txHex.trim()) {
            toast.error('داده HEX برای ارسال وارد کنید')
            return
        }

        setIsBusy(true)

        try {
            await posService.sendRaw(txHex)
        } finally {
            setIsBusy(false)
        }
    }

    const handleClearFrames = async () => {
        await posService.clearFrames()
        setFrames([])
    }

    const handleInject = async (hex: string) => {
        await posService.simulatorInjectRx(hex)
    }

    const handleStartPayment = async () => {
        if (!selectedProtocol?.paymentSupported) {
            toast.error(
                'پرداخت برای این پروتکل فعال نیست؛ ابتدا پروتکل تأییدشده پیاده‌سازی شود'
            )
            return
        }

        if (!status?.connected) {
            toast.error('ابتدا کارتخوان را متصل کنید')
            return
        }

        const numericAmount = Number(amount)

        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            toast.error('مبلغ پرداخت معتبر وارد کنید')
            return
        }

        const requestId =
            typeof crypto !== 'undefined' && 'randomUUID' in crypto
                ? crypto.randomUUID()
                : `pos-${Date.now()}`

        setIsBusy(true)

        try {
            const result = await posService.startPayment({
                requestId,
                amount: numericAmount,
                reference: reference.trim() || null,
            })

            if (result) {
                setStatus((previous) => {
                    if (!previous) return previous

                    return {
                        ...previous,
                        activePayment: result.completedAt === null ? result : null,
                        lastPayment:
                            result.completedAt !== null
                                ? result
                                : previous.lastPayment,
                    }
                })
            }
        } finally {
            setIsBusy(false)
        }
    }

    const handleCancelPayment = async () => {
        setIsBusy(true)

        try {
            await posService.cancelPayment()
        } finally {
            setIsBusy(false)
        }
    }

    if (!config) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12">
                <RefreshCw className="h-6 w-6 animate-spin text-primary" />
                <p className="text-xs text-muted-foreground">در حال بارگذاری تنظیمات کارتخوان...</p>
            </div>
        )
    }

    const payment = status?.activePayment ?? status?.lastPayment ?? null
    const isConnected = status?.connected ?? false

    return (
        <div className="space-y-4">
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:p-5">
                    <div className="flex min-w-0 items-center gap-3">
                        <span
                            className={cn(
                                'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border',
                                isConnected
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                                    : 'border-border bg-secondary text-muted-foreground'
                            )}
                        >
                            <CreditCard className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-sm font-bold">کارتخوان RS232</h2>
                                <Badge
                                    variant={isConnected ? 'default' : 'secondary'}
                                    className={cn(
                                        'text-[10px]',
                                        isConnected && 'bg-emerald-600 hover:bg-emerald-600'
                                    )}
                                >
                                    {connectionLabels[status?.state ?? 'disconnected']}
                                </Badge>
                            </div>
                            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground">
                                <span>{status?.deviceLabel || selectedDevice?.label || 'بدون مدل'}</span>
                                <span aria-hidden>·</span>
                                <span>
                                    پورت{' '}
                                    <span className="font-mono" dir="ltr">
                                        {status?.port || '—'}
                                    </span>
                                </span>
                                <span aria-hidden>·</span>
                                <span className="font-mono" dir="ltr">
                                    {status?.rxBytes ?? 0}/{status?.txBytes ?? 0}
                                </span>
                                <span>بایت</span>
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            size="sm"
                            className="rounded-lg"
                            onClick={handleSave}
                            disabled={isBusy}
                        >
                            <Save className="h-3.5 w-3.5" />
                            ذخیره
                        </Button>
                        {isConnected ? (
                            <Button
                                size="sm"
                                variant="outline"
                                className="rounded-lg"
                                onClick={handleDisconnect}
                                disabled={isBusy}
                            >
                                <Unplug className="h-3.5 w-3.5" />
                                قطع ارتباط
                            </Button>
                        ) : (
                            <Button
                                size="sm"
                                variant="outline"
                                className="rounded-lg"
                                onClick={handleConnect}
                                disabled={isBusy || status?.state === 'connecting'}
                            >
                                <PlugZap className="h-3.5 w-3.5" />
                                اتصال
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-lg"
                            onClick={refreshStatus}
                        >
                            <RefreshCw className="h-3.5 w-3.5" />
                            به‌روزرسانی
                        </Button>
                    </div>
                </div>
                {status?.error && (
                    <div className="flex items-center gap-2 border-t border-destructive/20 bg-destructive/5 px-4 py-2 text-[11px] text-destructive md:px-5">
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                        {status.error}
                    </div>
                )}
            </section>

            <div className="grid gap-4 xl:grid-cols-2">
                <SettingsSection
                    icon={SlidersHorizontal}
                    title="دستگاه و پروتکل"
                    description="مدل کارتخوان و لایه پروتکل ارتباطی"
                >
                    <div className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                            <SettingsField label="مدل کارتخوان">
                                <Select
                                    dir="rtl"
                                    value={config.deviceModelId}
                                    onValueChange={handleDeviceChange}
                                >
                                    <SelectTrigger className={settingsInputClass}>
                                        <SelectValue placeholder="انتخاب مدل" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {devices.map((device) => (
                                            <SelectItem key={device.id} value={device.id}>
                                                {device.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {selectedDevice && (
                                    <p className="text-[10px] leading-5 text-muted-foreground">
                                        {selectedDevice.notes}
                                    </p>
                                )}
                            </SettingsField>

                            <SettingsField label="پروتکل">
                                <Select
                                    dir="rtl"
                                    value={config.protocolId}
                                    onValueChange={(value) =>
                                        updateConfig({
                                            protocolId: value as PosConfig['protocolId'],
                                        })
                                    }
                                >
                                    <SelectTrigger className={settingsInputClass}>
                                        <SelectValue placeholder="انتخاب پروتکل" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {protocols.map((protocol) => (
                                            <SelectItem key={protocol.id} value={protocol.id}>
                                                {protocol.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {selectedProtocol && (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <Badge variant="outline" className="text-[10px]">
                                            {supportLabels[selectedProtocol.support]}
                                        </Badge>
                                        <Badge
                                            variant={
                                                selectedProtocol.paymentSupported
                                                    ? 'default'
                                                    : 'secondary'
                                            }
                                            className="text-[10px]"
                                        >
                                            {selectedProtocol.paymentSupported
                                                ? 'پرداخت فعال'
                                                : 'پرداخت غیرفعال'}
                                        </Badge>
                                    </div>
                                )}
                            </SettingsField>
                        </div>

                        {selectedProtocol && (
                            <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-[10px] leading-5 text-amber-900">
                                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <div className="space-y-0.5">
                                    <p className="font-semibold">{selectedProtocol.label}</p>
                                    <p>{selectedProtocol.description}</p>
                                    {!selectedProtocol.paymentSupported && (
                                        <p className="font-medium">
                                            تا زمان شناسایی و تأیید پروتکل این مدل، هیچ فرمان
                                            پرداخت واقعی ارسال نمی‌شود.
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="flex items-start gap-3 rounded-xl border border-border bg-secondary/30 p-3.5">
                            <Checkbox
                                id="pos-simulator"
                                checked={config.useSimulator}
                                onCheckedChange={(checked) =>
                                    updateConfig({ useSimulator: checked === true })
                                }
                                className="mt-0.5"
                            />
                            <div className="space-y-0.5">
                                <Label
                                    htmlFor="pos-simulator"
                                    className="cursor-pointer text-[11px] font-medium"
                                >
                                    حالت شبیه‌ساز
                                </Label>
                                <p className="text-[10px] leading-5 text-muted-foreground">
                                    شبیه‌ساز فقط برای آزمایش ارتباط سریال است و نتیجه
                                    پرداخت جعلی تولید نمی‌کند.
                                </p>
                            </div>
                        </div>
                    </div>
                </SettingsSection>

                <SettingsSection
                    icon={Cable}
                    title="تنظیمات سریال"
                    description="پارامترهای پورت، پروتکل انتقال و مهلت پرداخت"
                >
                    <div className="grid gap-3.5 sm:grid-cols-2">
                        <SettingsField
                            label="مسیر پورت"
                            htmlFor="pos-port"
                            hint="AUTO یا مسیر دستی"
                            className="sm:col-span-2"
                        >
                            <Input
                                id="pos-port"
                                value={config.port}
                                onChange={(event) => updateConfig({ port: event.target.value })}
                                placeholder="AUTO یا /dev/ttyUSB0"
                                dir="ltr"
                                className={cn(settingsInputClass, 'text-left font-mono')}
                                disabled={config.useSimulator}
                            />
                            <p className="text-[10px] leading-5 text-muted-foreground">
                                مقدار AUTO تلاش می‌کند پورت USB سریال را به‌صورت خودکار
                                پیدا کند.
                            </p>
                        </SettingsField>

                        <SettingsField label="Baud Rate" htmlFor="pos-baud">
                            <Input
                                id="pos-baud"
                                type="number"
                                value={config.baudRate}
                                onChange={(event) =>
                                    updateConfig({ baudRate: Number(event.target.value) })
                                }
                                dir="ltr"
                                className={cn(settingsInputClass, 'text-left font-mono')}
                                disabled={config.useSimulator}
                            />
                        </SettingsField>

                        <SettingsField label="Data Bits">
                            <Select
                                dir="rtl"
                                value={String(config.dataBits)}
                                onValueChange={(value) =>
                                    updateConfig({ dataBits: Number(value) as PosDataBits })
                                }
                                disabled={config.useSimulator}
                            >
                                <SelectTrigger className={settingsInputClass}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[5, 6, 7, 8].map((value) => (
                                        <SelectItem key={value} value={String(value)}>
                                            {value}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </SettingsField>

                        <SettingsField label="Stop Bits">
                            <Select
                                dir="rtl"
                                value={String(config.stopBits)}
                                onValueChange={(value) =>
                                    updateConfig({ stopBits: Number(value) as PosStopBits })
                                }
                                disabled={config.useSimulator}
                            >
                                <SelectTrigger className={settingsInputClass}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[1, 1.5, 2].map((value) => (
                                        <SelectItem key={value} value={String(value)}>
                                            {value}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </SettingsField>

                        <SettingsField label="Parity">
                            <Select
                                dir="rtl"
                                value={config.parity}
                                onValueChange={(value) =>
                                    updateConfig({ parity: value as PosParity })
                                }
                                disabled={config.useSimulator}
                            >
                                <SelectTrigger className={settingsInputClass}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">None</SelectItem>
                                    <SelectItem value="even">Even</SelectItem>
                                    <SelectItem value="odd">Odd</SelectItem>
                                    <SelectItem value="mark">Mark</SelectItem>
                                    <SelectItem value="space">Space</SelectItem>
                                </SelectContent>
                            </Select>
                        </SettingsField>

                        <SettingsField label="Flow Control">
                            <Select
                                dir="rtl"
                                value={config.flowControl}
                                onValueChange={(value) =>
                                    updateConfig({ flowControl: value as PosFlowControl })
                                }
                                disabled={config.useSimulator}
                            >
                                <SelectTrigger className={settingsInputClass}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">None</SelectItem>
                                    <SelectItem value="rtscts">RTS/CTS</SelectItem>
                                    <SelectItem value="xonxoff">XON/XOFF</SelectItem>
                                </SelectContent>
                            </Select>
                        </SettingsField>

                        <SettingsField
                            label="Timeout پرداخت"
                            htmlFor="pos-timeout"
                            hint="میلی‌ثانیه"
                        >
                            <Input
                                id="pos-timeout"
                                type="number"
                                min={5000}
                                max={300000}
                                value={config.paymentTimeoutMs}
                                onChange={(event) =>
                                    updateConfig({
                                        paymentTimeoutMs: Number(event.target.value),
                                    })
                                }
                                dir="ltr"
                                className={cn(settingsInputClass, 'text-left font-mono')}
                            />
                        </SettingsField>
                    </div>
                </SettingsSection>
            </div>

            <SettingsSection
                icon={Terminal}
                title="پایش داده خام سریال"
                description="داده‌های RX و TX به‌صورت HEX و ASCII؛ داده حساس کارت خودکار پنهان می‌شود."
                action={
                    <Button
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                        onClick={handleClearFrames}
                        disabled={!frames.length}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                        پاک‌کردن
                    </Button>
                }
            >
                <div className="space-y-3">
                    <div className="flex flex-col gap-2 md:flex-row">
                        <Input
                            value={txHex}
                            onChange={(event) => setTxHex(event.target.value)}
                            placeholder="مثال: 05 یا 02 30 30 30 31 03"
                            dir="ltr"
                            className={cn(settingsInputClass, 'text-left font-mono')}
                        />
                        <Button
                            onClick={handleSend}
                            disabled={isBusy || !isConnected}
                            className="rounded-lg"
                        >
                            <Send className="h-4 w-4" />
                            ارسال TX
                        </Button>
                    </div>

                    <p className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-[10px] leading-5 text-amber-900">
                        ارسال موفق داده به پورت سریال به معنای موفقیت پرداخت یا حتی دریافت
                        پاسخ از کارتخوان نیست. نتیجه تراکنش فقط با پاسخ تأییدشده پروتکل
                        مشخص می‌شود.
                    </p>

                    {config.useSimulator && isConnected && (
                        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-secondary/30 p-2.5">
                            <span className="ml-1 text-[10px] text-muted-foreground">
                                تزریق داده شبیه‌سازی‌شده:
                            </span>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-lg px-2 text-[10px]"
                                onClick={() => handleInject('06')}
                            >
                                ACK
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-lg px-2 text-[10px]"
                                onClick={() => handleInject('15')}
                            >
                                NAK
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-lg px-2 text-[10px]"
                                onClick={() => handleInject('02 53 49 4D 03')}
                            >
                                STX/ETX
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-lg px-2 text-[10px]"
                                onClick={() =>
                                    handleInject(
                                        '53 49 4D 55 4C 41 54 45 44 20 52 58 20 53 41 4D 50 4C 45 0D 0A'
                                    )
                                }
                            >
                                متن نمونه
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-lg px-2 text-[10px]"
                                onClick={() =>
                                    posService.simulatorError(
                                        'خطای شبیه‌سازی‌شده برای تست مدیریت خطا'
                                    )
                                }
                            >
                                شبیه‌سازی خطا
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-lg px-2 text-[10px]"
                                onClick={() => posService.simulatorClearError()}
                            >
                                پاک‌کردن خطا
                            </Button>
                        </div>
                    )}

                    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
                            <div className="flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-rose-400/80" />
                                <span className="h-2 w-2 rounded-full bg-amber-300/80" />
                                <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                                <span className="ml-2 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400">
                                    serial monitor
                                </span>
                            </div>
                            <span className="font-mono text-[9px] text-slate-500" dir="ltr">
                                {frames.length} frames
                            </span>
                        </div>
                        <div
                            className="max-h-72 overflow-y-auto p-2 font-mono text-[10px] text-slate-100"
                            dir="ltr"
                        >
                            {frames.length === 0 ? (
                                <p className="p-3 text-slate-400">هنوز داده‌ای ثبت نشده است.</p>
                            ) : (
                                [...frames].reverse().map((frame) => (
                                    <div
                                        key={`${frame.id}-${frame.timestamp}`}
                                        className="border-b border-slate-800 py-1.5 last:border-0"
                                    >
                                        <div className="flex flex-wrap items-center gap-2 text-[9px] text-slate-400">
                                            <span
                                                className={
                                                    frame.direction === 'rx'
                                                        ? 'text-emerald-400'
                                                        : 'text-cyan-400'
                                                }
                                            >
                                                {frame.direction.toUpperCase()}
                                            </span>
                                            <span>
                                                {new Date(frame.timestamp).toLocaleTimeString(
                                                    'fa-IR'
                                                )}
                                            </span>
                                            <span>{frame.byteLength}B</span>
                                            <span>{frame.context}</span>
                                            {frame.sensitive && (
                                                <span className="text-yellow-400">sensitive</span>
                                            )}
                                            {frame.simulated && (
                                                <span className="text-fuchsia-400">simulated</span>
                                            )}
                                        </div>
                                        <div className="mt-0.5 break-all text-emerald-300">
                                            {frame.hex}
                                        </div>
                                        <div className="break-all text-slate-300">
                                            {frame.ascii}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </SettingsSection>

            <SettingsSection
                icon={Wallet}
                title="پرداخت"
                description="درخواست پرداخت فقط برای پروتکل‌های پیاده‌سازی‌شده و تأییدشده فعال می‌شود."
            >
                <div className="space-y-3">
                    <div className="grid gap-3.5 md:grid-cols-2">
                        <SettingsField label="مبلغ" htmlFor="pos-amount">
                            <Input
                                id="pos-amount"
                                type="number"
                                value={amount}
                                onChange={(event) => setAmount(event.target.value)}
                                dir="ltr"
                                className={cn(settingsInputClass, 'text-left font-mono')}
                            />
                        </SettingsField>
                        <SettingsField label="شناسه مرجع" htmlFor="pos-reference">
                            <Input
                                id="pos-reference"
                                value={reference}
                                onChange={(event) => setReference(event.target.value)}
                                placeholder="شماره فاکتور یا مرجع داخلی"
                                dir="ltr"
                                className={cn(settingsInputClass, 'text-left font-mono')}
                            />
                        </SettingsField>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            onClick={handleStartPayment}
                            disabled={
                                isBusy || !isConnected || !selectedProtocol?.paymentSupported
                            }
                            className="rounded-lg"
                        >
                            <CreditCard className="h-4 w-4" />
                            شروع پرداخت
                        </Button>

                        {status?.activePayment && (
                            <Button
                                variant="outline"
                                className="rounded-lg"
                                onClick={handleCancelPayment}
                                disabled={isBusy}
                            >
                                لغو پرداخت
                            </Button>
                        )}
                    </div>

                    {!selectedProtocol?.paymentSupported && (
                        <p className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-[10px] leading-5 text-amber-900">
                            پروتکل انتخاب‌شده تأیید نشده است. برای فعال‌کردن پرداخت، ابتدا
                            مستندات پروتکل مدل کارتخوان را پیاده‌سازی و صحت آن را تأیید کنید.
                        </p>
                    )}

                    {payment && (
                        <div className="overflow-hidden rounded-xl border border-border">
                            <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/40 px-3.5 py-2.5">
                                <span className="text-[11px] font-medium">نتیجه تراکنش</span>
                                <Badge variant={paymentBadgeVariant(payment)} className="text-[10px]">
                                    {paymentStateLabels[payment.state]}
                                </Badge>
                            </div>
                            <dl className="grid gap-2.5 px-3.5 py-3 text-[11px] sm:grid-cols-2">
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-muted-foreground">مبلغ</dt>
                                    <dd className="font-mono" dir="ltr">
                                        {payment.amount.toLocaleString('en-US')}{' '}
                                        {payment.currency}
                                    </dd>
                                </div>
                                {payment.reference && (
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">مرجع</dt>
                                        <dd className="font-mono" dir="ltr">
                                            {payment.reference}
                                        </dd>
                                    </div>
                                )}
                                {payment.traceNumber && (
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">شماره پیگیری</dt>
                                        <dd className="font-mono" dir="ltr">
                                            {payment.traceNumber}
                                        </dd>
                                    </div>
                                )}
                                {payment.maskedPan && (
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">کارت</dt>
                                        <dd className="font-mono" dir="ltr">
                                            {payment.maskedPan}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                            {payment.message && (
                                <p className="border-t border-border px-3.5 py-2 text-[10px] leading-5 text-muted-foreground">
                                    {payment.message}
                                </p>
                            )}
                            {payment.duplicate && (
                                <p className="border-t border-amber-200 bg-amber-50 px-3.5 py-2 text-[10px] text-amber-700">
                                    این درخواست تکراری است و دوباره به کارتخوان ارسال نشده
                                    است.
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </SettingsSection>
        </div>
    )
}
