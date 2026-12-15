'use client'

import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'

/** Al abrir la ficha de un lead, trae de Whaapy lo nuevo; si algo cambió llama a onCambios. */
export function useLeadWhaapyRefresh(leadId: string, activo: boolean, onCambios: () => void) {
  // Lead cuyo refresco ya terminó: mientras no sea el abierto, se muestra "Revisando Whaapy…".
  const [listo, setListo] = useState<string | null>(null)
  const cb = useRef(onCambios)
  useEffect(() => { cb.current = onCambios }, [onCambios])

  useEffect(() => {
    if (!activo) return
    let vivo = true
    apiFetch<{ data: { cambios: number } }>(`/api/leads/${leadId}/whaapy-refresh`, { method: 'POST' })
      .then((r) => { if (vivo && r.data.cambios > 0) cb.current() })
      .catch(() => { /* la ficha sigue con lo que hay en el CRM */ })
      .finally(() => { if (vivo) setListo(leadId) })
    return () => { vivo = false }
  }, [leadId, activo])

  return activo && listo !== leadId
}
