'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { CAPTACION_OPERACIONES, CAPTACION_ORIGENES, CAPTACION_TIPOS_PROPIEDAD } from '@/lib/utils/constants'
import type { LeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import type { Captacion } from '@/types/captacion'
import { numOrNull } from './types'

interface Props {
  catalogos: LeadsCatalogos
  onClose: () => void
  onCreated: (c: Captacion) => void
  onError: (msg: string) => void
}

const VACIO = { propietario: '', telefono: '', origen: '', colonia: '', calle: '', precio_esperado: '', tipo_propiedad: '', operacion: '', asesor_id: '' }

export function CaptacionCreateModal({ catalogos, onClose, onCreated, onError }: Props) {
  const [f, setF] = useState({ ...VACIO, asesor_id: catalogos.userId })
  const [saving, setSaving] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const crear = async () => {
    setSaving(true)
    try {
      const r = await apiFetch<{ data: Captacion }>('/api/captaciones', {
        method: 'POST',
        body: jsonBody({
          propietario: f.propietario,
          telefono: f.telefono,
          origen: f.origen,
          colonia: f.colonia,
          calle: f.calle,
          precio_esperado: numOrNull(f.precio_esperado),
          tipo_propiedad: f.tipo_propiedad,
          operacion: f.operacion,
          asesor_id: catalogos.isAdmin ? f.asesor_id || null : undefined,
        }),
      })
      onCreated(r.data)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo crear la captación')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Nueva captación"
      subtitle="Propietario que quiere vender o rentar su inmueble con Kibah"
      onClose={onClose}
      width={640}
      footer={
        <>
          <button className="kibah-btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="kibah-btn-primary" disabled={saving || !f.propietario.trim()} onClick={crear}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Crear captación
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="kibah-label">Nombre del propietario *</label><input className="kibah-input" value={f.propietario} onChange={set('propietario')} autoFocus /></div>
        <div><label className="kibah-label">Teléfono (WhatsApp)</label><input className="kibah-input" value={f.telefono} onChange={set('telefono')} placeholder="55 1234 5678" /></div>
        <div>
          <label className="kibah-label">¿Cómo llegó?</label>
          <select className="kibah-input" value={f.origen} onChange={set('origen')}><option value="">—</option>{CAPTACION_ORIGENES.map((o) => <option key={o}>{o}</option>)}</select>
        </div>
        <div><label className="kibah-label">Colonia</label><input className="kibah-input" value={f.colonia} onChange={set('colonia')} /></div>
        <div><label className="kibah-label">Calle</label><input className="kibah-input" value={f.calle} onChange={set('calle')} /></div>
        <div><label className="kibah-label">Precio esperado (MXN)</label><input className="kibah-input" inputMode="numeric" value={f.precio_esperado} onChange={set('precio_esperado')} placeholder="4500000" /></div>
        <div>
          <label className="kibah-label">Tipo de propiedad</label>
          <select className="kibah-input" value={f.tipo_propiedad} onChange={set('tipo_propiedad')}><option value="">—</option>{CAPTACION_TIPOS_PROPIEDAD.map((o) => <option key={o}>{o}</option>)}</select>
        </div>
        <div>
          <label className="kibah-label">Operación</label>
          <select className="kibah-input" value={f.operacion} onChange={set('operacion')}><option value="">—</option>{CAPTACION_OPERACIONES.map((o) => <option key={o} value={o}>{o === 'venta' ? 'Venta' : 'Renta'}</option>)}</select>
        </div>
        {catalogos.isAdmin && (
          <div>
            <label className="kibah-label">Asesor</label>
            <select className="kibah-input" value={f.asesor_id} onChange={set('asesor_id')}>
              <option value="">Sin asignar</option>
              {!catalogos.asesores.some((a) => a.id === catalogos.userId) && <option value={catalogos.userId}>Yo</option>}
              {catalogos.asesores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </div>
        )}
      </div>
    </Modal>
  )
}
