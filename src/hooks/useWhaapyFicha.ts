'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import type { WhaapyFichaPatch, WhaapyFichaRespuesta } from '@/types/whaapy-contacto'

/** Contacto de Whaapy de un lead o captación (`apiUrl` = .../whaapy-contacto). */
export function useWhaapyFicha(apiUrl: string) {
  const [res, setRes] = useState<WhaapyFichaRespuesta | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    apiFetch<WhaapyFichaRespuesta>(apiUrl)
      .then((r) => { if (vivo) { setRes(r); setError(null) } })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [apiUrl])

  const recargar = useCallback(async () => {
    try {
      setRes(await apiFetch<WhaapyFichaRespuesta>(apiUrl))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer Whaapy')
    }
  }, [apiUrl])

  /** Guarda en Whaapy; lanza Error si falla. */
  const guardar = useCallback(async (patch: WhaapyFichaPatch) => {
    setRes(await apiFetch<WhaapyFichaRespuesta>(apiUrl, { method: 'PATCH', body: jsonBody(patch) }))
  }, [apiUrl])

  return { res, error, recargar, guardar }
}
