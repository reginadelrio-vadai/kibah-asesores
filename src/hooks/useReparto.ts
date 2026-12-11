'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import { UNIDADES_SEARCH_DEBOUNCE_MS } from '@/lib/utils/constants'
import type { RepartoFila } from '@/types/finanzas'

interface Resp {
  data: RepartoFila[]
  pagination: { next_cursor: string | null; has_more: boolean }
}

/** Tabla de reparto: búsqueda con debounce y "cargar más" por cursor. */
export function useReparto(q: string) {
  const [filas, setFilas] = useState<RepartoFila[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    const t = setTimeout(() => {
      setLoading(true)
      apiFetch<Resp>(`/api/reparto?q=${encodeURIComponent(q)}`)
        .then((r) => { if (vivo) { setFilas(r.data); setCursor(r.pagination.next_cursor); setError(null) } })
        .catch((e: Error) => { if (vivo) setError(e.message) })
        .finally(() => { if (vivo) setLoading(false) })
    }, UNIDADES_SEARCH_DEBOUNCE_MS)
    return () => { vivo = false; clearTimeout(t) }
  }, [q])

  const mas = useCallback(async () => {
    if (!cursor) return
    setLoadingMore(true)
    try {
      const r = await apiFetch<Resp>(`/api/reparto?q=${encodeURIComponent(q)}&cursor=${cursor}`)
      setFilas((p) => [...p, ...r.data])
      setCursor(r.pagination.next_cursor)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar')
    } finally {
      setLoadingMore(false)
    }
  }, [cursor, q])

  /** Reemplaza una fila después de guardarla. */
  const actualizar = useCallback((fila: RepartoFila) => {
    setFilas((p) => p.map((f) => (f.desarrollo_id === fila.desarrollo_id ? fila : f)))
  }, [])

  return { filas, loading, loadingMore, error, hasMore: !!cursor, mas, actualizar }
}
