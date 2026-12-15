import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { settingsService } from '@/services/settings.service'
import { logger } from '@/utils/logger'
import { PosSettingsPanel } from './PosSettingsPanel'
import { Store, Printer, Database, Save, CreditCard } from 'lucide-react'


interface StoreSettings {
    store_name: string
    store_address: string
    store_phone: string
    receipt_header: string
    receipt_footer: string
    currency: string
    tax_rate: number
}

export function SettingsPage() {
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

    const handleChange = (field: keyof StoreSettings, value: any) => {
        setSettings((prev) => ({ ...prev, [field]: value }))
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <p className="text-muted-foreground">در حال بارگذاری تنظیمات...</p>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">تنظیمات</h1>
                    <p className="text-muted-foreground">پیکربندی فروشگاه و سیستم</p>
                </div>
                <Button onClick={handleSave} disabled={isSaving}>
                    <Save className="ml-2 h-4 w-4" />
                    {isSaving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}
                </Button>
            </div>

            <Tabs defaultValue="store" className="space-y-6">
                <TabsList>
                    <TabsTrigger value="store">
                        <Store className="ml-2 h-4 w-4" />
                        فروشگاه
                    </TabsTrigger>
                    <TabsTrigger value="receipt">
                        <Printer className="ml-2 h-4 w-4" />
                        رسید
                    </TabsTrigger>
                    <TabsTrigger value="pos">
                        <CreditCard className="ml-2 h-4 w-4" />
                        کارتخوان
                    </TabsTrigger>
                    <TabsTrigger value="system">
                        <Database className="ml-2 h-4 w-4" />
                        سیستم
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="store" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>اطلاعات فروشگاه</CardTitle>
                            <CardDescription>
                                این اطلاعات در رسیدها و گزارش‌ها نمایش داده می‌شود
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="store_name">نام فروشگاه</Label>
                                <Input
                                    id="store_name"
                                    value={settings.store_name}
                                    onChange={(e) => handleChange('store_name', e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="store_phone">شماره تماس</Label>
                                <Input
                                    id="store_phone"
                                    value={settings.store_phone}
                                    onChange={(e) => handleChange('store_phone', e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="store_address">آدرس</Label>
                                <Textarea
                                    id="store_address"
                                    value={settings.store_address}
                                    onChange={(e) => handleChange('store_address', e.target.value)}
                                    rows={3}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>تنظیمات مالی</CardTitle>
                            <CardDescription>واحد پول و نرخ مالیات</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="currency">واحد پول</Label>
                                    <Input
                                        id="currency"
                                        value={settings.currency}
                                        onChange={(e) => handleChange('currency', e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="tax_rate">نرخ مالیات (٪)</Label>
                                    <Input
                                        id="tax_rate"
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={settings.tax_rate}
                                        onChange={(e) => handleChange('tax_rate', Number(e.target.value))}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="receipt" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>تنظیمات رسید</CardTitle>
                            <CardDescription>
                                متن‌هایی که در بالا و پایین رسید چاپ می‌شوند
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="receipt_header">متن بالای رسید</Label>
                                <Textarea
                                    id="receipt_header"
                                    value={settings.receipt_header}
                                    onChange={(e) => handleChange('receipt_header', e.target.value)}
                                    rows={3}
                                    placeholder="مثال: از خرید شما متشکریم"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="receipt_footer">متن پایین رسید</Label>
                                <Textarea
                                    id="receipt_footer"
                                    value={settings.receipt_footer}
                                    onChange={(e) => handleChange('receipt_footer', e.target.value)}
                                    rows={3}
                                    placeholder="مثال: کالای فروخته شده پس گرفته نمی‌شود"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="pos" className="space-y-6">
                    <PosSettingsPanel />
                </TabsContent>

                <TabsContent value="system" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>اطلاعات سیستم</CardTitle>
                            <CardDescription>نسخه و اطلاعات فنی برنامه</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">نسخه برنامه:</span>
                                <span className="font-medium">1.0.0</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">نسخه Electron:</span>
                                <span className="font-medium">33.2.0</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">نسخه React:</span>
                                <span className="font-medium">18.3.1</span>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}