'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import type { LeadEtapa } from '@/types/leads'

export interface LeadsCatalogos {
  etapas: LeadEtapa[]
  asesores: { id: string; nombre: string }[]
  isAdmin: boolean
  userId: string
  whaapy: boolean
}

/** Etapas, asesores y rol del usuario para Leads y Mi Día. */
export function useLeadsCatalogos() {
  const [data, setData] = useState<LeadsCatalogos | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    apiFetch<LeadsCatalogos>('/api/leads/catalogos')
      .then((d) => { if (vivo) setData(d) })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [])

  return { catalogos: data, error }
}
