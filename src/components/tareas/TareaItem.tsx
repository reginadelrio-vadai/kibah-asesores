'use client'

import { useState } from 'react'
import { CalendarCheck, Clock, Pencil, Trash2, User } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { formatFechaHora } from '@/lib/utils/fechas'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { TAREA_ORIGEN } from '@/lib/utils/constants'
import type { LeadTarea } from '@/types/leads'
import { TareaForm } from './TareaForm'

const DIA_MS = 24 * 60 * 60 * 1000

interface TareaItemProps {
  tarea: LeadTarea & { lead_nombre?: string | null; asesor_nombre?: string | null }
  vencida?: boolean
  mostrarAsesor?: boolean
  onChanged: (aviso?: string) => void
  onError: (msg: string) => void
  onOpenLead?: (leadId: string) => void
}

/** Fila de tarea: completar, editar, posponer un día, borrar y abrir el lead. */
export function TareaItem({ tarea, vencida, mostrarAsesor, onChanged, onError, onOpenLead }: TareaItemProps) {
  const [busy, setBusy] = useState(false)
  const [editando, setEditando] = useState(false)

  const run = async (fn: () => Promise<{ aviso?: string }>) => {
    setBusy(true)
    try {
      const r = await fn()
      onChanged(r.aviso)
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error')
    } finally {
      setBusy(false)
    }
  }

  const patch = (body: Record<string, unknown>) =>
    run(() => apiFetch<{ aviso?: string }>(`/api/tareas/${tarea.id}`, { method: 'PATCH', body: jsonBody(body) }))

  // Posponer: mañana a la misma hora, o +1 día si ya es futura.
  const posponer = () => {
    const actual = new Date(tarea.vence_at).getTime()
    const base = Math.max(actual, Date.now())
    const nueva = new Date(base + DIA_MS - ((base - actual) % DIA_MS))
    patch({ vence_at: nueva.toISOString() })
  }

  if (editando) {
    return (
      <div className="rounded-xl border border-orange/40 p-3">
        <TareaForm
          tarea={tarea}
          onSaved={(_t, aviso) => { setEditando(false); onChanged(aviso) }}
          onError={onError}
          onCancel={() => setEditando(false)}
        />
      </div>
    )
  }

  return (
    <div className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 ${vencida ? 'border-red-300 bg-red-50/60 dark:border-red-500/30 dark:bg-red-500/5' : 'border-border-primary'} ${tarea.completada ? 'opacity-60' : ''}`}>
      <input
        type="checkbox"
        checked={tarea.completada}
        disabled={busy}
        onChange={(e) => patch({ completada: e.target.checked })}
        className="mt-1 h-4 w-4 cursor-pointer accent-[var(--color-orange)]"
        aria-label="Completar"
      />
      <div className="min-w-0 flex-1">
        <div className={`text-sm font-medium text-text-primary ${tarea.completada ? 'line-through' : ''}`}>{tarea.titulo}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
          <Pill color={vencida ? 'red' : 'slate'} icon={Clock}>{formatFechaHora(tarea.vence_at)}</Pill>
          <Pill color="blue">{tarea.tipo}</Pill>
          {tarea.origen === TAREA_ORIGEN.SUGERIDA && <Pill color="violet">Sugerida</Pill>}
          {tarea.google_event_id && <Pill color="green" icon={CalendarCheck}>Google</Pill>}
          {tarea.lead_id && tarea.lead_nombre && (
            <button type="button" className="font-medium text-orange hover:underline" onClick={() => onOpenLead?.(tarea.lead_id!)}>
              {tarea.lead_nombre}
            </button>
          )}
          {mostrarAsesor && tarea.asesor_nombre && <span className="inline-flex items-center gap-1"><User className="h-3 w-3" strokeWidth={1.5} />{tarea.asesor_nombre}</span>}
        </div>
      </div>
      {!tarea.completada && (
        <button type="button" className="kibah-btn-secondary !px-2 !py-1 text-xs" disabled={busy} onClick={posponer} title="Pasar al día siguiente">
          +1 día
        </button>
      )}
      <button type="button" className="kibah-icon-btn text-text-tertiary hover:text-orange" disabled={busy} onClick={() => setEditando(true)} aria-label="Editar tarea">
        <Pencil className="h-4 w-4" strokeWidth={1.5} />
      </button>
      <button
        type="button"
        className="kibah-icon-btn text-text-tertiary hover:text-red-500"
        disabled={busy}
        onClick={() => run(() => apiFetch<{ aviso?: string }>(`/api/tareas/${tarea.id}`, { method: 'DELETE' }))}
        aria-label="Borrar tarea"
      >
        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  )
}
