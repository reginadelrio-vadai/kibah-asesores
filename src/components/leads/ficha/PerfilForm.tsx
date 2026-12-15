'use client'

import { useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { LEAD_FORMAS_PAGO, LEAD_MOTIVOS, LEAD_TIEMPOS_COMPRA } from '@/lib/utils/constants'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import type { LeadListItem } from '@/types/leads'
import type { ToastFn } from './types'

interface PerfilFormProps {
  lead: LeadListItem
  onSaved: () => Promise<void>
  toast: ToastFn
}

const numOrNull = (s: string) => (s.trim() === '' || isNaN(Number(s)) ? null : Number(s))

/** Formulario de presupuesto: lo que la IA usa para recomendar desarrollos. */
export function PerfilForm({ lead, onSaved, toast }: PerfilFormProps) {
  const [f, setF] = useState({
    presupuesto: lead.presupuesto ? String(lead.presupuesto) : '',
    valor: lead.valor ? String(lead.valor) : '',
    zona: lead.zona ?? '',
    recamaras: lead.recamaras !== null ? String(lead.recamaras) : '',
    motivo: lead.motivo ?? '',
    tiempo_compra: lead.tiempo_compra ?? '',
    forma_pago: lead.forma_pago ?? '',
    comentarios: lead.comentarios ?? '',
  })
  const [saving, setSaving] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }))

  const guardar = async () => {
    setSaving(true)
    try {
      await apiFetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        body: jsonBody({
          presupuesto: numOrNull(f.presupuesto.replace(/[,$\s]/g, '')),
          valor: numOrNull(f.valor.replace(/[,$\s]/g, '')),
          zona: f.zona,
          recamaras: numOrNull(f.recamaras),
          motivo: f.motivo,
          tiempo_compra: f.tiempo_compra,
          forma_pago: f.forma_pago,
          comentarios: f.comentarios,
        }),
      })
      await onSaved()
      toast('Formulario guardado')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo guardar', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-xl border border-border-primary p-4">
      <div className="mb-3 text-sm font-semibold text-text-primary">Formulario de presupuesto</div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div>
          <label className="kibah-label">Presupuesto (MXN)</label>
          <input className="kibah-input" inputMode="numeric" value={f.presupuesto} onChange={set('presupuesto')} placeholder="5000000" />
        </div>
        <div>
          <label className="kibah-label">Valor en pipeline (MXN)</label>
          <input className="kibah-input" inputMode="numeric" value={f.valor} onChange={set('valor')} placeholder="Precio de la unidad que va a comprar" />
        </div>
        <div>
          <label className="kibah-label">Zona / colonia</label>
          <input className="kibah-input" value={f.zona} onChange={set('zona')} placeholder="Condesa, Del Valle…" />
        </div>
        <div>
          <label className="kibah-label">Recámaras</label>
          <input className="kibah-input" inputMode="numeric" value={f.recamaras} onChange={set('recamaras')} placeholder="2" />
        </div>
        <div>
          <label className="kibah-label">Motivo</label>
          <select className="kibah-input" value={f.motivo} onChange={set('motivo')}>
            <option value="">—</option>
            {LEAD_MOTIVOS.map((m) => <option key={m}>{m}</option>)}
            {/* Motivo que llegó de Whaapy con otro texto */}
            {f.motivo && !(LEAD_MOTIVOS as readonly string[]).includes(f.motivo) && <option>{f.motivo}</option>}
          </select>
        </div>
        <div>
          <label className="kibah-label">Tiempo de compra</label>
          <select className="kibah-input" value={f.tiempo_compra} onChange={set('tiempo_compra')}>
            <option value="">—</option>
            {LEAD_TIEMPOS_COMPRA.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="kibah-label">Forma de pago</label>
          <select className="kibah-input" value={f.forma_pago} onChange={set('forma_pago')}>
            <option value="">—</option>
            {LEAD_FORMAS_PAGO.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="col-span-2 md:col-span-3">
          <label className="kibah-label">Comentarios</label>
          <textarea className="kibah-input" rows={2} value={f.comentarios} onChange={set('comentarios')} placeholder="Lo que busca: amenidades, mascotas, piso alto…" />
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <button className="kibah-btn-secondary" onClick={guardar} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Save className="h-4 w-4" strokeWidth={1.5} />}
          Guardar formulario
        </button>
      </div>
    </div>
  )
}
