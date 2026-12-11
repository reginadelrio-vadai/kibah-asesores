'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import { UNIDADES_SEARCH_DEBOUNCE_MS } from '@/lib/utils/constants'
import type { FinanzasResumen, OperacionConNombres } from '@/types/finanzas'

interface Resp {
  data: OperacionConNombres[]
  pagination: { next_cursor: string | null; has_more: boolean }
}

/** Operaciones paginadas por cursor + KPIs; `reload` vuelve a pedir ambos. */
export function useFinanzasOperaciones(estatus: string, q: string) {
  const [ops, setOps] = useState<OperacionConNombres[]>([])
  const [resumen, setResumen] = useState<FinanzasResumen | null>(null)
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const qs = `estatus=${encodeURIComponent(estatus)}&q=${encodeURIComponent(q)}`

  useEffect(() => {
    let vivo = true
    const t = setTimeout(() => {
      Promise.all([apiFetch<Resp>(`/api/finanzas/operaciones?${qs}`), apiFetch<{ data: FinanzasResumen }>('/api/finanzas/resumen')])
        .then(([r, k]) => { if (vivo) { setOps(r.data); setCursor(r.pagination.next_cursor); setResumen(k.data); setError(null) } })
        .catch((e: Error) => { if (vivo) setError(e.message) })
        .finally(() => { if (vivo) setLoading(false) })
    }, UNIDADES_SEARCH_DEBOUNCE_MS)
    return () => { vivo = false; clearTimeout(t) }
  }, [qs, version])

  const mas = useCallback(async () => {
    if (!cursor) return
    setLoadingMore(true)
    try {
      const r = await apiFetch<Resp>(`/api/finanzas/operaciones?${qs}&cursor=${cursor}`)
      setOps((p) => [...p, ...r.data])
      setCursor(r.pagination.next_cursor)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar')
    } finally {
      setLoadingMore(false)
    }
  }, [cursor, qs])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return { ops, resumen, loading, loadingMore, error, hasMore: !!cursor, mas, reload }
}
