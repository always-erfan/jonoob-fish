import { Scale } from 'lucide-react'
import { SettingsSection } from './SettingsSection'
import { SettingsHeader } from './components/SettingsHeader'
import { SettingsLoading } from './components/SettingsLoading'
import { SettingsSidebar } from './components/SettingsSidebar'
import { ScaleSettingsForm } from './components/ScaleSettingsForm'
import { useScaleSettings } from './hooks/useScaleSettings'

export function SettingsPage() {
    const scale = useScaleSettings()

    if (scale.isLoading) {
        return <SettingsLoading />
    }

    return (
        <div className="mx-auto w-full max-w-5xl space-y-4">
            <SettingsHeader isSaving={scale.isSaving} onSave={scale.handleSave} />
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                <SettingsSection
                    icon={Scale}
                    title="تنظیمات ترازو"
                    description="پورت سریال، نرخ انتقال داده و حالت اتصال ترازو را مشخص کنید"
                >
                    <ScaleSettingsForm
                        settings={scale.settings}
                        availablePorts={scale.availablePorts}
                        isLoadingPorts={scale.isLoadingPorts}
                        onChange={scale.handleChange}
                        onRefreshPorts={scale.loadPorts}
                    />
                </SettingsSection>
                <SettingsSidebar onReset={scale.resetSettings} />
            </div>
        </div>
    )
}
