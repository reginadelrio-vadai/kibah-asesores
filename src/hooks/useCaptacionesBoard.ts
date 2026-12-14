'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import type { CaptacionColumna, CaptacionListItem } from '@/types/captacion'

export type CaptacionVista = 'pipeline' | 'lista'

export interface CaptacionFiltrosState {
  q: string
  estatus: string
  asesor: string
}

function qs(f: CaptacionFiltrosState, vista: CaptacionVista, extra: Record<string, string> = {}): string {
  const p = new URLSearchParams({ vista, ...extra })
  if (f.q.trim()) p.set('q', f.q.trim())
  if (f.estatus) p.set('estatus', f.estatus)
  if (f.asesor) p.set('asesor', f.asesor)
  return p.toString()
}

interface ListaResp { data: CaptacionListItem[]; total: number; pagination: { next_cursor: string | null } }

/** Pipeline de captación por etapa o lista paginada por cursor. */
export function useCaptacionesBoard(filtros: CaptacionFiltrosState, vista: CaptacionVista) {
  const [columnas, setColumnas] = useState<CaptacionColumna[]>([])
  const [lista, setLista] = useState<CaptacionListItem[]>([])
  const [total, setTotal] = useState(0)
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const query = qs(filtros, vista)

  useEffect(() => {
    let vivo = true
    const run = async () => {
      try {
        if (vista === 'pipeline') {
          const r = await apiFetch<{ columnas: CaptacionColumna[] }>(`/api/captaciones?${query}`)
          if (vivo) setColumnas(r.columnas)
        } else {
          const r = await apiFetch<ListaResp>(`/api/captaciones?${query}`)
          if (vivo) { setLista(r.data); setTotal(r.total); setCursor(r.pagination.next_cursor) }
        }
        if (vivo) setError(null)
      } catch (e) {
        if (vivo) setError(e instanceof Error ? e.message : 'No se pudieron cargar las captaciones')
      } finally {
        if (vivo) setLoading(false)
      }
    }
    const t = setTimeout(run, 250)
    return () => { vivo = false; clearTimeout(t) }
  }, [query, vista, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  const masLista = useCallback(async () => {
    if (!cursor) return
    try {
      const r = await apiFetch<ListaResp>(`/api/captaciones?${qs(filtros, 'lista', { cursor })}`)
      setLista((p) => [...p, ...r.data])
      setCursor(r.pagination.next_cursor)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar más captaciones')
    }
  }, [cursor, filtros])

  const masColumna = useCallback(async (etapa: string) => {
    const col = columnas.find((c) => c.etapa === etapa)
    if (!col?.nextCursor) return
    try {
      const r = await apiFetch<ListaResp>(`/api/captaciones?${qs(filtros, 'lista', { cursor: col.nextCursor, etapa })}`)
      setColumnas((cols) => cols.map((c) => (c.etapa === etapa ? { ...c, captaciones: [...c.captaciones, ...r.data], nextCursor: r.pagination.next_cursor } : c)))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar más captaciones')
    }
  }, [columnas, filtros])

  /** Mueve la tarjeta de columna al instante y guarda; si falla, recarga. */
  const mover = useCallback(async (id: string, etapa: string): Promise<boolean> => {
    const origen = columnas.find((c) => c.captaciones.some((x) => x.id === id))
    const item = origen?.captaciones.find((x) => x.id === id)
    if (!origen || !item || origen.etapa === etapa) return false
    setColumnas((cols) => cols.map((c) => {
      if (c.etapa === origen.etapa) return { ...c, captaciones: c.captaciones.filter((x) => x.id !== id), total: c.total - 1 }
      if (c.etapa === etapa) return { ...c, captaciones: [{ ...item, etapa }, ...c.captaciones], total: c.total + 1 }
      return c
    }))
    try {
      await apiFetch(`/api/captaciones/${id}`, { method: 'PATCH', body: jsonBody({ etapa }) })
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo mover la captación')
      reload()
      return false
    }
  }, [columnas, reload])

  return { columnas, lista, total, hasMoreLista: !!cursor, loading, error, reload, masLista, masColumna, mover }
}
