'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, Loader2, Send } from 'lucide-react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatFechaHora } from '@/lib/utils/fechas'
import { WHAAPY_APP_URL, WHAAPY_CHAT_POLL_MS } from '@/lib/utils/constants'
import type { ChatMensaje, LeadListItem } from '@/types/leads'
import type { ToastFn } from './types'

interface Props {
  lead: Pick<LeadListItem, 'id'>
  /** Ruta de la API del chat (default: la del lead). Captación usa la suya. */
  apiUrl?: string
  whaapy: boolean
  onChanged: (msg?: string, type?: 'success' | 'error' | 'warning') => Promise<void>
  toast: ToastFn
  /** Clase de altura del chat (default 480 px). */
  alto?: string
}

interface ChatResp {
  configurado: boolean
  sinTelefono?: boolean
  sinConversacion?: boolean
  data: ChatMensaje[]
  hasMore: boolean
  oldest?: string | null
}

/** Conversación de WhatsApp del lead, leída y enviada por la API de Whaapy. */
export function WhatsappTab({ lead, apiUrl, whaapy, onChanged, toast, alto = 'h-[480px]' }: Props) {
  const url = apiUrl ?? `/api/leads/${lead.id}/whatsapp`
  const [chat, setChat] = useState<ChatResp | null>(null)
  const [mensajes, setMensajes] = useState<ChatMensaje[]>([])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fin = useRef<HTMLDivElement>(null)

  const cargar = useCallback(async () => {
    try {
      const r = await apiFetch<ChatResp>(url)
      setChat(r)
      setMensajes(Array.isArray(r.data) ? r.data : [])
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el chat')
    }
  }, [url])

  useEffect(() => {
    if (!whaapy) return
    let vivo = true
    const tick = () => { if (vivo) void cargar() }
    tick()
    const t = setInterval(tick, WHAAPY_CHAT_POLL_MS)
    return () => { vivo = false; clearInterval(t) }
  }, [whaapy, cargar])

  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [mensajes.length])

  const anteriores = async () => {
    if (!chat?.oldest) return
    const r = await apiFetch<ChatResp>(`${url}?before=${chat.oldest}`)
    setMensajes((p) => [...(Array.isArray(r.data) ? r.data : []), ...p])
    setChat((c) => (c ? { ...c, hasMore: r.hasMore, oldest: r.oldest } : c))
  }

  const enviar = async () => {
    if (!texto.trim()) return
    setEnviando(true)
    try {
      await apiFetch(url, { method: 'POST', body: jsonBody({ content: texto.trim() }) })
      setTexto('')
      await cargar()
      await onChanged()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo enviar', 'error')
    } finally {
      setEnviando(false)
    }
  }

  if (!whaapy) {
    return (
      <div className="rounded-xl border border-dashed border-border-primary p-8 text-center text-sm text-text-secondary">
        El chat necesita la conexión con Whaapy (variable WHAAPY_API_KEY en el servidor). Mientras tanto puedes abrir Whaapy directo.
        <div className="mt-3"><a className="kibah-btn-secondary" href={WHAAPY_APP_URL} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" strokeWidth={1.5} />Abrir Whaapy</a></div>
      </div>
    )
  }
  if (!chat && !error) return <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-orange" strokeWidth={1.5} /></div>
  if (chat?.sinTelefono) return <p className="py-8 text-center text-sm text-text-secondary">No hay teléfono capturado. Captúralo para ver su conversación.</p>

  return (
    <div className={`flex ${alto} flex-col overflow-hidden rounded-xl border border-border-primary`}>
      <div className="flex-1 space-y-2 overflow-y-auto bg-[#ECE5DD]/40 p-4 dark:bg-white/[0.02]">
        {error && <p className="kibah-error">{error}</p>}
        {chat?.hasMore && <button className="mx-auto block text-xs text-orange hover:underline" onClick={anteriores}>Ver mensajes anteriores</button>}
        {chat?.sinConversacion && mensajes.length === 0 && <p className="py-8 text-center text-sm text-text-secondary">Todavía no hay conversación con este número. Escribe el primer mensaje.</p>}
        {mensajes.map((m) => (
          <div key={m.id} className={`flex ${m.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm ${m.direction === 'outbound' ? 'bg-emerald-100 text-emerald-950 dark:bg-emerald-600/30 dark:text-emerald-50' : 'bg-white text-slate-800 dark:bg-white/10 dark:text-slate-100'}`}>
              {m.content ? <p className="whitespace-pre-wrap">{m.content}</p> : <p className="italic opacity-70">[{m.messageType}]</p>}
              {m.mediaUrl && <a href={m.mediaUrl} target="_blank" rel="noopener noreferrer" className="text-xs underline">Ver archivo</a>}
              <div className="mt-0.5 text-right text-[10px] opacity-60">{m.sentByAi ? 'IA · ' : ''}{formatFechaHora(m.timestamp)}</div>
            </div>
          </div>
        ))}
        <div ref={fin} />
      </div>
      <div className="flex gap-2 border-t border-border-primary p-3">
        <textarea
          className="kibah-input flex-1"
          rows={2}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void enviar() } }}
          placeholder="Escribe un mensaje… (Enter para enviar)"
        />
        <button className="kibah-btn-primary self-end" onClick={enviar} disabled={enviando || !texto.trim()} aria-label="Enviar">
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Send className="h-4 w-4" strokeWidth={1.5} />}
        </button>
      </div>
    </div>
  )
}
