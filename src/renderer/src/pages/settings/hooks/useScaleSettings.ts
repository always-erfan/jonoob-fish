import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { scaleService } from '@/services/scale.service'
import { logger } from '@/utils/logger'
import type { ScaleConfig, ScalePortInfo } from 'src/shared/types'
import { DEFAULT_SETTINGS, isValidBaudRate, normalizePort } from '../helpers'

export function useScaleSettings() {
    const [settings, setSettings] = useState<ScaleConfig>(DEFAULT_SETTINGS)
    const [availablePorts, setAvailablePorts] = useState<ScalePortInfo[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isLoadingPorts, setIsLoadingPorts] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const loadSettings = useCallback(async () => {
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
    }, [])

    const loadPorts = useCallback(async () => {
        setIsLoadingPorts(true)
        try {
            setAvailablePorts(await scaleService.listPorts())
        } catch (error) {
            logger.error('Failed to load serial ports', error)
        } finally {
            setIsLoadingPorts(false)
        }
    }, [])

    useEffect(() => {
        void loadSettings()
        void loadPorts()
    }, [loadSettings, loadPorts])

    const handleChange = useCallback(
        <K extends keyof ScaleConfig>(field: K, value: ScaleConfig[K]) => {
            setSettings((prev) => ({ ...prev, [field]: value }))
        },
        []
    )

    const handleSave = useCallback(async () => {
        if (!isValidBaudRate(settings.baudRate)) {
            toast.error('نرخ انتقال (Baud Rate) معتبر نیست')
            return
        }

        setIsSaving(true)
        try {
            const result = await scaleService.setConfig({
                ...settings,
                port: normalizePort(settings.port),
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
    }, [settings])

    const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), [])

    return {
        settings,
        availablePorts,
        isLoading,
        isLoadingPorts,
        isSaving,
        loadPorts,
        handleChange,
        handleSave,
        resetSettings,
    }
}
