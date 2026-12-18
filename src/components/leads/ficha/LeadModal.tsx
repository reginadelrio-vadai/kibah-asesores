'use client'

import { useState } from 'react'
import { Archive, ArchiveRestore, Building2, CalendarCheck, Contact, FileCheck, FileSignature, ListTodo, Loader2, MessageCircle, Phone } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Tabs, type TabItem } from '@/components/ui/Tabs'
import { useLeadDetalle } from '@/hooks/useLeadDetalle'
import { useLeadWhaapyRefresh } from '@/hooks/useLeadWhaapyRefresh'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatHace } from '@/lib/utils/fechas'
import { estaAbandonado } from '@/lib/utils/abandono'
import type { LeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { PropiedadesTab } from './PropiedadesTab'
import { TareasNotasTab } from './TareasNotasTab'
import { WhatsappTab } from './WhatsappTab'
import { ExpedienteTab } from './ExpedienteTab'
import { CotizacionTab } from './CotizacionTab'
import { WhaapyContactoTab } from '@/components/whaapy/WhaapyContactoTab'
import { CitasTab } from './CitasTab'

export type LeadTabId = 'propiedades' | 'tareas' | 'citas' | 'whatsapp' | 'datos' | 'expediente' | 'cotizacion'
type TabId = LeadTabId
const TAB_IDS: readonly string[] = ['propiedades', 'tareas', 'citas', 'whatsapp', 'datos', 'expediente', 'cotizacion']

/** Valida el ?tab= de la URL. */
export function parseLeadTab(v: string | null): LeadTabId | undefined {
  return v && TAB_IDS.includes(v) ? (v as LeadTabId) : undefined
}

interface LeadModalProps {
  leadId: string
  catalogos: LeadsCatalogos
  onClose: () => void
  /** El lead cambió (etapa, asesor, tareas...): refrescar la lista de atrás. */
  onChanged: () => void
  toast: (msg: string, type?: 'success' | 'error' | 'warning') => void
  /** Pestaña con la que abre (p. ej. 'whatsapp' desde "Ver conversaciones"). */
  tabInicial?: LeadTabId
}

export function LeadModal({ leadId, catalogos, onClose, onChanged, toast, tabInicial }: LeadModalProps) {
  const { detalle, error, reload } = useLeadDetalle(leadId)
  const [tab, setTab] = useState<TabId>(tabInicial ?? 'propiedades')
  const [saving, setSaving] = useState(false)

  const lead = detalle?.lead
  const pendientes = detalle?.tareas.filter((t) => !t.completada).length ?? 0

  const tabs: TabItem<TabId>[] = [
    { id: 'propiedades', label: 'Propiedades', icon: Building2, badge: detalle?.desarrollos.length || null },
    { id: 'tareas', label: 'Tareas y notas', icon: ListTodo, badge: pendientes || null },
    { id: 'citas', label: 'Citas', icon: CalendarCheck },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, badge: lead?.no_leido ? '•' : null },
    { id: 'datos', label: 'Datos Whaapy', icon: Contact },
    { id: 'expediente', label: 'Expediente', icon: FileCheck, badge: detalle?.documentos.length || null },
    { id: 'cotizacion', label: 'Cotización', icon: FileSignature },
  ]

  const abandonado = estaAbandonado(lead?.campana ?? null)

  const actualizar = async (body: Record<string, unknown>, ok: string, ruta = '', method = 'PATCH') => {
    setSaving(true)
    try {
      const r = await apiFetch<{ aviso?: string }>(`/api/leads/${leadId}${ruta}`, { method, body: jsonBody(body) })
      await reload()
      onChanged()
      toast(r.aviso ?? ok, r.aviso ? 'warning' : 'success')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo guardar', 'error')
    } finally {
      setSaving(false)
    }
  }

  const changed = async (msg?: string, type: 'success' | 'error' | 'warning' = 'success') => {
    await reload()
    onChanged()
    if (msg) toast(msg, type)
  }

  // Al abrir, trae de Whaapy lo nuevo del lead (etapa, asesor, motivo, rango, notas) y refresca si cambió.
  const desdeWhaapy = useLeadWhaapyRefresh(leadId, catalogos.whaapy, () => void changed('Lead actualizado con la información de Whaapy'))

  const etapaColor = catalogos.etapas.find((e) => e.id === lead?.etapa_id)?.color

  const headerExtra = lead && (
    <div className="flex flex-wrap items-center gap-2">
      {desdeWhaapy && (
        <span className="inline-flex items-center gap-1 text-xs text-text-tertiary">
          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
          Revisando Whaapy…
        </span>
      )}
      {saving && <Loader2 className="h-4 w-4 animate-spin text-text-tertiary" strokeWidth={1.5} />}
      <select
        className="kibah-input !h-9 !w-52 font-medium"
        style={{ borderColor: etapaColor }}
        value={lead.etapa_id}
        disabled={saving}
        onChange={(e) => actualizar({ etapa_id: e.target.value }, 'Etapa actualizada')}
        aria-label="Etapa"
      >
        {catalogos.etapas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
      </select>
      {catalogos.isAdmin && (
        <select
          className="kibah-input !h-9 !w-44"
          value={lead.asesor_id ?? ''}
          disabled={saving}
          onChange={(e) => actualizar({ asesor_id: e.target.value || null }, 'Lead reasignado')}
          aria-label="Asesor"
        >
          <option value="">Sin asignar</option>
          {lead.asesor_id && !catalogos.asesores.some((a) => a.id === lead.asesor_id) && <option value={lead.asesor_id}>{lead.asesor_nombre ?? 'Asesor actual'}</option>}
          {catalogos.asesores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </select>
      )}
      <button
        type="button"
        className="kibah-btn-secondary !h-9"
        disabled={saving}
        onClick={() => actualizar(
          { abandonado: !abandonado },
          abandonado ? 'Lead reactivado' : 'Lead enviado a abandonados',
          '/abandono',
          'POST'
        )}
        title={abandonado ? 'Quitar el tag de abandonado' : 'Poner el tag de abandonado (se oculta del pipeline)'}
      >
        {abandonado ? <ArchiveRestore className="h-4 w-4" strokeWidth={1.5} /> : <Archive className="h-4 w-4" strokeWidth={1.5} />}
        {abandonado ? 'Reactivar' : 'Abandonar'}
      </button>
    </div>
  )

  return (
    <Modal
      width={1040}
      onClose={onClose}
      title={lead?.nombre ?? 'Lead'}
      subtitle={lead && (
        <span className="flex flex-wrap items-center gap-3">
          {lead.telefono && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" strokeWidth={1.5} />{lead.telefono}</span>}
          {lead.email && <span>{lead.email}</span>}
          <span>Última actividad {formatHace(lead.ultima_actividad_at)}</span>
          {(lead.campana || lead.origen) && (
            <span className="max-w-md truncate" title={lead.campana ?? lead.origen ?? ''}>Origen: {lead.campana ?? lead.origen}</span>
          )}
        </span>
      )}
      headerExtra={headerExtra}
    >
      {error && <p className="kibah-error">{error}</p>}
      {!detalle && !error && (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      )}
      {detalle && (
        <>
          <Tabs tabs={tabs} value={tab} onChange={setTab} />
          <div className="pt-4">
            {tab === 'propiedades' && <PropiedadesTab detalle={detalle} onChanged={changed} toast={toast} />}
            {tab === 'tareas' && <TareasNotasTab detalle={detalle} onChanged={changed} toast={toast} />}
            {tab === 'citas' && <CitasTab detalle={detalle} onChanged={changed} toast={toast} />}
            {tab === 'whatsapp' && <WhatsappTab lead={detalle.lead} whaapy={catalogos.whaapy} onChanged={changed} toast={toast} />}
            {tab === 'datos' && <WhaapyContactoTab apiUrl={`/api/leads/${leadId}/whaapy-contacto`} toast={toast} onChanged={() => void changed()} />}
            {tab === 'expediente' && <ExpedienteTab detalle={detalle} onChanged={changed} toast={toast} />}
            {tab === 'cotizacion' && <CotizacionTab detalle={detalle} onChanged={changed} toast={toast} />}
          </div>
        </>
      )}
    </Modal>
  )
}
