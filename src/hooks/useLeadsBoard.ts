'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import { LEAD_ESTADOS } from '@/lib/utils/constants'
import type { KanbanColumna, LeadEstado, LeadListItem } from '@/types/leads'

export type LeadsVista = 'kanban' | 'lista'

export interface LeadsFiltrosState {
  q: string
  etapa: string
  asesor: string
  /** Rangos de fecha (YYYY-MM-DD): creación, última actividad del asesor y último mensaje del cliente. */
  creadoDesde: string
  creadoHasta: string
  actividadDesde: string
  actividadHasta: string
  mensajeDesde: string
  mensajeHasta: string
  chips: string[]
  /** Activos (sin abandonados), activos + abandonados o solo abandonados. */
  estado: LeadEstado
}

export const FILTROS_VACIOS: LeadsFiltrosState = {
  q: '',
  etapa: '',
  asesor: '',
  creadoDesde: '',
  creadoHasta: '',
  actividadDesde: '',
  actividadHasta: '',
  mensajeDesde: '',
  mensajeHasta: '',
  chips: [],
  estado: LEAD_ESTADOS.ACTIVOS,
}

function qs(f: LeadsFiltrosState, vista: LeadsVista, extra: Record<string, string> = {}): string {
  const p = new URLSearchParams({ vista, ...extra })
  if (f.q.trim()) p.set('q', f.q.trim())
  if (f.etapa) p.set('etapa', f.etapa)
  if (f.asesor) p.set('asesor', f.asesor)
  if (f.creadoDesde) p.set('creado_desde', f.creadoDesde)
  if (f.creadoHasta) p.set('creado_hasta', f.creadoHasta)
  if (f.actividadDesde) p.set('actividad_desde', f.actividadDesde)
  if (f.actividadHasta) p.set('actividad_hasta', f.actividadHasta)
  if (f.mensajeDesde) p.set('mensaje_desde', f.mensajeDesde)
  if (f.mensajeHasta) p.set('mensaje_hasta', f.mensajeHasta)
  if (f.chips.length) p.set('chips', f.chips.join(','))
  if (f.estado !== LEAD_ESTADOS.ACTIVOS) p.set('estado', f.estado)
  return p.toString()
}

interface ListaResp { data: LeadListItem[]; total: number; pagination: { next_cursor: string | null } }

/** Carga del tablero de leads (kanban por etapa o lista paginada) con los filtros. */
export function useLeadsBoard(filtros: LeadsFiltrosState, vista: LeadsVista) {
  const [columnas, setColumnas] = useState<KanbanColumna[]>([])
  const [lista, setLista] = useState<LeadListItem[]>([])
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
          const r = await apiFetch<{ columnas: KanbanColumna[] }>(`/api/leads?${query}`)
          if (vivo) setColumnas(r.columnas)
        } else {
          const r = await apiFetch<ListaResp>(`/api/leads?${query}`)
          if (vivo) { setLista(r.data); setTotal(r.total); setCursor(r.pagination.next_cursor) }
        }
        if (vivo) setError(null)
      } catch (e) {
        if (vivo) setError(e instanceof Error ? e.message : 'No se pudieron cargar los leads')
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
    const r = await apiFetch<ListaResp>(`/api/leads?${qs(filtros, 'lista', { cursor })}`)
    setLista((p) => [...p, ...r.data])
    setCursor(r.pagination.next_cursor)
  }, [cursor, filtros])

  const masColumna = useCallback(async (etapaId: string) => {
    const col = columnas.find((c) => c.etapa.id === etapaId)
    if (!col?.nextCursor) return
    const r = await apiFetch<ListaResp>(`/api/leads?${qs({ ...filtros, etapa: etapaId }, 'lista', { cursor: col.nextCursor })}`)
    setColumnas((cols) => cols.map((c) => (c.etapa.id === etapaId ? { ...c, leads: [...c.leads, ...r.data], nextCursor: r.pagination.next_cursor } : c)))
  }, [columnas, filtros])

  /** Mueve la tarjeta en pantalla antes de que responda el servidor. */
  const moverLocal = useCallback((leadId: string, etapaId: string) => {
    setColumnas((cols) => {
      const lead = cols.flatMap((c) => c.leads).find((l) => l.id === leadId)
      if (!lead || lead.etapa_id === etapaId) return cols
      const v = Number(lead.valor ?? lead.presupuesto) || 0
      return cols.map((c) => {
        if (c.etapa.id === lead.etapa_id) return { ...c, leads: c.leads.filter((l) => l.id !== leadId), total: c.total - 1, valor: c.valor - v }
        if (c.etapa.id === etapaId) return { ...c, leads: [{ ...lead, etapa_id: etapaId }, ...c.leads], total: c.total + 1, valor: c.valor + v }
        return c
      })
    })
  }, [])

  /** Quita la tarjeta en pantalla (p. ej. al abandonarla con el filtro "Activos"). */
  const quitarLocal = useCallback((leadId: string) => {
    setColumnas((cols) => cols.map((c) => {
      const lead = c.leads.find((l) => l.id === leadId)
      if (!lead) return c
      return { ...c, leads: c.leads.filter((l) => l.id !== leadId), total: c.total - 1, valor: c.valor - (Number(lead.valor ?? lead.presupuesto) || 0) }
    }))
  }, [])

  return { columnas, lista, total, hasMoreLista: !!cursor, loading, error, reload, masLista, masColumna, moverLocal, quitarLocal }
}
