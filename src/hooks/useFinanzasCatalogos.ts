'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import type { FinanzasCatalogos } from '@/types/finanzas'

/** Personas (asesor / captador) y directores para los formularios de Finanzas. */
export function useFinanzasCatalogos() {
  const [catalogos, setCatalogos] = useState<FinanzasCatalogos | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    apiFetch<{ data: FinanzasCatalogos }>('/api/finanzas/catalogos')
      .then((r) => { if (vivo) setCatalogos(r.data) })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [])

  return { catalogos, error }
}
