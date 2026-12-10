'use client'

import { useCallback, useState } from 'react'
import { Toast, type ToastType } from '@/components/ui/Toast'

/** Toast con onClose estable (Toast reinicia su timer si onClose cambia). */
export function useToast() {
  const [toast, setToast] = useState<{ message: string; type: ToastType; key: number } | null>(null)
  const show = useCallback((message: string, type: ToastType = 'success') => {
    setToast({ message, type, key: Date.now() })
  }, [])
  const close = useCallback(() => setToast(null), [])
  const node = toast ? <Toast key={toast.key} message={toast.message} type={toast.type} onClose={close} /> : null
  return { show, node }
}
