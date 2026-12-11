'use client'

import { CheckCircle2, Circle, HandCoins, Pencil, Users } from 'lucide-react'
import { Pill, type PillColor } from '@/components/ui/Pill'
import { calcularReparto } from '@/lib/utils/comisiones'
import { formatMXN } from '@/lib/utils/fechas'
import { OPERACION_ESTATUS, OPERACION_ESTATUS_LABELS } from '@/lib/utils/constants'
import type { OperacionConNombres } from '@/types/finanzas'
import { RepartoDesglose } from './RepartoDesglose'
import { formatFecha } from './fecha'

const ESTATUS_COLOR: Record<string, PillColor> = { pendiente: 'amber', cobrada: 'green', cancelada: 'slate' }

interface Props {
  op: OperacionConNombres
  busy: boolean
  onEdit: () => void
  onAccion: (accion: 'cobrada' | 'reparto_pagado', valor: boolean) => void
}

export function OperacionCard({ op, busy, onEdit, onAccion }: Props) {
  const m = calcularReparto(op)
  const cancelada = op.estatus === OPERACION_ESTATUS.CANCELADA
  const cobrada = op.estatus === OPERACION_ESTATUS.COBRADA
  const dato = (label: string, valor: React.ReactNode) => (
    <div><div className="text-[10px] uppercase tracking-wide text-text-tertiary">{label}</div><div className="text-xs font-medium text-text-primary">{valor}</div></div>
  )

  return (
    <div className={`kibah-card kibah-card-flat p-4 ${cancelada ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-text-primary">{op.cliente}</span>
            <Pill color={ESTATUS_COLOR[op.estatus] ?? 'slate'}>{OPERACION_ESTATUS_LABELS[op.estatus] ?? op.estatus}</Pill>
            {op.reparto_pagado && <Pill color="blue" icon={Users}>Reparto pagado</Pill>}
          </div>
          <div className="mt-0.5 truncate text-xs text-text-secondary">
            {[op.propiedad, op.unidad && `Unidad ${op.unidad}`, op.desarrollador].filter(Boolean).join(' · ') || 'Sin propiedad'}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wide text-text-tertiary">Valor</div>
          <div className="text-base font-bold text-text-primary">{formatMXN(op.valor_operacion)}</div>
        </div>
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="grid grid-cols-2 content-start gap-3 sm:grid-cols-3">
          {dato('Apartado', formatFecha(op.fecha_apartado))}
          {dato('Cobro estimado', formatFecha(op.fecha_cobro_estimada ?? op.fecha_entrega))}
          {dato('Comisión', `${op.pct_comision}%`)}
          {dato('Asesor', op.asesor_nombre ?? '—')}
          {dato('Director', op.director_nombre ?? '—')}
          {dato('Captación', op.captador_nombre ?? '—')}
          <div className="col-span-2 sm:col-span-3">{dato('Esquema de cobro', op.esquema_cobro ?? '—')}</div>
        </div>
        <div className="rounded-xl border border-border-primary px-3 py-1">
          <RepartoDesglose
            montos={m}
            pcts={{ asesor: op.pct_asesor, director: op.pct_director, captacion: op.pct_captacion }}
            nombres={{ asesor: op.asesor_nombre, director: op.director_nombre, captacion: op.captador_nombre }}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-border-primary pt-3">
        {!cancelada && (
          <>
            <button className={cobrada ? 'kibah-btn-secondary' : 'kibah-btn-primary'} disabled={busy} onClick={() => onAccion('cobrada', !cobrada)}>
              <HandCoins className="h-4 w-4" strokeWidth={1.5} />{cobrada ? 'Marcar por cobrar' : 'Marcar como cobrada'}
            </button>
            <button className="kibah-btn-secondary" disabled={busy} onClick={() => onAccion('reparto_pagado', !op.reparto_pagado)}>
              {op.reparto_pagado ? <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.5} /> : <Circle className="h-4 w-4" strokeWidth={1.5} />}
              Reparto pagado
            </button>
          </>
        )}
        <button className="kibah-btn-secondary" onClick={onEdit}><Pencil className="h-4 w-4" strokeWidth={1.5} />Editar</button>
      </div>
    </div>
  )
}
