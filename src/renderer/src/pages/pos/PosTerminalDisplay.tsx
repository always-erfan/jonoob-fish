import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { usePosStore } from '@/stores/posStore'
import { posService } from '@/services/pos.service'
import { CreditCard, Wifi, WifiOff, PlugZap } from 'lucide-react'
import type { PosPaymentState, PosProtocolSupport } from 'src/shared/types'

const supportLabels: Record<PosProtocolSupport, string> = {
  validated: 'تأییدشده',
  experimental: 'آزمایشی',
  'reference-only': 'فقط مرجع',
  unavailable: 'پیاده‌سازی‌نشده'
}

const paymentLabels: Record<PosPaymentState, string> = {
  preparing: 'آماده‌سازی پرداخت',
  awaiting_card: 'انتظار برای کارت',
  processing: 'در حال پردازش',
  approved: 'پرداخت موفق',
  declined: 'پرداخت ناموفق',
  cancelled: 'پرداخت لغوشده',
  timeout: 'پایان زمان انتظار',
  failed: 'خطای پرداخت',
  unknown: 'وضعیت نامشخص'
}

export function PosTerminalDisplay() {
  const {
    isConnected,
    connectionState,
    error,
    deviceLabel,
    protocolLabel,
    protocolSupport,
    paymentSupported,
    activePayment,
    lastPayment
  } = usePosStore()
  const [isBusy, setIsBusy] = useState(false)

  const payment = activePayment ?? lastPayment

  const handleToggleConnection = async () => {
    setIsBusy(true)

    try {
      if (isConnected) {
        await posService.disconnect()
      } else {
        await posService.connect()
      }
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <Card className="shrink-0 overflow-hidden rounded-2xl border-border shadow-none">
      <CardContent className="space-y-3 p-3 md:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            <span className="font-medium">کارتخوان</span>
          </div>
          <div className="flex items-center gap-1">
            {isConnected ? (
              <>
                <Wifi className="h-4 w-4 text-green-500" />
                <span className="text-xs text-green-600">متصل</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-destructive" />
                <span className="text-xs text-destructive">
                  {connectionState === 'connecting'
                    ? 'در حال اتصال...'
                    : 'قطع'}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">مدل</span>
            <span className="truncate font-medium">{deviceLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">پروتکل</span>
            <div className="flex items-center gap-1.5">
              <span className="font-medium">{protocolLabel || '—'}</span>
              {protocolLabel && (
                <Badge variant="outline" className="h-5 px-1.5 text-[9px]">
                  {supportLabels[protocolSupport]}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">پرداخت</span>
            <Badge
              variant={paymentSupported ? 'default' : 'secondary'}
              className="h-5 px-1.5 text-[9px]"
            >
              {paymentSupported ? 'فعال' : 'غیرفعال'}
            </Badge>
          </div>
        </div>

        {payment && (
          <div className="rounded-lg bg-secondary/60 px-2.5 py-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">وضعیت پرداخت</span>
              <span className="font-semibold">{paymentLabels[payment.state]}</span>
            </div>
            {payment.message && (
              <p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground">
                {payment.message}
              </p>
            )}
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-destructive/10 px-2.5 py-2 text-[10px] leading-5 text-destructive">
            {error}
          </p>
        )}

        <Button
          variant={isConnected ? 'outline' : 'default'}
          size="sm"
          className="h-8 w-full gap-1.5 text-xs"
          disabled={isBusy || connectionState === 'connecting'}
          onClick={handleToggleConnection}
        >
          <PlugZap className="h-3.5 w-3.5" />
          {isConnected ? 'قطع ارتباط کارتخوان' : 'اتصال به کارتخوان'}
        </Button>
      </CardContent>
    </Card>
  )
}
