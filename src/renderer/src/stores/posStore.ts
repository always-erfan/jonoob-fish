import { create } from 'zustand'
import type {
  PosConnectionState,
  PosPaymentResult,
  PosProtocolId,
  PosProtocolSupport,
  PosSerialFrame,
  PosStatus
} from 'src/shared/types'

const FRAME_LIMIT = 200

interface PosState {
  isConnected: boolean
  connectionState: PosConnectionState
  error: string | null
  deviceModelId: string
  deviceLabel: string
  protocolId: PosProtocolId | null
  protocolLabel: string
  protocolSupport: PosProtocolSupport
  paymentSupported: boolean
  activePayment: PosPaymentResult | null
  lastPayment: PosPaymentResult | null
  frames: PosSerialFrame[]

  setStatus: (status: PosStatus) => void
  addFrame: (frame: PosSerialFrame) => void
  setPayment: (payment: PosPaymentResult) => void
  clearFrames: () => void
  reset: () => void
}

const initialState = {
  isConnected: false,
  connectionState: 'disconnected' as PosConnectionState,
  error: null,
  deviceModelId: '',
  deviceLabel: 'کارتخوان',
  protocolId: null,
  protocolLabel: '',
  protocolSupport: 'unavailable' as PosProtocolSupport,
  paymentSupported: false,
  activePayment: null,
  lastPayment: null,
  frames: [] as PosSerialFrame[]
}

export const usePosStore = create<PosState>((set) => ({
  ...initialState,

  setStatus: (status) => {
    set({
      isConnected: status.connected,
      connectionState: status.state,
      error: status.error,
      deviceModelId: status.deviceModelId,
      deviceLabel: status.deviceLabel,
      protocolId: status.protocolId,
      protocolLabel: status.protocolLabel,
      protocolSupport: status.protocolSupport,
      paymentSupported: status.paymentSupported,
      activePayment: status.activePayment,
      lastPayment: status.lastPayment
    })
  },

  addFrame: (frame) => {
    set((state) => {
      const frames = [...state.frames, frame]

      return {
        frames:
          frames.length > FRAME_LIMIT
            ? frames.slice(frames.length - FRAME_LIMIT)
            : frames
      }
    })
  },

  setPayment: (payment) => {
    set((state) => ({
      activePayment: payment.completedAt === null ? payment : null,
      lastPayment:
        payment.completedAt !== null ? payment : state.lastPayment
    }))
  },

  clearFrames: () => set({ frames: [] }),

  reset: () => set({ ...initialState })
}))
