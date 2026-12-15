import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { posService } from '@/services/pos.service'
import {
  Activity,
  CreditCard,
  PlugZap,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  Unplug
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
  PosStopBits
} from 'src/shared/types'

const supportLabels: Record<PosProtocolSupport, string> = {
  validated: 'تأییدشده',
  experimental: 'آزمایشی',
  'reference-only': 'فقط مرجع',
  unavailable: 'پیاده‌سازی‌نشده'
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
  unknown: 'نامشخص'
}

const connectionLabels: Record<string, string> = {
  disconnected: 'قطع',
  connecting: 'در حال اتصال',
  connected: 'متصل',
  error: 'خطا'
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
          posService.getFrames(200)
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
          activePayment:
            payment.completedAt === null ? payment : null,
          lastPayment:
            payment.completedAt !== null
              ? payment
              : previous.lastPayment
        }
      })
    })

    return () => {
      mounted = false
      posService.removeAllListeners()
    }
  }, [])

  const selectedDevice = devices.find(
    (device) => device.id === config?.deviceModelId
  )
  const selectedProtocol = protocols.find(
    (protocol) => protocol.id === config?.protocolId
  )

  const updateConfig = (patch: Partial<PosConfig>) => {
    setConfig((previous) => (previous ? { ...previous, ...patch } : previous))
  }

  const handleDeviceChange = (deviceId: string) => {
    const device = devices.find((item) => item.id === deviceId)

    if (!device || !config) return

    setConfig({
      ...config,
      deviceModelId: device.id,
      protocolId: device.protocolId,
      ...device.defaults
    })
  }

  const handleSave = async () => {
    if (!config) return

    setIsBusy(true)

    try {
      const saved = await posService.setConfig(config)

      if (saved) {
        const nextStatus = await posService.getStatus()
        if (nextStatus) setStatus(nextStatus)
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

      const nextStatus = await posService.getStatus()
      if (nextStatus) setStatus(nextStatus)
    } finally {
      setIsBusy(false)
    }
  }

  const handleDisconnect = async () => {
    setIsBusy(true)

    try {
      await posService.disconnect()

      const nextStatus = await posService.getStatus()
      if (nextStatus) setStatus(nextStatus)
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
        reference: reference.trim() || null
      })

      if (result) {
        setStatus((previous) => {
          if (!previous) return previous

          return {
            ...previous,
            activePayment:
              result.completedAt === null ? result : null,
            lastPayment:
              result.completedAt !== null
                ? result
                : previous.lastPayment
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
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">در حال بارگذاری تنظیمات کارتخوان...</p>
      </div>
    )
  }

  const payment = status?.activePayment ?? status?.lastPayment ?? null
  const isConnected = status?.connected ?? false

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                کارتخوان RS232
              </CardTitle>
              <CardDescription>
                انتخاب مدل، پروتکل و پیکربندی پورت سریال
              </CardDescription>
            </div>
            <Badge variant={isConnected ? 'default' : 'secondary'}>
              {connectionLabels[status?.state ?? 'disconnected']}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>مدل کارتخوان</Label>
              <Select
                value={config.deviceModelId}
                onValueChange={handleDeviceChange}
              >
                <SelectTrigger>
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
                <p className="text-[11px] leading-5 text-muted-foreground">
                  {selectedDevice.notes}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>پروتکل</Label>
              <Select
                value={config.protocolId}
                onValueChange={(value) =>
                  updateConfig({ protocolId: value as PosConfig['protocolId'] })
                }
              >
                <SelectTrigger>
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
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    {supportLabels[selectedProtocol.support]}
                  </Badge>
                  <Badge
                    variant={
                      selectedProtocol.paymentSupported
                        ? 'default'
                        : 'secondary'
                    }
                  >
                    {selectedProtocol.paymentSupported
                      ? 'پرداخت فعال'
                      : 'پرداخت غیرفعال'}
                  </Badge>
                </div>
              )}
            </div>
          </div>

          {selectedProtocol && (
            <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-6 text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">{selectedProtocol.label}</p>
                <p>{selectedProtocol.description}</p>
                {!selectedProtocol.paymentSupported && (
                  <p className="mt-1 font-medium">
                    تا زمان شناسایی و تأیید پروتکل این مدل، هیچ فرمان پرداخت
                    واقعی ارسال نمی‌شود.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-lg border p-3">
            <Checkbox
              id="pos-simulator"
              checked={config.useSimulator}
              onCheckedChange={(checked) =>
                updateConfig({ useSimulator: checked === true })
              }
            />
            <div>
              <Label htmlFor="pos-simulator" className="cursor-pointer">
                حالت شبیه‌ساز
              </Label>
              <p className="text-[10px] text-muted-foreground">
                شبیه‌ساز فقط برای آزمایش ارتباط سریال است و نتیجه پرداخت جعلی
                تولید نمی‌کند.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>تنظیمات سریال</CardTitle>
          <CardDescription>
            Baud Rate، Data Bits، Stop Bits، Parity و Flow Control
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pos-port">مسیر پورت</Label>
              <Input
                id="pos-port"
                value={config.port}
                onChange={(event) => updateConfig({ port: event.target.value })}
                placeholder="AUTO یا /dev/ttyUSB0"
                dir="ltr"
                className="font-mono"
                disabled={config.useSimulator}
              />
              <p className="text-[10px] text-muted-foreground">
                مقدار AUTO تلاش می‌کند پورت USB سریال را به‌صورت خودکار پیدا
                کند.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pos-baud">Baud Rate</Label>
              <Input
                id="pos-baud"
                type="number"
                value={config.baudRate}
                onChange={(event) =>
                  updateConfig({ baudRate: Number(event.target.value) })
                }
                dir="ltr"
                disabled={config.useSimulator}
              />
            </div>

            <div className="space-y-2">
              <Label>Data Bits</Label>
              <Select
                value={String(config.dataBits)}
                onValueChange={(value) =>
                  updateConfig({ dataBits: Number(value) as PosDataBits })
                }
                disabled={config.useSimulator}
              >
                <SelectTrigger>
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
            </div>

            <div className="space-y-2">
              <Label>Stop Bits</Label>
              <Select
                value={String(config.stopBits)}
                onValueChange={(value) =>
                  updateConfig({ stopBits: Number(value) as PosStopBits })
                }
                disabled={config.useSimulator}
              >
                <SelectTrigger>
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
            </div>

            <div className="space-y-2">
              <Label>Parity</Label>
              <Select
                value={config.parity}
                onValueChange={(value) =>
                  updateConfig({ parity: value as PosParity })
                }
                disabled={config.useSimulator}
              >
                <SelectTrigger>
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
            </div>

            <div className="space-y-2">
              <Label>Flow Control</Label>
              <Select
                value={config.flowControl}
                onValueChange={(value) =>
                  updateConfig({ flowControl: value as PosFlowControl })
                }
                disabled={config.useSimulator}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="rtscts">RTS/CTS</SelectItem>
                  <SelectItem value="xonxoff">XON/XOFF</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pos-timeout">Timeout پرداخت (میلی‌ثانیه)</Label>
              <Input
                id="pos-timeout"
                type="number"
                min={5000}
                max={300000}
                value={config.paymentTimeoutMs}
                onChange={(event) =>
                  updateConfig({ paymentTimeoutMs: Number(event.target.value) })
                }
                dir="ltr"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleSave} disabled={isBusy}>
              <Save className="ml-2 h-4 w-4" />
              ذخیره تنظیمات
            </Button>

            {isConnected ? (
              <Button
                variant="outline"
                onClick={handleDisconnect}
                disabled={isBusy}
              >
                <Unplug className="ml-2 h-4 w-4" />
                قطع ارتباط
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={handleConnect}
                disabled={isBusy || status?.state === 'connecting'}
              >
                <PlugZap className="ml-2 h-4 w-4" />
                اتصال
              </Button>
            )}

            <Button
              variant="ghost"
              onClick={async () => {
                const nextStatus = await posService.getStatus()
                if (nextStatus) setStatus(nextStatus)
              }}
            >
              <RefreshCw className="ml-2 h-4 w-4" />
              به‌روزرسانی وضعیت
            </Button>
          </div>

          <div className="grid gap-2 rounded-lg bg-secondary/50 p-3 text-[11px] md:grid-cols-2">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">پورت</span>
              <span className="font-mono" dir="ltr">
                {status?.port || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">مدل</span>
              <span>{status?.deviceLabel || selectedDevice?.label || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">RX / TX</span>
              <span className="font-mono" dir="ltr">
                {status?.rxBytes ?? 0} / {status?.txBytes ?? 0} bytes
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">خطا</span>
              <span className="text-destructive">{status?.error || '—'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            پایش داده خام سریال
          </CardTitle>
          <CardDescription>
            داده‌های RX و TX به‌صورت HEX و ASCII. داده‌های حساس کارت به‌صورت
            خودکار پنهان می‌شوند.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row">
            <Input
              value={txHex}
              onChange={(event) => setTxHex(event.target.value)}
              placeholder="مثال: 05 یا 02 30 30 30 31 03"
              dir="ltr"
              className="font-mono"
            />
            <Button onClick={handleSend} disabled={isBusy || !isConnected}>
              <Send className="ml-2 h-4 w-4" />
              ارسال TX
            </Button>
            <Button
              variant="outline"
              onClick={handleClearFrames}
              disabled={!frames.length}
            >
              <Trash2 className="ml-2 h-4 w-4" />
              پاک‌کردن
            </Button>
          </div>

          <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[10px] leading-5 text-amber-900">
            ارسال موفق داده به پورت سریال به معنای موفقیت پرداخت یا حتی دریافت
            پاسخ از کارتخوان نیست. نتیجه تراکنش فقط با پاسخ تأییدشده پروتکل
            مشخص می‌شود.
          </p>

          {config.useSimulator && isConnected && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-muted-foreground">
                تزریق داده شبیه‌سازی‌شده:
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleInject('06')}
              >
                ACK
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleInject('15')}
              >
                NAK
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleInject('02 53 49 4D 03')}
              >
                STX/ETX
              </Button>
              <Button
                size="sm"
                variant="outline"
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
                onClick={() =>
                  posService.simulatorError('خطای شبیه‌سازی‌شده برای تست مدیریت خطا')
                }
              >
                شبیه‌سازی خطا
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => posService.simulatorClearError()}
              >
                پاک‌کردن خطا
              </Button>
            </div>
          )}

          <div
            className="max-h-72 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-[10px] text-slate-100"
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
                      {new Date(frame.timestamp).toLocaleTimeString('fa-IR')}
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
                  <div className="break-all text-slate-300">{frame.ascii}</div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>پرداخت</CardTitle>
          <CardDescription>
            درخواست پرداخت فقط برای پروتکل‌های پیاده‌سازی‌شده و تأییدشده فعال
            می‌شود.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pos-amount">مبلغ</Label>
              <Input
                id="pos-amount"
                type="number"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pos-reference">شناسه مرجع</Label>
              <Input
                id="pos-reference"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="شماره فاکتور یا مرجع داخلی"
                dir="ltr"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={handleStartPayment}
              disabled={
                isBusy ||
                !isConnected ||
                !selectedProtocol?.paymentSupported
              }
            >
              <CreditCard className="ml-2 h-4 w-4" />
              شروع پرداخت
            </Button>

            {status?.activePayment && (
              <Button
                variant="outline"
                onClick={handleCancelPayment}
                disabled={isBusy}
              >
                لغو پرداخت
              </Button>
            )}
          </div>

          {!selectedProtocol?.paymentSupported && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[10px] leading-5 text-amber-900">
              پروتکل انتخاب‌شده تأیید نشده است. برای فعال‌کردن پرداخت، ابتدا
              مستندات پروتکل مدل کارتخوان را پیاده‌سازی و صحت آن را تأیید کنید.
            </p>
          )}

          {payment && (
            <div className="space-y-2 rounded-lg border p-3 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">وضعیت</span>
                <Badge variant={paymentBadgeVariant(payment)}>
                  {paymentStateLabels[payment.state]}
                </Badge>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">مبلغ</span>
                <span className="font-mono" dir="ltr">
                  {payment.amount.toLocaleString('en-US')} {payment.currency}
                </span>
              </div>
              {payment.reference && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">مرجع</span>
                  <span className="font-mono" dir="ltr">
                    {payment.reference}
                  </span>
                </div>
              )}
              {payment.traceNumber && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">شماره پیگیری</span>
                  <span className="font-mono" dir="ltr">
                    {payment.traceNumber}
                  </span>
                </div>
              )}
              {payment.maskedPan && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">کارت</span>
                  <span className="font-mono" dir="ltr">
                    {payment.maskedPan}
                  </span>
                </div>
              )}
              {payment.message && (
                <p className="text-[10px] leading-5 text-muted-foreground">
                  {payment.message}
                </p>
              )}
              {payment.duplicate && (
                <p className="text-[10px] text-amber-700">
                  این درخواست تکراری است و دوباره به کارتخوان ارسال نشده است.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
