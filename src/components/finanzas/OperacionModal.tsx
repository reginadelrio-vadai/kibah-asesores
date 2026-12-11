'use client'

import { useCallback, useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { calcularReparto, erroresReparto, repartoDefault } from '@/lib/utils/comisiones'
import { hoyLocal } from '@/lib/utils/fechas'
import type { FinanzasCatalogos, Operacion, Socio } from '@/types/finanzas'
import { BuscadorRemoto, type OpcionBusqueda } from './BuscadorRemoto'
import { OperacionCampos } from './OperacionCampos'
import { RepartoDesglose } from './RepartoDesglose'
import { bodyDesdeForm, formDesdeOperacion, formVacio, type OperacionForm } from './operacion-form'

interface LeadOpcion { id: string; nombre: string; telefono: string | null; asesor_id: string | null; valor: number | null; presupuesto: number | null }
interface DesarrolloOpcion { id: number; nombre_kibah: string | null; colonia: string | null }
interface Prefill {
  desarrollo_id: number | null; propiedad: string | null; desarrollador: string | null; pct_comision: number
  pct_asesor: number; pct_director: number; pct_captacion: number; socios: Socio[]; esquema_cobro: string | null; fecha_entrega: string | null
}

interface Props {
  /** null = operación nueva. */
  op: Operacion | null
  catalogos: FinanzasCatalogos
  onClose: () => void
  onSaved: (msg: string) => void
  onError: (msg: string) => void
}

export function OperacionModal({ op, catalogos, onClose, onSaved, onError }: Props) {
  const [f, setF] = useState<OperacionForm>(() => {
    if (op) return formDesdeOperacion(op)
    const d = repartoDefault()
    return formVacio(hoyLocal(), d.socios, d)
  })
  const [saving, setSaving] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const set = useCallback((patch: Partial<OperacionForm>) => setF((p) => ({ ...p, ...patch })), [])

  const invalido = !f.cliente.trim() ? 'Falta el cliente' : erroresReparto(f)
  const montos = calcularReparto(f)
  const nombre = (id: string) => catalogos.personas.find((p) => p.id === id)?.nombre ?? null

  const mapLead = useCallback((l: LeadOpcion): OpcionBusqueda<LeadOpcion> => ({ key: l.id, label: l.nombre, sub: l.telefono, item: l }), [])
  const mapDes = useCallback((d: DesarrolloOpcion): OpcionBusqueda<DesarrolloOpcion> => ({ key: String(d.id), label: d.nombre_kibah ?? `#${d.id}`, sub: d.colonia, item: d }), [])

  const elegirLead = (l: LeadOpcion | null) => {
    if (!l) return set({ lead_id: null, lead_label: null })
    set({ lead_id: l.id, lead_label: l.nombre, cliente: f.cliente || l.nombre, asesor_id: l.asesor_id ?? f.asesor_id, valor_operacion: l.valor ?? l.presupuesto ?? f.valor_operacion })
  }

  const elegirDesarrollo = async (d: DesarrolloOpcion | null) => {
    if (!d) return set({ desarrollo_id: null })
    try {
      const { data: p } = await apiFetch<{ data: Prefill }>(`/api/finanzas/prefill?desarrollo=${d.id}`)
      set({
        desarrollo_id: p.desarrollo_id, propiedad: p.propiedad ?? '', desarrollador: p.desarrollador ?? '',
        pct_comision: p.pct_comision, pct_asesor: p.pct_asesor, pct_director: p.pct_director, pct_captacion: p.pct_captacion,
        socios: p.socios, esquema_cobro: p.esquema_cobro ?? '', fecha_entrega: p.fecha_entrega ?? '', fecha_cobro_estimada: f.fecha_cobro_estimada || p.fecha_entrega || '',
      })
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo leer el reparto del desarrollo')
    }
  }

  const guardar = async () => {
    setSaving(true)
    try {
      if (op) await apiFetch(`/api/finanzas/operaciones/${op.id}`, { method: 'PATCH', body: jsonBody(bodyDesdeForm(f, true)) })
      else await apiFetch('/api/finanzas/operaciones', { method: 'POST', body: jsonBody(bodyDesdeForm(f, false)) })
      onSaved(op ? 'Operación actualizada' : 'Operación registrada')
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  const borrar = async () => {
    if (!op) return
    setSaving(true)
    try {
      await apiFetch(`/api/finanzas/operaciones/${op.id}`, { method: 'DELETE' })
      onSaved('Operación borrada')
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo borrar')
      setSaving(false)
    }
  }

  return (
    <Modal
      title={op ? `Operación #${op.folio}` : 'Nueva operación'}
      subtitle={op ? op.cliente : 'Captura una venta que no pasó por el pipeline'}
      onClose={onClose}
      width={980}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {op ? <button className="kibah-btn-danger" onClick={() => setBorrando(true)} disabled={saving}><Trash2 className="h-4 w-4" strokeWidth={1.5} />Borrar</button> : <span />}
          <div className="flex gap-2">
            <button className="kibah-btn-secondary" onClick={onClose} disabled={saving}>Cancelar</button>
            <button className="kibah-btn-primary" onClick={guardar} disabled={saving || !!invalido}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Guardar
            </button>
          </div>
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          {!op && (
            <div className="grid gap-3 rounded-xl border border-dashed border-border-primary p-3 sm:grid-cols-2">
              <BuscadorRemoto label="Lead (opcional)" placeholder="Buscar cliente…" url="/api/finanzas/leads?q=" mapear={mapLead} seleccionado={f.lead_label} onSelect={elegirLead} />
              <BuscadorRemoto label="Desarrollo (opcional)" placeholder="Buscar desarrollo…" url="/api/leads/desarrollos/buscar?q=" mapear={mapDes} seleccionado={f.desarrollo_id ? f.propiedad || `#${f.desarrollo_id}` : null} onSelect={elegirDesarrollo} />
            </div>
          )}
          <OperacionCampos f={f} set={set} catalogos={catalogos} editando={!!op} />
        </div>
        <aside className="h-fit rounded-xl border border-border-primary p-3 lg:sticky lg:top-0">
          <div className="mb-1 text-sm font-semibold text-text-primary">Reparto</div>
          <RepartoDesglose
            montos={montos}
            pcts={{ asesor: f.pct_asesor, director: f.pct_director, captacion: f.pct_captacion }}
            nombres={{ asesor: nombre(f.asesor_id), director: f.director_nombre || null, captacion: nombre(f.captador_id) }}
          />
          {invalido && <p className="kibah-error mt-2">{invalido}</p>}
        </aside>
      </div>
      {borrando && (
        <ConfirmDialog
          title="Borrar operación"
          message="Se borra la operación. Los ingresos y gastos que generó se quedan en el flujo de efectivo sin ligar."
          confirmLabel="Borrar"
          variant="danger"
          loading={saving}
          onConfirm={borrar}
          onCancel={() => setBorrando(false)}
        />
      )}
    </Modal>
  )
}
