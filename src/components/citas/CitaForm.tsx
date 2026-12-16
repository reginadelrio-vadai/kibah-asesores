'use client'

import { useState } from 'react'
import { CalendarCheck, Loader2 } from 'lucide-react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { fromInputs, toInputs } from '@/lib/utils/fechas'
import { CITA_DURACION_DEFAULT_MIN, CITA_ESTATUS, CITA_ESTATUS_LABELS, CITA_ESTATUS_VALORES, CITA_MODALIDADES } from '@/lib/utils/constants'
import type { LeadCita } from '@/types/citas'
import { mensajeCita, type CitaAvisoTipo } from './citaColores'

interface Props {
  leadId: string
  /** Desarrollos ligados al lead, para elegir cuál se visita (opcional). */
  desarrollos: { id: number; nombre: string | null }[]
  /** Si viene, edita esta cita en lugar de crear una. */
  cita?: LeadCita
  onSaved: (msg: string, tipo: CitaAvisoTipo) => void
  onError: (msg: string) => void
  onCancel: () => void
}

const DURACIONES = [30, 45, 60, 90, 120]

function mananaDiez(): { fecha: string; hora: string } {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000)
  d.setHours(10, 0, 0, 0)
  return toInputs(d.toISOString())
}

/** Agendar o editar una cita del lead. Si la cita ya pasó, se puede registrar directo como realizada o no asistió. */
export function CitaForm({ leadId, desarrollos, cita, onSaved, onError, onCancel }: Props) {
  const base = cita ? toInputs(cita.fecha_at) : mananaDiez()
  const [fecha, setFecha] = useState(base.fecha)
  const [hora, setHora] = useState(base.hora)
  const [duracion, setDuracion] = useState(cita?.duracion_min ?? CITA_DURACION_DEFAULT_MIN)
  const [modalidad, setModalidad] = useState<string>(cita?.modalidad ?? CITA_MODALIDADES[0])
  const [desarrolloId, setDesarrolloId] = useState<string>(cita?.desarrollo_id ? String(cita.desarrollo_id) : '')
  const [lugar, setLugar] = useState(cita?.lugar ?? '')
  const [notas, setNotas] = useState(cita?.notas ?? '')
  const [estatus, setEstatus] = useState<string>(cita?.estatus ?? CITA_ESTATUS.AGENDADA)
  const [google, setGoogle] = useState(true)
  const [saving, setSaving] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fecha || !hora) return
    setSaving(true)
    const body = {
      fecha_at: fromInputs(fecha, hora),
      duracion_min: duracion,
      modalidad,
      desarrollo_id: desarrolloId ? Number(desarrolloId) : null,
      lugar,
      notas,
      estatus,
      ...(cita ? {} : { recordatorio_google: google }),
    }
    try {
      const r = cita
        ? await apiFetch<{ aviso?: string; etapa?: string }>(`/api/citas/${cita.id}`, { method: 'PATCH', body: jsonBody(body) })
        : await apiFetch<{ aviso?: string; etapa?: string }>(`/api/leads/${leadId}/citas`, { method: 'POST', body: jsonBody(body) })
      onSaved(...mensajeCita(cita ? 'Cita actualizada' : 'Cita agendada', r))
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo guardar la cita')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-border-primary p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block"><span className="kibah-label">Fecha</span>
          <input type="date" className="kibah-input" value={fecha} required onChange={(e) => setFecha(e.target.value)} />
        </label>
        <label className="block"><span className="kibah-label">Hora</span>
          <input type="time" className="kibah-input" value={hora} required onChange={(e) => setHora(e.target.value)} />
        </label>
        <label className="block"><span className="kibah-label">Duración</span>
          <select className="kibah-input" value={duracion} onChange={(e) => setDuracion(Number(e.target.value))}>
            {DURACIONES.map((m) => <option key={m} value={m}>{m} min</option>)}
          </select>
        </label>
        <label className="block"><span className="kibah-label">Modalidad</span>
          <select className="kibah-input" value={modalidad} onChange={(e) => setModalidad(e.target.value)}>
            {CITA_MODALIDADES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="block"><span className="kibah-label">Desarrollo</span>
          <select className="kibah-input" value={desarrolloId} onChange={(e) => setDesarrolloId(e.target.value)}>
            <option value="">— Ninguno —</option>
            {desarrollos.map((d) => <option key={d.id} value={d.id}>{d.nombre ?? `Desarrollo ${d.id}`}</option>)}
          </select>
        </label>
        <label className="block"><span className="kibah-label">Estatus</span>
          <select className="kibah-input" value={estatus} onChange={(e) => setEstatus(e.target.value)}>
            {CITA_ESTATUS_VALORES.map((s) => <option key={s} value={s}>{CITA_ESTATUS_LABELS[s]}</option>)}
          </select>
        </label>
      </div>
      <label className="block"><span className="kibah-label">Lugar</span>
        <input className="kibah-input" value={lugar} maxLength={200} placeholder="Dirección, showroom, liga de la videollamada…" onChange={(e) => setLugar(e.target.value)} />
      </label>
      <label className="block"><span className="kibah-label">Notas</span>
        <textarea className="kibah-input min-h-[60px] py-2" value={notas} maxLength={2000} onChange={(e) => setNotas(e.target.value)} />
      </label>
      {!cita && estatus === CITA_ESTATUS.AGENDADA && (
        <label className="flex items-center gap-2 text-sm text-text-secondary">
          <input type="checkbox" checked={google} onChange={(e) => setGoogle(e.target.checked)} />
          Recordatorio en el Google Calendar del asesor
        </label>
      )}
      {desarrollos.length === 0 && <p className="text-xs text-text-tertiary">Para elegir desarrollo, primero liga uno al lead en la pestaña Propiedades.</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="kibah-btn-secondary" onClick={onCancel} disabled={saving}>Cancelar</button>
        <button type="submit" className="kibah-btn-primary" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <CalendarCheck className="h-4 w-4" strokeWidth={1.5} />}
          {cita ? 'Guardar cambios' : 'Agendar cita'}
        </button>
      </div>
    </form>
  )
}
