'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { LEAD_ETAPA_NUEVO, LEAD_MOTIVOS, LEAD_ORIGENES, LEAD_TIEMPOS_COMPRA } from '@/lib/utils/constants'
import type { LeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import type { Lead } from '@/types/leads'

interface Props {
  catalogos: LeadsCatalogos
  onClose: () => void
  /** aviso: el lead se creó, pero algo de Whaapy no se pudo (sin teléfono, asesor sin usuario…). */
  onCreated: (lead: Lead, aviso?: string) => void
  onError: (msg: string) => void
}

const numOrNull = (s: string) => (s.trim() === '' || isNaN(Number(s.replace(/[,$\s]/g, ''))) ? null : Number(s.replace(/[,$\s]/g, '')))

export function LeadCreateModal({ catalogos, onClose, onCreated, onError }: Props) {
  const [f, setF] = useState({
    nombre: '', telefono: '', email: '', presupuesto: '', zona: '', recamaras: '', motivo: '', tiempo_compra: '',
    origen: LEAD_ORIGENES[0] as string, etapa_id: LEAD_ETAPA_NUEVO, asesor_id: catalogos.isAdmin ? '' : catalogos.userId,
  })
  const [saving, setSaving] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const crear = async () => {
    setSaving(true)
    try {
      const r = await apiFetch<{ data: Lead; aviso?: string }>('/api/leads', {
        method: 'POST',
        body: jsonBody({
          nombre: f.nombre,
          telefono: f.telefono,
          email: f.email,
          presupuesto: numOrNull(f.presupuesto),
          zona: f.zona,
          recamaras: numOrNull(f.recamaras),
          motivo: f.motivo,
          tiempo_compra: f.tiempo_compra,
          origen: f.origen,
          etapa_id: f.etapa_id,
          asesor_id: catalogos.isAdmin ? f.asesor_id || null : undefined,
        }),
      })
      onCreated(r.data, r.aviso)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo crear el lead')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Nuevo lead"
      onClose={onClose}
      width={640}
      footer={
        <>
          <button className="kibah-btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="kibah-btn-primary" disabled={saving || !f.nombre.trim()} onClick={crear}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Crear lead
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="kibah-label">Nombre *</label><input className="kibah-input" value={f.nombre} onChange={set('nombre')} autoFocus /></div>
        <div><label className="kibah-label">Teléfono (WhatsApp)</label><input className="kibah-input" value={f.telefono} onChange={set('telefono')} placeholder="55 1234 5678" /></div>
        <div><label className="kibah-label">Email</label><input className="kibah-input" type="email" value={f.email} onChange={set('email')} /></div>
        <div><label className="kibah-label">Presupuesto (MXN)</label><input className="kibah-input" inputMode="numeric" value={f.presupuesto} onChange={set('presupuesto')} placeholder="5000000" /></div>
        <div><label className="kibah-label">Zona</label><input className="kibah-input" value={f.zona} onChange={set('zona')} /></div>
        <div><label className="kibah-label">Recámaras</label><input className="kibah-input" inputMode="numeric" value={f.recamaras} onChange={set('recamaras')} /></div>
        <div>
          <label className="kibah-label">Motivo</label>
          <select className="kibah-input" value={f.motivo} onChange={set('motivo')}><option value="">—</option>{LEAD_MOTIVOS.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <div>
          <label className="kibah-label">Tiempo de compra</label>
          <select className="kibah-input" value={f.tiempo_compra} onChange={set('tiempo_compra')}><option value="">—</option>{LEAD_TIEMPOS_COMPRA.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <div>
          <label className="kibah-label">Origen</label>
          <select className="kibah-input" value={f.origen} onChange={set('origen')}>{LEAD_ORIGENES.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <div>
          <label className="kibah-label">Etapa</label>
          <select className="kibah-input" value={f.etapa_id} onChange={set('etapa_id')}>{catalogos.etapas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
        </div>
        {catalogos.isAdmin && (
          <div>
            <label className="kibah-label">Asesor</label>
            <select className="kibah-input" value={f.asesor_id} onChange={set('asesor_id')}>
              <option value="">Sin asignar</option>
              {catalogos.asesores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </div>
        )}
      </div>
    </Modal>
  )
}
