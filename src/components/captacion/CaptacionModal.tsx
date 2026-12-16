'use client'

import { useState } from 'react'
import { Loader2, Phone } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Tabs } from '@/components/ui/Tabs'
import { WhatsappTab } from '@/components/leads/ficha/WhatsappTab'
import { WhaapyContactoTab } from '@/components/whaapy/WhaapyContactoTab'
import { useCaptacionDetalle } from '@/hooks/useCaptacionDetalle'
import type { LeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { formatHace } from '@/lib/utils/fechas'
import { CAPTACION_ESTATUS, CAPTACION_ETAPAS } from '@/lib/utils/constants'
import { CAPTACION_ESTATUS_LABELS, type CaptacionTabId } from '@/lib/utils/constants-captacion'
import { InfoInicialTab } from './pasos/InfoInicialTab'
import { ServiciosTab } from './pasos/ServiciosTab'
import { DocumentosTab } from './pasos/DocumentosTab'
import { ContratoTab } from './pasos/ContratoTab'
import { GrabacionTab } from './pasos/GrabacionTab'
import { FichaTab } from './pasos/FichaTab'
import { PublicacionTab } from './pasos/PublicacionTab'
import { TAB_INICIAL, tabsCaptacion } from './tabsCaptacion'
import type { ToastFn } from './types'

interface Props {
  captacionId: string
  catalogos: LeadsCatalogos
  onClose: () => void
  onChanged: () => void
  toast: ToastFn
}

/** Modal de una captación: pestañas independientes que el asesor llena en el orden que quiera. */
export function CaptacionModal({ captacionId, catalogos, onClose, onChanged, toast }: Props) {
  const { detalle, error, reload, guardar: patch } = useCaptacionDetalle(captacionId)
  const [tabActual, setTab] = useState<CaptacionTabId>(TAB_INICIAL)
  const [saving, setSaving] = useState(false)

  const c = detalle?.captacion

  const guardar = async (body: Record<string, unknown>, ok?: string): Promise<boolean> => {
    setSaving(true)
    try {
      await patch(body)
      onChanged()
      if (ok) toast(ok)
      return true
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo guardar', 'error')
      return false
    } finally {
      setSaving(false)
    }
  }

  const changed = async (msg?: string) => {
    await reload()
    onChanged()
    if (msg) toast(msg)
  }

  const headerExtra = c && (
    <div className="flex flex-wrap items-center gap-2">
      {saving && <Loader2 className="h-4 w-4 animate-spin text-text-tertiary" strokeWidth={1.5} />}
      <select className="kibah-input !h-9 !w-52" value={c.etapa} disabled={saving} onChange={(e) => guardar({ etapa: e.target.value }, 'Etapa actualizada')} aria-label="Etapa del pipeline">
        {CAPTACION_ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
      </select>
      <select className="kibah-input !h-9 !w-36" value={c.estatus} disabled={saving} onChange={(e) => guardar({ estatus: e.target.value }, 'Estatus actualizado')} aria-label="Estatus">
        {Object.values(CAPTACION_ESTATUS).map((s) => <option key={s} value={s}>{CAPTACION_ESTATUS_LABELS[s]}</option>)}
      </select>
      {catalogos.isAdmin && (
        <select className="kibah-input !h-9 !w-44" value={c.asesor_id ?? ''} disabled={saving} onChange={(e) => guardar({ asesor_id: e.target.value || null }, 'Captación reasignada')} aria-label="Asesor">
          <option value="">Sin asignar</option>
          {c.asesor_id && !catalogos.asesores.some((a) => a.id === c.asesor_id) && <option value={c.asesor_id}>{c.asesor_nombre ?? 'Asesor actual'}</option>}
          {catalogos.asesores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </select>
      )}
    </div>
  )

  const props = detalle ? { detalle, guardar, onChanged: changed, toast } : null

  return (
    <Modal
      width={1080}
      onClose={onClose}
      title={c ? `Captación · ${c.propietario}` : 'Captación'}
      subtitle={c && (
        <span className="flex flex-wrap items-center gap-3">
          {c.telefono && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" strokeWidth={1.5} />{c.telefono}</span>}
          {c.colonia && <span>{c.colonia}</span>}
          <span>Folio {c.folio}</span>
          <span>Actualizada {formatHace(c.updated_at)}</span>
        </span>
      )}
      headerExtra={headerExtra}
    >
      {error && <p className="kibah-error">{error}</p>}
      {!detalle && !error && (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      )}
      {c && props && (
        <>
          <Tabs tabs={tabsCaptacion({ documentos: detalle?.documentos.length })} value={tabActual} onChange={setTab} />
          <div className="pt-4">
            {tabActual === 'info' && <InfoInicialTab {...props} />}
            {tabActual === 'servicios' && <ServiciosTab {...props} />}
            {tabActual === 'documentos' && <DocumentosTab {...props} />}
            {tabActual === 'contrato' && <ContratoTab {...props} />}
            {tabActual === 'grabacion' && <GrabacionTab {...props} />}
            {tabActual === 'ficha' && <FichaTab {...props} puedeDarAlta={catalogos.isAdmin} />}
            {tabActual === 'publicacion' && <PublicacionTab {...props} />}
            {tabActual === 'whatsapp' && (
              <WhatsappTab lead={{ id: c.id }} apiUrl={`/api/captaciones/${c.id}/whatsapp`} whaapy={catalogos.whaapy} onChanged={changed} toast={toast} />
            )}
            {tabActual === 'whaapy' && <WhaapyContactoTab apiUrl={`/api/captaciones/${c.id}/whaapy-contacto`} toast={toast} onChanged={() => void changed()} />}
          </div>
        </>
      )}
    </Modal>
  )
}
