import { useState, useEffect, useCallback } from 'react'
import { posService } from '@/services/pos.service'
import { usePosStore } from '@/stores/posStore'
import type { PosPaymentRequest } from 'src/shared/types'

export function usePos(autoConnect: boolean = false) {
  const isConnected = usePosStore((state) => state.isConnected)
  const connectionState = usePosStore((state) => state.connectionState)
  const error = usePosStore((state) => state.error)
  const deviceModelId = usePosStore((state) => state.deviceModelId)
  const deviceLabel = usePosStore((state) => state.deviceLabel)
  const protocolId = usePosStore((state) => state.protocolId)
  const protocolLabel = usePosStore((state) => state.protocolLabel)
  const protocolSupport = usePosStore((state) => state.protocolSupport)
  const paymentSupported = usePosStore((state) => state.paymentSupported)
  const activePayment = usePosStore((state) => state.activePayment)
  const lastPayment = usePosStore((state) => state.lastPayment)

  const [isConnecting, setIsConnecting] = useState(false)

  const connect = useCallback(async () => {
    setIsConnecting(true)

    try {
      return await posService.connect()
    } catch {
      return false
    } finally {
      setIsConnecting(false)
    }
  }, [])

  const disconnect = useCallback(async () => {
    try {
      return await posService.disconnect()
    } catch {
      return false
    }
  }, [])

  const refreshStatus = useCallback(async () => {
    const status = await posService.getStatus()

    if (status) {
      usePosStore.getState().setStatus(status)
    }
  }, [])

  const sendRaw = useCallback(async (hex: string) => {
    return await posService.sendRaw(hex)
  }, [])

  const startPayment = useCallback(async (request: PosPaymentRequest) => {
    const result = await posService.startPayment(request)

    if (result) {
      usePosStore.getState().setPayment(result)
    }

    return result
  }, [])

  const cancelPayment = useCallback(async () => {
    return await posService.cancelPayment()
  }, [])

  useEffect(() => {
    posService.onFrame((frame) => {
      usePosStore.getState().addFrame(frame)
    })

    posService.onStatusChange((status) => {
      usePosStore.getState().setStatus(status)
    })

    posService.onPaymentChange((payment) => {
      usePosStore.getState().setPayment(payment)
    })

    refreshStatus()

    if (autoConnect) {
      connect()
    }

    return () => {
      posService.removeAllListeners()
    }
  }, [autoConnect, connect, refreshStatus])

  return {
    isConnected,
    connectionState,
    error,
    deviceModelId,
    deviceLabel,
    protocolId,
    protocolLabel,
    protocolSupport,
    paymentSupported,
    activePayment,
    lastPayment,
    isConnecting,
    connect,
    disconnect,
    refreshStatus,
    sendRaw,
    startPayment,
    cancelPayment
  }
}
