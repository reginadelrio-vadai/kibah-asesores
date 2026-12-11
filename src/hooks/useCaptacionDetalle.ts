'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import type { CaptacionDetalle } from '@/types/captacion'

export function useCaptacionDetalle(id: string) {
  const [detalle, setDetalle] = useState<CaptacionDetalle | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const r = await apiFetch<{ data: CaptacionDetalle }>(`/api/captaciones/${id}`)
      setDetalle(r.data)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar la captación')
    }
  }, [id])

  useEffect(() => {
    let vivo = true
    apiFetch<{ data: CaptacionDetalle }>(`/api/captaciones/${id}`)
      .then((r) => { if (vivo) setDetalle(r.data) })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [id])

  /** PATCH de la captación y recarga; lanza Error si falla. */
  const guardar = useCallback(async (patch: Record<string, unknown>): Promise<void> => {
    await apiFetch(`/api/captaciones/${id}`, { method: 'PATCH', body: jsonBody(patch) })
    await reload()
  }, [id, reload])

  return { detalle, error, reload, guardar }
}
