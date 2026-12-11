'use client'

import { useEffect, useState } from 'react'
import { ExternalLink, Loader2, MessageCircle, Search, UserPlus } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Pill } from '@/components/ui/Pill'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatFechaHora } from '@/lib/utils/fechas'
import { LEAD_ORIGENES, WHAAPY_APP_URL } from '@/lib/utils/constants'
import type { Lead } from '@/types/leads'
import type { ConversacionResumen } from '@/lib/whaapy/leads-extra'

interface Conversacion extends ConversacionResumen {
  lead: { id: string; nombre: string; asesor_id: string | null; etapa_id: string } | null
}

interface Props {
  isAdmin: boolean
  onClose: () => void
  /** Abre la ficha del lead en la pestaña de WhatsApp. */
  onOpenLead: (leadId: string) => void
  onError: (msg: string) => void
}

const SEARCH_DEBOUNCE_MS = 350

/** Bandeja de conversaciones activas de Whaapy, cada una ligada a su lead. */
export function ConversacionesModal({ isAdmin, onClose, onOpenLead, onError }: Props) {
  const [q, setQ] = useState('')
  const [data, setData] = useState<Conversacion[] | null>(null)
  const [configurado, setConfigurado] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creando, setCreando] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    const t = setTimeout(() => {
      apiFetch<{ configurado: boolean; data: Conversacion[] }>(`/api/whaapy/conversaciones?q=${encodeURIComponent(q)}`)
        .then((r) => { if (vivo) { setData(r.data); setConfigurado(r.configurado); setError(null) } })
        .catch((e: Error) => { if (vivo) setError(e.message) })
    }, q ? SEARCH_DEBOUNCE_MS : 0)
    return () => { vivo = false; clearTimeout(t) }
  }, [q])

  const crearLead = async (c: Conversacion) => {
    setCreando(c.id)
    try {
      const r = await apiFetch<{ data: Lead }>('/api/leads', {
        method: 'POST',
        body: jsonBody({ nombre: c.nombre || c.telefono || 'Sin nombre', telefono: c.telefono, origen: LEAD_ORIGENES[1] }),
      })
      onOpenLead(r.data.id)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo crear el lead')
    } finally {
      setCreando(null)
    }
  }

  return (
    <Modal
      width={720}
      title="Conversaciones de WhatsApp"
      subtitle={isAdmin ? 'Conversaciones activas en Whaapy' : 'Conversaciones activas de tus leads'}
      onClose={onClose}
      headerExtra={
        <a className="kibah-btn-secondary !h-9" href={WHAAPY_APP_URL} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4" strokeWidth={1.5} />Abrir Whaapy
        </a>
      }
    >
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
        <input className="kibah-input !pl-9" placeholder="Buscar por nombre o teléfono" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <p className="kibah-error mb-3">{error}</p>}
      {!configurado && <p className="rounded-xl border border-dashed border-border-primary p-6 text-center text-sm text-text-secondary">Whaapy no está configurado en el servidor.</p>}
      {!data && !error && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>}
      {data && configurado && data.length === 0 && (
        <p className="rounded-xl border border-dashed border-border-primary p-6 text-center text-sm text-text-secondary">No hay conversaciones activas{q ? ' con esa búsqueda' : ''}.</p>
      )}
      <div className="max-h-[60vh] space-y-2 overflow-y-auto">
        {data?.map((c) => (
          <div key={c.id} className="flex items-center gap-3 rounded-xl border border-border-primary px-3 py-2.5">
            <MessageCircle className="h-5 w-5 flex-shrink-0 text-emerald-500" strokeWidth={1.5} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-text-primary">{c.lead?.nombre ?? c.nombre ?? c.telefono ?? 'Sin nombre'}</span>
                {c.noLeidos > 0 && <Pill color="green">{c.noLeidos} sin leer</Pill>}
                {!c.lead && <Pill color="amber">Sin lead</Pill>}
              </div>
              <div className="truncate text-[11px] text-text-tertiary">
                {c.telefono}{c.actualizada && formatFechaHora(c.actualizada) ? ` · ${formatFechaHora(c.actualizada)}` : ''}{c.ultimoMensaje ? ` · ${c.ultimoMensaje}` : ''}
              </div>
            </div>
            {c.lead ? (
              <button className="kibah-btn-secondary !h-8 text-xs" onClick={() => onOpenLead(c.lead!.id)}>Abrir chat</button>
            ) : (
              <button className="kibah-btn-secondary !h-8 text-xs" disabled={creando === c.id} onClick={() => crearLead(c)}>
                {creando === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} /> : <UserPlus className="h-3.5 w-3.5" strokeWidth={1.5} />}
                Crear lead
              </button>
            )}
          </div>
        ))}
      </div>
    </Modal>
  )
}
