import { useEffect, useState, version as reactVersion } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { settingsService } from '@/services/settings.service'
import { logger } from '@/utils/logger'
import { cn } from '@/libs/utils'
import { PosSettingsPanel } from './PosSettingsPanel'
import { SettingsField, SettingsSection, settingsInputClass } from './SettingsSection'
import {
    ArrowUpLeft,
    Atom,
    CreditCard,
    Cpu,
    Database,
    FileText,
    Globe,
    Loader2,
    MapPin,
    Monitor,
    Percent,
    Phone,
    Printer,
    ReceiptText,
    Save,
    Settings2,
    ShoppingBag,
    Store,
    Wallet,
} from 'lucide-react'

interface StoreSettings {
    store_name: string
    store_address: string
    store_phone: string
    receipt_header: string
    receipt_footer: string
    currency: string
    tax_rate: number
}

const appVersion = '1.0.0'

const detectElectronVersion = () =>
    navigator.userAgent.match(/Electron\/([\d.]+)/)?.[1] ?? '—'

const detectChromiumVersion = () => navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1] ?? '—'

const detectPlatform = () => {
    if (/Windows/i.test(navigator.userAgent)) return 'Windows'
    if (/Macintosh|Mac OS X/i.test(navigator.userAgent)) return 'macOS'
    if (/Linux/i.test(navigator.userAgent)) return 'Linux'
    return '—'
}

const settingsSections = [
    {
        value: 'store',
        label: 'فروشگاه',
        caption: 'هویت و اطلاعات مالی',
        icon: Store,
    },
    {
        value: 'receipt',
        label: 'رسید',
        caption: 'متن چاپ و پیش‌نمایش',
        icon: Printer,
    },
    {
        value: 'pos',
        label: 'کارتخوان',
        caption: 'اتصال و پروتکل سریال',
        icon: CreditCard,
    },
    {
        value: 'system',
        label: 'سیستم',
        caption: 'نسخه و دسترسی سریع',
        icon: Monitor,
    },
]

export function SettingsPage() {
    const navigate = useNavigate()
    const [settings, setSettings] = useState<StoreSettings>({
        store_name: '',
        store_address: '',
        store_phone: '',
        receipt_header: '',
        receipt_footer: '',
        currency: 'تومان',
        tax_rate: 0,
    })
    const [isLoading, setIsLoading] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        loadSettings()
    }, [])

    const loadSettings = async () => {
        setIsLoading(true)
        try {
            const data = await settingsService.getStoreSettings()
            if (data) {
                setSettings(data)
            }
        } catch (error) {
            logger.error('Failed to load settings', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleSave = async () => {
        setIsSaving(true)
        try {
            await settingsService.setStoreSettings(settings)
        } catch (error) {
            logger.error('Failed to save settings', error)
        } finally {
            setIsSaving(false)
        }
    }

    const handleChange = (field: keyof StoreSettings, value: string | number) => {
        setSettings((prev) => ({ ...prev, [field]: value }))
    }

    const infoItems = [
        { label: 'نسخه برنامه', value: appVersion, icon: Settings2 },
        { label: 'Electron', value: detectElectronVersion(), icon: Cpu },
        { label: 'Chromium', value: detectChromiumVersion(), icon: Globe },
        { label: 'React', value: reactVersion, icon: Atom },
        { label: 'سیستم‌عامل', value: detectPlatform(), icon: Monitor },
        { label: 'واحد پول', value: settings.currency || '—', icon: Wallet },
    ]

    const quickLinks = [
        {
            label: 'پشتیبان‌گیری',
            description: 'ایجاد و بازیابی نسخه پشتیبان',
            icon: Database,
            to: '/backup',
        },
        {
            label: 'گزارش پایان شیفت',
            description: 'مشاهده و چاپ گزارش فروش',
            icon: FileText,
            to: '/reports',
        },
        {
            label: 'مدیریت محصولات',
            description: 'ویرایش قیمت و موجودی کالاها',
            icon: ShoppingBag,
            to: '/products',
        },
    ]

    if (isLoading) {
        return (
            <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-xs text-muted-foreground">در حال بارگذاری تنظیمات...</p>
            </div>
        )
    }

    return (
        <div className="mx-auto w-full max-w-6xl space-y-4">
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
                                مدیریت اطلاعات فروشگاه، متن رسید، کارتخوان و اطلاعات سیستم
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

            <Tabs
                defaultValue="store"
                dir="rtl"
                className="grid items-start gap-4 lg:grid-cols-[250px_minmax(0,1fr)]"
            >
                <div className="space-y-3 lg:sticky lg:top-2">
                    <TabsList className="grid h-auto w-full grid-cols-2 gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-sm sm:grid-cols-4 lg:grid-cols-1">
                        {settingsSections.map(({ value, label, caption, icon: Icon }) => (
                            <TabsTrigger
                                key={value}
                                value={value}
                                className="group flex h-auto items-center justify-start gap-2.5 rounded-xl border border-transparent px-2.5 py-2.5 text-xs font-medium text-muted-foreground shadow-none transition-colors hover:bg-secondary/70 hover:text-foreground data-[state=active]:border-primary/15 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-none"
                            >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground">
                                    <Icon className="h-4 w-4" />
                                </span>
                                <span className="flex min-w-0 flex-col items-start">
                                    <span className="leading-5">{label}</span>
                                    <span className="hidden text-[10px] font-normal text-muted-foreground lg:block">
                                        {caption}
                                    </span>
                                </span>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    <div className="hidden rounded-2xl border border-dashed border-border bg-secondary/30 p-4 lg:block">
                        <p className="text-[11px] font-medium text-foreground">نکته</p>
                        <p className="mt-1 text-[10px] leading-5 text-muted-foreground">
                            تغییرات فروشگاه و رسید پس از ذخیره اعمال می‌شوند. تنظیمات
                            کارتخوان از تب خودش ذخیره می‌شود.
                        </p>
                    </div>
                </div>

                <div className="min-w-0">
                    <TabsContent value="store" className="mt-0 space-y-4">
                        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
                            <SettingsSection
                                icon={Store}
                                title="هویت فروشگاه"
                                description="این اطلاعات در رسیدها و گزارش‌های چاپی نمایش داده می‌شود"
                            >
                                <div className="space-y-4">
                                    <SettingsField
                                        label="نام فروشگاه"
                                        htmlFor="store_name"
                                        icon={Store}
                                    >
                                        <Input
                                            id="store_name"
                                            value={settings.store_name}
                                            onChange={(e) =>
                                                handleChange('store_name', e.target.value)
                                            }
                                            placeholder="مثال: ماهی جنوب"
                                            className={settingsInputClass}
                                        />
                                    </SettingsField>

                                    <SettingsField
                                        label="شماره تماس"
                                        htmlFor="store_phone"
                                        icon={Phone}
                                    >
                                        <Input
                                            id="store_phone"
                                            value={settings.store_phone}
                                            onChange={(e) =>
                                                handleChange('store_phone', e.target.value)
                                            }
                                            dir="ltr"
                                            placeholder="02100000000"
                                            className={cn(
                                                settingsInputClass,
                                                'text-left font-mono'
                                            )}
                                        />
                                    </SettingsField>

                                    <SettingsField
                                        label="آدرس"
                                        htmlFor="store_address"
                                        icon={MapPin}
                                    >
                                        <Textarea
                                            id="store_address"
                                            value={settings.store_address}
                                            onChange={(e) =>
                                                handleChange('store_address', e.target.value)
                                            }
                                            rows={3}
                                            placeholder="آدرس کامل فروشگاه"
                                            className={cn(
                                                settingsInputClass,
                                                'min-h-[96px] resize-none py-2.5 leading-6'
                                            )}
                                        />
                                    </SettingsField>
                                </div>
                            </SettingsSection>

                            <div className="space-y-4">
                                <SettingsSection
                                    icon={Wallet}
                                    title="تنظیمات مالی"
                                    description="واحد پول و نرخ مالیات پیش‌فرض فاکتورها"
                                >
                                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                                        <SettingsField
                                            label="واحد پول"
                                            htmlFor="currency"
                                            hint="مثال: تومان"
                                        >
                                            <Input
                                                id="currency"
                                                value={settings.currency}
                                                onChange={(e) =>
                                                    handleChange('currency', e.target.value)
                                                }
                                                className={settingsInputClass}
                                            />
                                        </SettingsField>

                                        <SettingsField
                                            label="نرخ مالیات"
                                            htmlFor="tax_rate"
                                            hint="درصد"
                                        >
                                            <div className="relative">
                                                <Input
                                                    id="tax_rate"
                                                    type="number"
                                                    min={0}
                                                    max={100}
                                                    value={settings.tax_rate}
                                                    onChange={(e) =>
                                                        handleChange(
                                                            'tax_rate',
                                                            Number(e.target.value)
                                                        )
                                                    }
                                                    dir="ltr"
                                                    className={cn(
                                                        settingsInputClass,
                                                        'pl-9 text-left font-mono'
                                                    )}
                                                />
                                                <Percent className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                                            </div>
                                        </SettingsField>
                                    </div>
                                </SettingsSection>

                                <section className="overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-card p-5 shadow-sm">
                                    <div className="flex items-center justify-between gap-2">
                                        <h2 className="text-sm font-bold">خلاصه پیکربندی</h2>
                                        <Badge
                                            variant="outline"
                                            className="border-primary/20 bg-card/70 text-[10px] text-primary"
                                        >
                                            پیش‌نمایش
                                        </Badge>
                                    </div>
                                    <dl className="mt-4 space-y-2.5 text-[11px]">
                                        <div className="flex items-center justify-between gap-3">
                                            <dt className="text-muted-foreground">نام فروشگاه</dt>
                                            <dd className="truncate font-medium">
                                                {settings.store_name || 'تنظیم نشده'}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-3">
                                            <dt className="text-muted-foreground">واحد پول</dt>
                                            <dd className="font-medium">
                                                {settings.currency || '—'}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-3">
                                            <dt className="text-muted-foreground">نرخ مالیات</dt>
                                            <dd className="font-mono">
                                                {settings.tax_rate.toLocaleString('fa-IR')}٪
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-3">
                                            <dt className="text-muted-foreground">شماره تماس</dt>
                                            <dd className="font-mono" dir="ltr">
                                                {settings.store_phone || '—'}
                                            </dd>
                                        </div>
                                    </dl>
                                </section>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="receipt" className="mt-0">
                        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
                            <SettingsSection
                                icon={Printer}
                                title="متن رسید"
                                description="متن بالای رسید پس از اطلاعات فروشگاه و متن پایین در انتهای فاکتور چاپ می‌شود"
                            >
                                <div className="space-y-4">
                                    <SettingsField
                                        label="متن بالای رسید"
                                        htmlFor="receipt_header"
                                        hint={`${settings.receipt_header.length} کاراکتر`}
                                    >
                                        <Textarea
                                            id="receipt_header"
                                            value={settings.receipt_header}
                                            onChange={(e) =>
                                                handleChange('receipt_header', e.target.value)
                                            }
                                            rows={4}
                                            placeholder="مثال: از خرید شما متشکریم"
                                            className={cn(
                                                settingsInputClass,
                                                'min-h-[110px] resize-none py-2.5 leading-6'
                                            )}
                                        />
                                    </SettingsField>

                                    <SettingsField
                                        label="متن پایین رسید"
                                        htmlFor="receipt_footer"
                                        hint={`${settings.receipt_footer.length} کاراکتر`}
                                    >
                                        <Textarea
                                            id="receipt_footer"
                                            value={settings.receipt_footer}
                                            onChange={(e) =>
                                                handleChange('receipt_footer', e.target.value)
                                            }
                                            rows={4}
                                            placeholder="مثال: کالای فروخته شده پس گرفته نمی‌شود"
                                            className={cn(
                                                settingsInputClass,
                                                'min-h-[110px] resize-none py-2.5 leading-6'
                                            )}
                                        />
                                    </SettingsField>
                                </div>
                            </SettingsSection>

                            <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                <div className="mb-3 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-xs font-bold">
                                        <ReceiptText className="h-4 w-4 text-primary" />
                                        پیش‌نمایش رسید
                                    </div>
                                    <Badge variant="secondary" className="text-[10px]">
                                        نمونه
                                    </Badge>
                                </div>
                                <div className="rounded-xl border border-dashed border-border bg-secondary/20 px-4 py-5 text-center">
                                    <p className="text-sm font-bold">
                                        {settings.store_name || 'نام فروشگاه'}
                                    </p>
                                    {settings.store_phone && (
                                        <p
                                            className="mt-1 font-mono text-[10px] text-muted-foreground"
                                            dir="ltr"
                                        >
                                            {settings.store_phone}
                                        </p>
                                    )}
                                    {settings.store_address && (
                                        <p className="mt-1 text-[10px] leading-5 text-muted-foreground">
                                            {settings.store_address}
                                        </p>
                                    )}
                                    <div className="my-3 border-t border-dashed border-border" />
                                    {settings.receipt_header && (
                                        <p className="text-[10px] leading-5 text-muted-foreground">
                                            {settings.receipt_header}
                                        </p>
                                    )}
                                    <div className="mt-3 space-y-1.5 text-[10px]">
                                        <div className="flex justify-between">
                                            <span>ماهی قزل‌آلا × 1</span>
                                            <span className="font-mono">450,000</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span>میگو × 0.5</span>
                                            <span className="font-mono">600,000</span>
                                        </div>
                                    </div>
                                    <div className="my-3 border-t border-dashed border-border" />
                                    <div className="flex justify-between text-xs font-bold">
                                        <span>جمع کل</span>
                                        <span className="font-mono">
                                            1,050,000 {settings.currency}
                                        </span>
                                    </div>
                                    <p className="mt-4 text-[10px] leading-5 text-muted-foreground">
                                        {settings.receipt_footer ||
                                            'متن پایین رسید اینجا نمایش داده می‌شود.'}
                                    </p>
                                </div>
                            </section>
                        </div>
                    </TabsContent>

                    <TabsContent value="pos" className="mt-0">
                        <PosSettingsPanel />
                    </TabsContent>

                    <TabsContent value="system" className="mt-0 space-y-4">
                        <div className="grid gap-4 lg:grid-cols-2">
                            <SettingsSection
                                icon={Monitor}
                                title="اطلاعات برنامه"
                                description="نسخه اجزای اصلی در زمان اجرا"
                            >
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {infoItems.map(({ label, value, icon: Icon }) => (
                                        <div
                                            key={label}
                                            className="rounded-xl border border-border bg-secondary/30 px-3 py-2.5"
                                        >
                                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                                <Icon className="h-3 w-3" />
                                                {label}
                                            </div>
                                            <p
                                                className="mt-1 font-mono text-xs font-semibold"
                                                dir="ltr"
                                            >
                                                {value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </SettingsSection>

                            <SettingsSection
                                icon={ArrowUpLeft}
                                title="دسترسی سریع"
                                description="بخش‌های مرتبط با پیکربندی و نگهداری سیستم"
                            >
                                <div className="space-y-2">
                                    {quickLinks.map((link) => {
                                        const Icon = link.icon
                                        return (
                                            <button
                                                key={link.to}
                                                type="button"
                                                onClick={() => navigate(link.to)}
                                                className="group flex w-full items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5 text-right transition-colors hover:border-primary/25 hover:bg-primary/5"
                                            >
                                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                                                    <Icon className="h-4 w-4" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-[11px] font-medium">
                                                        {link.label}
                                                    </span>
                                                    <span className="mt-0.5 block text-[10px] text-muted-foreground">
                                                        {link.description}
                                                    </span>
                                                </span>
                                                <ArrowUpLeft className="h-3.5 w-3.5 text-muted-foreground" />
                                            </button>
                                        )
                                    })}
                                </div>
                            </SettingsSection>
                        </div>
                        <div className="rounded-2xl border border-dashed border-border bg-secondary/30 px-4 py-3 text-[10px] leading-5 text-muted-foreground">
                            تنظیمات در پایگاه‌داده محلی برنامه ذخیره می‌شود. برای انتقال یا
                            نگهداری بلندمدت داده‌ها از بخش پشتیبان‌گیری استفاده کنید.
                        </div>
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    )
}
