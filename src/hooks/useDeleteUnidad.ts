'use client'

import { useCallback, useState } from 'react'
import type { ToastType } from '@/components/ui/Toast'

/** Lo mínimo para borrar una unidad y nombrarla en la confirmación. */
export interface UnidadBorrable {
  id: number
  unidad: string | null
}

interface UseDeleteUnidadOptions {
  onDeleted: () => void
  onToast: (message: string, type: ToastType) => void
}

/** Borrado de una unidad (hija) con confirmación previa. Usa la misma ruta que Propiedades. */
export function useDeleteUnidad({ onDeleted, onToast }: UseDeleteUnidadOptions) {
  const [target, setTarget] = useState<UnidadBorrable | null>(null)
  const [loading, setLoading] = useState(false)

  const request = useCallback((u: UnidadBorrable) => setTarget({ id: u.id, unidad: u.unidad }), [])
  const cancel = useCallback(() => setTarget(null), [])

  const confirm = useCallback(async () => {
    if (!target) return
    setLoading(true)
    try {
      const res = await fetch(`/api/properties/${target.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        onToast(body.error || 'Error al eliminar la unidad', 'error')
        return
      }
      onToast('Unidad eliminada', 'success')
      setTarget(null)
      onDeleted()
    } catch {
      onToast('Error de conexión', 'error')
    } finally {
      setLoading(false)
    }
  }, [target, onDeleted, onToast])

  return { target, loading, request, cancel, confirm }
}
