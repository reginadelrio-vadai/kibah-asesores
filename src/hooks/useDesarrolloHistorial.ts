'use client'

import { useCallback, useEffect, useState } from 'react'
import type { HistorialEntrada } from '@/types/historial'
import { HISTORIAL_PER_PAGE } from '@/lib/utils/constants'

interface HistorialResponse {
  data: HistorialEntrada[]
  pagination: { next_cursor: string | null; has_more: boolean }
}

async function fetchPage(desarrolloId: number, cursor: string | null, signal?: AbortSignal): Promise<HistorialResponse> {
  const params = new URLSearchParams({ per_page: String(HISTORIAL_PER_PAGE) })
  if (cursor) params.set('cursor', cursor)
  const res = await fetch(`/api/desarrollos/${desarrolloId}/historial?${params.toString()}`, { signal })
  const json = (await res.json().catch(() => ({}))) as Partial<HistorialResponse> & { error?: string }
  if (!res.ok || !json.data || !json.pagination) throw new Error(json.error ?? 'Error al cargar el historial')
  return { data: json.data, pagination: json.pagination }
}

/**
 * Historial de cambios de las unidades de un desarrollo, paginado por cursor.
 * No pide nada hasta que `enabled` sea true (la sección empieza cerrada). `version` fuerza recarga.
 */
export function useDesarrolloHistorial(desarrolloId: number, enabled: boolean, version: number) {
  const [entradas, setEntradas] = useState<HistorialEntrada[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cursor, setCursor] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    // Los estados se actualizan en callbacks de la petición, no en el cuerpo del efecto.
    Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(null)
        return fetchPage(desarrolloId, null, controller.signal)
      })
      .then((json) => {
        setEntradas(json.data)
        setCursor(json.pagination.next_cursor)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Error desconocido')
        setLoading(false)
      })
    return () => controller.abort()
  }, [desarrolloId, enabled, version, reloadKey])

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return
    setLoadingMore(true)
    try {
      const json = await fetchPage(desarrolloId, cursor)
      setEntradas((prev) => [...prev, ...json.data])
      setCursor(json.pagination.next_cursor)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setLoadingMore(false)
    }
  }, [cursor, loadingMore, desarrolloId])

  const retry = useCallback(() => setReloadKey((k) => k + 1), [])

  return { entradas, loading, loadingMore, error, hasMore: cursor !== null, loadMore, retry }
}
