import { useState, useEffect, useCallback } from 'react'
import { scaleService } from '@/services/scale.service'
import { useScaleStore } from '@/stores/scaleStore'
import { logger } from '@/utils/logger'

export function useScale(autoConnect: boolean = true) {
    const { isConnected, weight, isStable, error } = useScaleStore()
    const [isConnecting, setIsConnecting] = useState(false)

    const connect = useCallback(async () => {
        setIsConnecting(true)
        try {
            const success = await scaleService.connect()
            if (success) {
                logger.success('Scale connected via useScale hook')
            }
            return success
        } catch (err) {
            logger.error('Failed to connect scale', err)
            return false
        } finally {
            setIsConnecting(false)
        }
    }, [])

    const disconnect = useCallback(async () => {
        try {
            return await scaleService.disconnect()
        } catch (err) {
            logger.error('Failed to disconnect scale', err)
            return false
        }
    }, [])

    const setSimulatorWeight = useCallback(async (weight: number) => {
        await scaleService.simulatorSetWeight(weight)
    }, [])

    const simulateUnstable = useCallback(async () => {
        await scaleService.simulatorUnstable()
    }, [])

    // Auto-connect and setup listeners
    useEffect(() => {
        if (!autoConnect) return

        // Setup listeners
        scaleService.onWeightChange((data) => {
            useScaleStore.getState().setWeight(data.weight, data.stable)
        })

        scaleService.onStatusChange((status) => {
            useScaleStore.getState().setScaleStatus(status)
        })

        // Auto-connect
        connect()

        // Cleanup
        return () => {
            scaleService.removeAllListeners()
        }
    }, [autoConnect, connect])

    return {
        isConnected,
        weight,
        isStable,
        error,
        isConnecting,
        connect,
        disconnect,
        setSimulatorWeight,
        simulateUnstable,
    }
}