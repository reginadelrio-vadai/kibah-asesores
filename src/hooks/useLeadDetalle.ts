'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import type { LeadDetalle } from '@/types/leads'

export function useLeadDetalle(leadId: string) {
  const [detalle, setDetalle] = useState<LeadDetalle | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const r = await apiFetch<{ data: LeadDetalle }>(`/api/leads/${leadId}`)
      setDetalle(r.data)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el lead')
    }
  }, [leadId])

  useEffect(() => {
    let vivo = true
    apiFetch<{ data: LeadDetalle }>(`/api/leads/${leadId}`)
      .then((r) => { if (vivo) setDetalle(r.data) })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [leadId])

  return { detalle, error, reload, setDetalle }
}
