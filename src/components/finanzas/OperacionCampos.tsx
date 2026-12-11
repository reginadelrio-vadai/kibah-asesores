'use client'

import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { ESQUEMAS_COBRO, OPERACION_ESTATUS_LABELS } from '@/lib/utils/constants'
import type { FinanzasCatalogos } from '@/types/finanzas'
import type { OperacionForm } from './operacion-form'
import { PctInput } from './PctInput'
import { SociosEditor } from './SociosEditor'

interface Props {
  f: OperacionForm
  set: (patch: Partial<OperacionForm>) => void
  catalogos: FinanzasCatalogos
  editando: boolean
}

/** Campos editables de la operación (datos, reparto, fechas). */
export function OperacionCampos({ f, set, catalogos, editando }: Props) {
  const txt = (k: keyof OperacionForm, label: string, type = 'text') => (
    <div>
      <label className="kibah-label">{label}</label>
      <input className="kibah-input" type={type} value={String(f[k] ?? '')} onChange={(e) => set({ [k]: e.target.value } as Partial<OperacionForm>)} />
    </div>
  )
  const persona = (k: 'asesor_id' | 'captador_id', label: string) => (
    <div>
      <label className="kibah-label">{label}</label>
      <select className="kibah-input" value={f[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<OperacionForm>)}>
        <option value="">— Nadie —</option>
        {catalogos.personas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
      </select>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {txt('cliente', 'Cliente')}
        <div>
          <label className="kibah-label">Valor de la operación (MXN)</label>
          <input className="kibah-input text-right" type="number" min={0} step="1000" value={f.valor_operacion || ''} onChange={(e) => set({ valor_operacion: Number(e.target.value) })} />
        </div>
        {txt('propiedad', 'Propiedad')}
        {txt('unidad', 'Unidad')}
        {txt('desarrollador', 'Desarrollador')}
        <div>
          <label className="kibah-label">Director comercial</label>
          <SearchableSelect options={catalogos.directores} value={f.director_nombre} onChange={(v) => set({ director_nombre: v })} placeholder="Elegir director" />
        </div>
        {persona('asesor_id', 'Asesor')}
        {persona('captador_id', 'Captación')}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <PctInput label="Comisión" value={f.pct_comision} onChange={(v) => set({ pct_comision: v ?? 0 })} />
        <PctInput label="Asesor" value={f.pct_asesor} onChange={(v) => set({ pct_asesor: v ?? 0 })} />
        <PctInput label="Director" value={f.pct_director} onChange={(v) => set({ pct_director: v ?? 0 })} />
        <PctInput label="Captación" value={f.pct_captacion} onChange={(v) => set({ pct_captacion: v ?? 0 })} />
      </div>
      <div>
        <label className="kibah-label">Socios (reparto del restante de Kibah)</label>
        <SociosEditor socios={f.socios} onChange={(socios) => set({ socios })} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {txt('fecha_apartado', 'Fecha de apartado', 'date')}
        {txt('fecha_entrega', 'Fecha de entrega', 'date')}
        {txt('fecha_cobro_estimada', 'Cobro estimado', 'date')}
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <div>
          <label className="kibah-label">Esquema de cobro</label>
          <SearchableSelect options={[...ESQUEMAS_COBRO]} value={f.esquema_cobro} onChange={(v) => set({ esquema_cobro: v })} placeholder="Elegir esquema" otroLabel="Otro esquema (escribir)" />
        </div>
        {editando && (
          <div>
            <label className="kibah-label">Estatus</label>
            <select className="kibah-input" value={f.estatus} onChange={(e) => set({ estatus: e.target.value })}>
              {Object.entries(OPERACION_ESTATUS_LABELS).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </div>
        )}
      </div>
      <div>
        <label className="kibah-label">Notas</label>
        <textarea className="kibah-input min-h-[64px]" value={f.notas} onChange={(e) => set({ notas: e.target.value })} />
      </div>
    </div>
  )
}
