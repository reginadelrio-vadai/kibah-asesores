'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import type { CaptacionColumna, CaptacionListItem } from '@/types/captacion'

export type CaptacionVista = 'kanban' | 'lista'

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

/** Tablero de captaciones: kanban por grupo de pasos o lista paginada por cursor. */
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
        if (vista === 'kanban') {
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
    const r = await apiFetch<ListaResp>(`/api/captaciones?${qs(filtros, 'lista', { cursor })}`)
    setLista((p) => [...p, ...r.data])
    setCursor(r.pagination.next_cursor)
  }, [cursor, filtros])

  const masColumna = useCallback(async (colId: string) => {
    const col = columnas.find((c) => c.id === colId)
    if (!col?.nextCursor) return
    const r = await apiFetch<ListaResp>(`/api/captaciones?${qs(filtros, 'lista', { cursor: col.nextCursor, columna: colId })}`)
    setColumnas((cols) => cols.map((c) => (c.id === colId ? { ...c, captaciones: [...c.captaciones, ...r.data], nextCursor: r.pagination.next_cursor } : c)))
  }, [columnas, filtros])

  return { columnas, lista, total, hasMoreLista: !!cursor, loading, error, reload, masLista, masColumna }
}
