'use client'

import { useState } from 'react'
import { CalendarPlus, Loader2 } from 'lucide-react'
import { TAREA_TIPOS, TAREA_ORIGEN } from '@/lib/utils/constants'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { fromInputs, toInputs } from '@/lib/utils/fechas'
import { LeadPicker } from './LeadPicker'
import type { LeadTarea } from '@/types/leads'

export interface TareaFormInicial {
  titulo?: string
  tipo?: string
  origen?: string
  leadId?: string | null
  leadNombre?: string | null
}

interface TareaFormProps {
  /** Lead fijo (desde la ficha). Si no viene, se puede elegir uno (opcional). */
  leadId?: string | null
  inicial?: TareaFormInicial
  onSaved: (tarea: LeadTarea, aviso?: string) => void
  onError: (msg: string) => void
  onCancel?: () => void
  /** Si viene, el formulario edita esta tarea (título, tipo, fecha y hora) en lugar de crear una. */
  tarea?: LeadTarea
}

function enUnaHora(): { fecha: string; hora: string } {
  const d = new Date(Date.now() + 60 * 60 * 1000)
  d.setMinutes(0, 0, 0)
  return toInputs(d.toISOString())
}

export function TareaForm({ leadId, inicial, onSaved, onError, onCancel, tarea }: TareaFormProps) {
  const base = tarea ? toInputs(tarea.vence_at) : enUnaHora()
  const [titulo, setTitulo] = useState(tarea?.titulo ?? inicial?.titulo ?? '')
  const [tipo, setTipo] = useState<string>(tarea?.tipo ?? inicial?.tipo ?? TAREA_TIPOS[0])
  const [fecha, setFecha] = useState(base.fecha)
  const [hora, setHora] = useState(base.hora)
  const [google, setGoogle] = useState(true)
  const [lead, setLead] = useState<{ id: string; nombre: string } | null>(
    inicial?.leadId ? { id: inicial.leadId, nombre: inicial.leadNombre ?? '' } : null
  )
  const [saving, setSaving] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!titulo.trim() || !fecha) return
    setSaving(true)
    try {
      if (tarea) {
        const res = await apiFetch<{ data: LeadTarea; aviso?: string }>(`/api/tareas/${tarea.id}`, {
          method: 'PATCH',
          body: jsonBody({ titulo: titulo.trim(), tipo, vence_at: fromInputs(fecha, hora) }),
        })
        onSaved(res.data, res.aviso)
        return
      }
      const res = await apiFetch<{ data: LeadTarea; aviso?: string }>('/api/tareas', {
        method: 'POST',
        body: jsonBody({
          lead_id: leadId ?? lead?.id ?? null,
          titulo: titulo.trim(),
          tipo,
          vence_at: fromInputs(fecha, hora),
          recordatorio_google: google,
          origen: inicial?.origen ?? TAREA_ORIGEN.MANUAL,
        }),
      })
      onSaved(res.data, res.aviso)
      setTitulo('')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo guardar la tarea')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="kibah-label">Título *</label>
        <input className="kibah-input" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej. Llamar para confirmar visita" maxLength={200} autoFocus />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="kibah-label">Tipo</label>
          <select className="kibah-input" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TAREA_TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="kibah-label">Fecha *</label>
          <input type="date" className="kibah-input" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
        <div>
          <label className="kibah-label">Hora</label>
          <input type="time" className="kibah-input" value={hora} onChange={(e) => setHora(e.target.value)} />
        </div>
      </div>
      {!tarea && leadId === undefined && <LeadPicker value={lead} onChange={setLead} />}
      {!tarea && (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
          <input type="checkbox" checked={google} onChange={(e) => setGoogle(e.target.checked)} className="h-4 w-4 accent-[var(--color-orange)]" />
          <CalendarPlus className="h-4 w-4" strokeWidth={1.5} />
          Recordatorio en Google Calendar del asesor
        </label>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" className="kibah-btn-secondary" onClick={onCancel}>Cancelar</button>}
        <button type="submit" className="kibah-btn-primary" disabled={saving || !titulo.trim()}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
          {tarea ? 'Guardar' : 'Agendar'}
        </button>
      </div>
    </form>
  )
}
