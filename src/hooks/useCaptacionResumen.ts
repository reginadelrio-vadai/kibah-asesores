'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import type { CaptacionActividad, CaptacionResumen } from '@/types/captacion'

interface ActividadPage { data: CaptacionActividad[]; nextCursor: string | null }
interface Resp { resumen: CaptacionResumen; actividad: ActividadPage }

/** Indicadores de arriba de Captación + historial de Actividad Whaapy. */
export function useCaptacionResumen(asesor: string, version: number) {
  const [resumen, setResumen] = useState<CaptacionResumen | null>(null)
  const [actividad, setActividad] = useState<CaptacionActividad[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const base = asesor ? `/api/captaciones/resumen?asesor=${encodeURIComponent(asesor)}` : '/api/captaciones/resumen'

  useEffect(() => {
    let vivo = true
    apiFetch<Resp>(base)
      .then((r) => {
        if (!vivo) return
        setResumen(r.resumen)
        setActividad(r.actividad.data)
        setCursor(r.actividad.nextCursor)
        setError(null)
      })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [base, version])

  const masActividad = useCallback(async () => {
    if (!cursor) return
    try {
      const sep = base.includes('?') ? '&' : '?'
      const r = await apiFetch<{ actividad: ActividadPage }>(`${base}${sep}cursor=${encodeURIComponent(cursor)}`)
      setActividad((p) => [...p, ...r.actividad.data])
      setCursor(r.actividad.nextCursor)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar más actividad')
    }
  }, [base, cursor])

  return { resumen, actividad, hasMoreActividad: !!cursor, masActividad, error }
}
