'use client'

import { useState } from 'react'
import { Loader2, RotateCcw } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { PctInput } from '@/components/finanzas/PctInput'
import { SociosEditor } from '@/components/finanzas/SociosEditor'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { erroresReparto, pctKibah } from '@/lib/utils/comisiones'
import { ESQUEMAS_COBRO } from '@/lib/utils/constants'
import type { RepartoFila, Socio } from '@/types/finanzas'

interface Props {
  fila: RepartoFila
  onClose: () => void
  onSaved: (fila: RepartoFila, msg: string) => void
  onError: (msg: string) => void
}

/** Edita el reparto de un desarrollo: % de comisión, asesor, director, captación, socios y esquema. */
export function RepartoModal({ fila, onClose, onSaved, onError }: Props) {
  const [f, setF] = useState({
    pct_comision: fila.pct_comision,
    pct_asesor: fila.pct_asesor,
    pct_director: fila.pct_director,
    pct_captacion: fila.pct_captacion,
    esquema_cobro: fila.esquema_cobro ?? '',
    notas: fila.notas ?? '',
  })
  const [socios, setSocios] = useState<Socio[]>(fila.socios)
  const [saving, setSaving] = useState(false)
  const invalido = erroresReparto({ ...f, socios })
  const kibah = pctKibah(f)

  const guardar = async () => {
    setSaving(true)
    try {
      const r = await apiFetch<{ data: RepartoFila }>(`/api/reparto/${fila.desarrollo_id}`, {
        method: 'PUT',
        body: jsonBody({ ...f, socios: socios.map((s) => ({ nombre: s.nombre.trim(), pct: Number(s.pct) || 0 })) }),
      })
      onSaved(r.data, 'Reparto guardado')
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  const restablecer = async () => {
    setSaving(true)
    try {
      const r = await apiFetch<{ data: RepartoFila }>(`/api/reparto/${fila.desarrollo_id}`, { method: 'DELETE' })
      onSaved(r.data, 'Reparto restablecido al default')
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo restablecer')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={fila.nombre_kibah ?? `Desarrollo #${fila.desarrollo_id}`}
      subtitle={fila.nombre_desarrollador ?? undefined}
      onClose={onClose}
      width={620}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {fila.configurado ? (
            <button className="kibah-btn-secondary" onClick={restablecer} disabled={saving}><RotateCcw className="h-4 w-4" strokeWidth={1.5} />Usar default</button>
          ) : <span />}
          <div className="flex gap-2">
            <button className="kibah-btn-secondary" onClick={onClose} disabled={saving}>Cancelar</button>
            <button className="kibah-btn-primary" onClick={guardar} disabled={saving || !!invalido}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Guardar
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <PctInput
            label="Comisión"
            nullable
            value={f.pct_comision}
            placeholder={fila.pct_comision_desarrollo !== null ? String(fila.pct_comision_desarrollo) : '—'}
            hint="Vacío = la del desarrollo"
            onChange={(v) => setF((p) => ({ ...p, pct_comision: v }))}
          />
          <PctInput label="Asesor" value={f.pct_asesor} onChange={(v) => setF((p) => ({ ...p, pct_asesor: v ?? 0 }))} />
          <PctInput label="Director" value={f.pct_director} onChange={(v) => setF((p) => ({ ...p, pct_director: v ?? 0 }))} />
          <PctInput label="Captación" value={f.pct_captacion} onChange={(v) => setF((p) => ({ ...p, pct_captacion: v ?? 0 }))} />
        </div>
        <p className="rounded-lg bg-bg-secondary px-3 py-2 text-xs text-text-secondary">
          Asesor, director y captación son % de la comisión. A Kibah le queda <b className={kibah < 0 ? 'text-red-500' : 'text-text-primary'}>{kibah}%</b>, que se reparte entre socios:
        </p>
        <SociosEditor socios={socios} onChange={setSocios} />
        <div>
          <label className="kibah-label">Esquema de cobro</label>
          <SearchableSelect options={[...ESQUEMAS_COBRO]} value={f.esquema_cobro} onChange={(v) => setF((p) => ({ ...p, esquema_cobro: v }))} placeholder="Elegir esquema" otroLabel="Otro esquema (escribir)" />
        </div>
        <div>
          <label className="kibah-label">Notas</label>
          <textarea className="kibah-input min-h-[70px]" value={f.notas} onChange={(e) => setF((p) => ({ ...p, notas: e.target.value }))} />
        </div>
        {invalido && <p className="kibah-error">{invalido}</p>}
      </div>
    </Modal>
  )
}
