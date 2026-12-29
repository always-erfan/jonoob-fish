import { useState } from 'react'
import { checkService } from '@/services/check.service'
import type { Check } from 'src/shared/types'
import type { PendingAction } from '../checkUtils'

async function runCheckAction(action: PendingAction, id: number): Promise<boolean> {
    if (action === 'clear') {
        return Boolean(await checkService.clear(id))
    }
    if (action === 'bounce') {
        return checkService.markBounced(id)
    }
    if (action === 'pending') {
        return checkService.markPending(id)
    }
    return checkService.delete(id)
}

export function useCheckActions(reload: () => void) {
    const [actionCheck, setActionCheck] = useState<Check | null>(null)
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)

    const openAction = (check: Check, action: PendingAction) => {
        setActionCheck(check)
        setPendingAction(action)
    }

    const closeAction = () => {
        setActionCheck(null)
        setPendingAction(null)
    }

    const confirmAction = async () => {
        if (!actionCheck || !pendingAction) return
        const success = await runCheckAction(pendingAction, actionCheck.id!)
        if (success) reload()
        closeAction()
    }

    return {
        actionCheck,
        pendingAction,
        openAction,
        closeAction,
        confirmAction,
    }
}
