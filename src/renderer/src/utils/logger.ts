
export const logger = {
    info: (message: string, data?: any) => {
        console.log(`%c[INFO] ${message}`, 'color: #3b82f6', data || '')
    },
    warn: (message: string, data?: any) => {
        console.warn(`%c[WARN] ${message}`, 'color: #f59e0b', data || '')
    },
    error: (message: string, error?: any) => {
        console.error(`%c[ERROR] ${message}`, 'color: #ef4444', error || '')
        // window.api.logger.save(message, error)
    },
    success: (message: string, data?: any) => {
        console.log(`%c[SUCCESS] ${message}`, 'color: #22c55e', data || '')
    }
}