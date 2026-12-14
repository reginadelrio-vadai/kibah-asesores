'use client'

import { useState } from 'react'
import { Check, Loader2, Pencil, Trash2, X } from 'lucide-react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatFechaHora } from '@/lib/utils/fechas'
import type { LeadNota } from '@/types/leads'

interface Props {
  nota: LeadNota
  leadId: string
  onChanged: (msg?: string) => Promise<void> | void
  onError: (msg: string) => void
}

/** Nota del lead: ver, editar el texto y borrar. */
export function NotaItem({ nota, leadId, onChanged, onError }: Props) {
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(nota.texto)
  const [busy, setBusy] = useState(false)
  const url = `/api/leads/${leadId}/notas?nota=${nota.id}`

  const run = async (fn: () => Promise<unknown>, msg?: string) => {
    setBusy(true)
    try {
      await fn()
      setEditando(false)
      await onChanged(msg)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setBusy(false)
    }
  }

  const guardar = () => {
    if (!texto.trim() || texto.trim() === nota.texto) return setEditando(false)
    void run(() => apiFetch(url, { method: 'PATCH', body: jsonBody({ texto }) }), 'Nota actualizada')
  }

  return (
    <div className="rounded-xl border border-border-primary bg-amber-50/40 p-3 dark:bg-amber-500/5">
      {editando ? (
        <textarea className="kibah-input" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
      ) : (
        <p className="whitespace-pre-wrap text-sm text-text-primary">{nota.texto}</p>
      )}
      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-text-tertiary">
        <span>{nota.autor_nombre ?? '—'} · {formatFechaHora(nota.created_at)}</span>
        <div className="flex items-center gap-2">
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />}
          {editando ? (
            <>
              <button className="hover:text-emerald-600" disabled={busy || !texto.trim()} onClick={guardar} aria-label="Guardar nota"><Check className="h-3.5 w-3.5" strokeWidth={1.5} /></button>
              <button className="hover:text-text-primary" disabled={busy} onClick={() => { setTexto(nota.texto); setEditando(false) }} aria-label="Cancelar"><X className="h-3.5 w-3.5" strokeWidth={1.5} /></button>
            </>
          ) : (
            <>
              <button className="hover:text-orange" disabled={busy} onClick={() => setEditando(true)} aria-label="Editar nota"><Pencil className="h-3.5 w-3.5" strokeWidth={1.5} /></button>
              <button className="hover:text-red-500" disabled={busy} onClick={() => run(() => apiFetch(url, { method: 'DELETE' }))} aria-label="Borrar nota"><Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} /></button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
