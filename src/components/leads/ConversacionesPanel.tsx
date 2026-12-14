'use client'

import { useEffect, useState } from 'react'
import { ExternalLink, Loader2, MessageCircle, Search, UserPlus, UserRound } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatFechaHora } from '@/lib/utils/fechas'
import { LEAD_ORIGENES, WHAAPY_APP_URL } from '@/lib/utils/constants'
import type { Lead } from '@/types/leads'
import type { ConversacionResumen } from '@/lib/whaapy/leads-extra'
import { WhatsappTab } from './ficha/WhatsappTab'

interface Conversacion extends ConversacionResumen {
  lead: { id: string; nombre: string; asesor_id: string | null; etapa_id: string } | null
}

interface Props {
  isAdmin: boolean
  /** Abre la ficha del lead (pestaña WhatsApp). */
  onOpenLead: (leadId: string) => void
  onError: (msg: string) => void
}

const SEARCH_DEBOUNCE_MS = 350
const nombreDe = (c: Conversacion) => c.lead?.nombre ?? c.nombre ?? c.telefono ?? 'Sin nombre'

/** Vista de lista de Leads: bandeja de Whaapy a la izquierda y el chat seleccionado a la derecha. */
export function ConversacionesPanel({ isAdmin, onOpenLead, onError }: Props) {
  const [q, setQ] = useState('')
  const [data, setData] = useState<Conversacion[] | null>(null)
  const [configurado, setConfigurado] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)

  useEffect(() => {
    let vivo = true
    const t = setTimeout(() => {
      apiFetch<{ configurado: boolean; data: Conversacion[] }>(`/api/whaapy/conversaciones?q=${encodeURIComponent(q)}`)
        .then((r) => {
          if (!vivo) return
          setData(r.data)
          setConfigurado(r.configurado)
          setError(null)
          setSel((s) => s ?? r.data[0]?.id ?? null)
        })
        .catch((e: Error) => { if (vivo) setError(e.message) })
    }, q ? SEARCH_DEBOUNCE_MS : 0)
    return () => { vivo = false; clearTimeout(t) }
  }, [q])

  const actual = data?.find((c) => c.id === sel) ?? null

  const crearLead = async (c: Conversacion) => {
    setCreando(true)
    try {
      const r = await apiFetch<{ data: Lead }>('/api/leads', {
        method: 'POST',
        body: jsonBody({ nombre: c.nombre || c.telefono || 'Sin nombre', telefono: c.telefono, origen: LEAD_ORIGENES[1] }),
      })
      onOpenLead(r.data.id)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo crear el lead')
    } finally {
      setCreando(false)
    }
  }

  return (
    <div className="kibah-card p-4 hover:!border-[var(--border-primary)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-text-primary">Conversaciones de WhatsApp</h2>
          <p className="text-xs text-text-secondary">{isAdmin ? 'Bandeja completa de Whaapy' : 'Conversaciones de tus leads'}{data ? ` · ${data.length}` : ''}</p>
        </div>
        <a className="kibah-btn-secondary !h-9" href={WHAAPY_APP_URL} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4" strokeWidth={1.5} />Abrir Whaapy
        </a>
      </div>
      {!configurado ? (
        <p className="rounded-xl border border-dashed border-border-primary p-6 text-center text-sm text-text-secondary">Whaapy no está configurado en el servidor.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-[320px_1fr]">
          <div className="flex h-[70vh] flex-col overflow-hidden rounded-xl border border-border-primary">
            <div className="relative border-b border-border-primary p-2">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
              <input className="kibah-input !pl-9" placeholder="Buscar por nombre o teléfono" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="flex-1 overflow-y-auto">
              {error && <p className="kibah-error m-3">{error}</p>}
              {!data && !error && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>}
              {data && data.length === 0 && <p className="p-6 text-center text-sm text-text-secondary">No hay conversaciones{q ? ' con esa búsqueda' : ''}.</p>}
              {data?.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSel(c.id)}
                  className={`flex w-full items-start gap-3 border-b border-border-primary px-3 py-2.5 text-left transition-colors ${c.id === sel ? 'bg-orange/10' : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'}`}
                >
                  <MessageCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-500" strokeWidth={1.5} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-text-primary">{nombreDe(c)}</span>
                      {c.noLeidos > 0 && <span className="ml-auto rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-white">{c.noLeidos}</span>}
                    </div>
                    <div className="truncate text-xs text-text-secondary">{c.ultimoMensaje ?? c.telefono}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-text-tertiary">
                      {c.actualizada && <span>{formatFechaHora(c.actualizada)}</span>}
                      {!c.lead && <Pill color="amber">Sin lead</Pill>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {actual ? (
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-text-primary">{nombreDe(actual)}</div>
                  <div className="text-xs text-text-tertiary">{actual.telefono}{actual.asignadoA ? ` · Asignada a ${actual.asignadoA}` : ''}</div>
                </div>
                {actual.lead ? (
                  <button className="kibah-btn-secondary !h-8 text-xs" onClick={() => onOpenLead(actual.lead!.id)}>
                    <UserRound className="h-3.5 w-3.5" strokeWidth={1.5} />Abrir ficha del lead
                  </button>
                ) : (
                  <button className="kibah-btn-secondary !h-8 text-xs" disabled={creando} onClick={() => crearLead(actual)}>
                    {creando ? <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} /> : <UserPlus className="h-3.5 w-3.5" strokeWidth={1.5} />}Crear lead
                  </button>
                )}
              </div>
              <WhatsappTab
                key={actual.id}
                lead={{ id: actual.id }}
                apiUrl={`/api/whaapy/conversaciones/${actual.id}`}
                whaapy
                alto="h-[calc(70vh-3rem)]"
                onChanged={async () => {}}
                toast={(m) => onError(m)}
              />
            </div>
          ) : (
            <div className="flex h-[70vh] items-center justify-center rounded-xl border border-dashed border-border-primary text-sm text-text-secondary">
              Selecciona una conversación
            </div>
          )}
        </div>
      )}
    </div>
  )
}
