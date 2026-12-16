'use client'

import { useState } from 'react'
import { Check, Pencil, Trash2, UserX, X } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatFechaHora } from '@/lib/utils/fechas'
import { CITA_ESTATUS, CITA_ESTATUS_LABELS } from '@/lib/utils/constants'
import type { CitaListItem } from '@/types/citas'
import { CITA_COLOR, mensajeCita, type CitaAvisoTipo } from './citaColores'

interface Props {
  cita: CitaListItem
  onEditar: () => void
  onChanged: (msg: string, tipo: CitaAvisoTipo) => void
  onError: (msg: string) => void
}

/** Una cita del lead con acciones rápidas de estatus. */
export function CitaItem({ cita, onEditar, onChanged, onError }: Props) {
  const [busy, setBusy] = useState(false)

  const accion = async (fn: () => Promise<{ aviso?: string; etapa?: string }>, ok: string) => {
    setBusy(true)
    try {
      onChanged(...mensajeCita(ok, await fn()))
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo actualizar la cita')
    } finally {
      setBusy(false)
    }
  }
  const estatus = (s: string) => accion(() => apiFetch<{ aviso?: string; etapa?: string }>(`/api/citas/${cita.id}`, { method: 'PATCH', body: jsonBody({ estatus: s }) }), `Cita: ${CITA_ESTATUS_LABELS[s]}`)
  const borrar = () => {
    if (!window.confirm('¿Borrar esta cita? Ya no contará en el análisis.')) return
    void accion(() => apiFetch<{ aviso?: string }>(`/api/citas/${cita.id}`, { method: 'DELETE' }), 'Cita borrada')
  }

  return (
    <li className="rounded-xl border border-border-primary p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-text-primary">{formatFechaHora(cita.fecha_at)} · {cita.duracion_min} min</p>
          <p className="text-xs text-text-secondary">
            {cita.modalidad}{cita.desarrollo_nombre ? ` · ${cita.desarrollo_nombre}` : ''}{cita.lugar ? ` · ${cita.lugar}` : ''}
            {cita.asesor_nombre ? ` · ${cita.asesor_nombre}` : ''}
          </p>
        </div>
        <Pill color={CITA_COLOR[cita.estatus]}>{CITA_ESTATUS_LABELS[cita.estatus]}</Pill>
      </div>
      {cita.notas && <p className="mt-2 whitespace-pre-wrap text-sm text-text-secondary">{cita.notas}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {cita.estatus === CITA_ESTATUS.AGENDADA && (
          <>
            <button className="kibah-btn-primary !py-1 text-xs" disabled={busy} onClick={() => estatus(CITA_ESTATUS.REALIZADA)}><Check className="h-3.5 w-3.5" strokeWidth={1.5} />Realizada</button>
            <button className="kibah-btn-secondary !py-1 text-xs" disabled={busy} onClick={() => estatus(CITA_ESTATUS.NO_ASISTIO)}><UserX className="h-3.5 w-3.5" strokeWidth={1.5} />No asistió</button>
            <button className="kibah-btn-secondary !py-1 text-xs" disabled={busy} onClick={() => estatus(CITA_ESTATUS.CANCELADA)}><X className="h-3.5 w-3.5" strokeWidth={1.5} />Cancelada</button>
          </>
        )}
        <button className="kibah-btn-secondary !py-1 text-xs" disabled={busy} onClick={onEditar}><Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />Editar</button>
        <button className="kibah-btn-secondary !py-1 text-xs" disabled={busy} onClick={borrar}><Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />Borrar</button>
      </div>
    </li>
  )
}
