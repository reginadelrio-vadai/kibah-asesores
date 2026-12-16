'use client'

import { useState } from 'react'
import { Loader2, Plus, StickyNote } from 'lucide-react'
import { TareaForm } from '@/components/tareas/TareaForm'
import { TareaItem } from '@/components/tareas/TareaItem'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { NotaItem } from './NotaItem'
import type { FichaTabProps } from './types'

/** Tareas (con recordatorio en Google Calendar, alimentan Mi Día) y notas del lead. */
export function TareasNotasTab({ detalle, onChanged, toast }: FichaTabProps) {
  const { lead, tareas, notas } = detalle
  const [nuevaTarea, setNuevaTarea] = useState(tareas.length === 0)
  const [texto, setTexto] = useState('')
  const [guardandoNota, setGuardandoNota] = useState(false)
  const ahora = Date.now()

  const agregarNota = async () => {
    if (!texto.trim()) return
    setGuardandoNota(true)
    try {
      const r = await apiFetch<{ aviso?: string }>(`/api/leads/${lead.id}/notas`, { method: 'POST', body: jsonBody({ texto }) })
      setTexto('')
      await onChanged(r.aviso ?? 'Nota guardada (también en Whaapy)', r.aviso ? 'warning' : 'success')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo guardar la nota', 'error')
    } finally {
      setGuardandoNota(false)
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text-primary">Tareas</h3>
          {!nuevaTarea && (
            <button className="kibah-btn-secondary !py-1 text-xs" onClick={() => setNuevaTarea(true)}>
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />Agendar tarea
            </button>
          )}
        </div>
        {nuevaTarea && (
          <div className="mb-3 rounded-xl border border-border-primary p-4">
            <TareaForm
              leadId={lead.id}
              onSaved={async (_t, aviso) => { setNuevaTarea(false); await onChanged(aviso ?? 'Tarea agendada; aparece en Mi Día', aviso ? 'warning' : 'success') }}
              onError={(m) => toast(m, 'error')}
              onCancel={tareas.length > 0 ? () => setNuevaTarea(false) : undefined}
            />
          </div>
        )}
        <div className="space-y-2">
          {tareas.length === 0 && !nuevaTarea && <p className="text-sm text-text-secondary">Sin tareas.</p>}
          {tareas.map((t) => (
            <TareaItem
              key={t.id}
              tarea={t}
              vencida={!t.completada && new Date(t.vence_at).getTime() < ahora}
              onChanged={(aviso) => onChanged(aviso, aviso ? 'warning' : 'success')}
              onError={(m) => toast(m, 'error')}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-text-primary">Notas</h3>
        <div className="rounded-xl border border-border-primary p-3">
          <textarea className="kibah-input" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Lo que platicaron, objeciones, acuerdos…" />
          <div className="mt-2 flex justify-end">
            <button className="kibah-btn-primary !py-1.5 text-sm" onClick={agregarNota} disabled={guardandoNota || !texto.trim()}>
              {guardandoNota ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <StickyNote className="h-4 w-4" strokeWidth={1.5} />}
              Guardar nota
            </button>
          </div>
        </div>
        <div className="mt-3 space-y-2">
          {notas.map((n) => (
            <NotaItem key={n.id} nota={n} leadId={lead.id} onChanged={(m) => onChanged(m)} onError={(m) => toast(m, 'error')} />
          ))}
        </div>
      </section>
    </div>
  )
}
