'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { hoyLocal } from '@/lib/utils/fechas'
import {
  MOVIMIENTO_CATEGORIAS_GASTO,
  MOVIMIENTO_CATEGORIAS_INGRESO,
  MOVIMIENTO_ESTATUS,
  MOVIMIENTO_TIPOS,
} from '@/lib/utils/constants'
import type { Movimiento } from '@/types/finanzas'

interface Props {
  mov: Movimiento | null
  tipoInicial: string
  onClose: () => void
  onSaved: (msg: string) => void
  onError: (msg: string) => void
}

/** Alta / edición de un ingreso o gasto. */
export function MovimientoModal({ mov, tipoInicial, onClose, onSaved, onError }: Props) {
  const [f, setF] = useState({
    tipo: mov?.tipo ?? tipoInicial,
    concepto: mov?.concepto ?? '',
    categoria: mov?.categoria ?? '',
    monto: mov?.monto ?? 0,
    fecha: mov?.fecha ?? hoyLocal(),
    estatus: mov?.estatus ?? MOVIMIENTO_ESTATUS.REALIZADO,
    notas: mov?.notas ?? '',
  })
  const [saving, setSaving] = useState(false)
  const categorias: readonly string[] = f.tipo === MOVIMIENTO_TIPOS.INGRESO ? MOVIMIENTO_CATEGORIAS_INGRESO : MOVIMIENTO_CATEGORIAS_GASTO
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: k === 'monto' ? Number(e.target.value) : e.target.value }))

  const guardar = async () => {
    setSaving(true)
    try {
      const body = jsonBody({ ...f, categoria: f.categoria || null, notas: f.notas || null })
      if (mov) await apiFetch(`/api/finanzas/movimientos/${mov.id}`, { method: 'PATCH', body })
      else await apiFetch('/api/finanzas/movimientos', { method: 'POST', body })
      onSaved(mov ? 'Movimiento actualizado' : 'Movimiento registrado')
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={mov ? 'Editar movimiento' : f.tipo === MOVIMIENTO_TIPOS.INGRESO ? 'Registrar ingreso' : 'Registrar gasto'}
      onClose={onClose}
      footer={
        <>
          <button className="kibah-btn-secondary" onClick={onClose} disabled={saving}>Cancelar</button>
          <button className="kibah-btn-primary" onClick={guardar} disabled={saving || !f.concepto.trim() || !(f.monto > 0)}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Guardar
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="kibah-label">Tipo</label>
          <select className="kibah-input" value={f.tipo} onChange={(e) => setF((p) => ({ ...p, tipo: e.target.value, categoria: '' }))}>
            <option value={MOVIMIENTO_TIPOS.INGRESO}>Ingreso</option>
            <option value={MOVIMIENTO_TIPOS.GASTO}>Gasto</option>
          </select>
        </div>
        <div>
          <label className="kibah-label">Categoría</label>
          <select className="kibah-input" value={f.categoria} onChange={set('categoria')}>
            <option value="">Sin categoría</option>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="kibah-label">Concepto</label>
          <input className="kibah-input" value={f.concepto} onChange={set('concepto')} placeholder="Ej. Pauta Meta diciembre" />
        </div>
        <div>
          <label className="kibah-label">Monto (MXN)</label>
          <input className="kibah-input text-right" type="number" min={0} step="100" value={f.monto || ''} onChange={set('monto')} />
        </div>
        <div>
          <label className="kibah-label">Fecha</label>
          <input className="kibah-input" type="date" value={f.fecha} onChange={set('fecha')} />
        </div>
        <div className="sm:col-span-2">
          <label className="kibah-label">Estatus</label>
          <div className="flex gap-2">
            {[[MOVIMIENTO_ESTATUS.REALIZADO, 'Realizado'], [MOVIMIENTO_ESTATUS.PROGRAMADO, 'Programado (aparece en el calendario)']].map(([id, l]) => (
              <button key={id} type="button" onClick={() => setF((p) => ({ ...p, estatus: id }))}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-medium ${f.estatus === id ? 'border-orange bg-orange/10 text-text-primary' : 'border-border-primary text-text-secondary'}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="kibah-label">Notas</label>
          <textarea className="kibah-input min-h-[60px]" value={f.notas} onChange={set('notas')} />
        </div>
      </div>
    </Modal>
  )
}
