'use client'

import { useState } from 'react'
import { formatMXNCorto } from '@/lib/utils/fechas'
import type { KanbanColumna, LeadListItem } from '@/types/leads'
import { LeadCard } from './LeadCard'

interface Props {
  columnas: KanbanColumna[]
  mostrarAsesor: boolean
  onOpen: (id: string) => void
  onMover: (leadId: string, etapaId: string) => void
  onMas: (etapaId: string) => void
  onAbandonar: (lead: LeadListItem, abandonar: boolean) => void
}

/** Pipeline por etapa; se arrastra la tarjeta a otra columna para cambiar la etapa. */
export function LeadsKanban({ columnas, mostrarAsesor, onOpen, onMover, onMas, onAbandonar }: Props) {
  const [sobre, setSobre] = useState<string | null>(null)

  return (
    <div className="flex gap-3 overflow-x-auto pb-3">
      {columnas.map(({ etapa, leads, total, valor: monto, nextCursor }) => {
        return (
          <div
            key={etapa.id}
            onDragOver={(e) => { e.preventDefault(); setSobre(etapa.id) }}
            onDragLeave={() => setSobre((s) => (s === etapa.id ? null : s))}
            onDrop={(e) => {
              e.preventDefault()
              setSobre(null)
              const id = e.dataTransfer.getData('text/lead-id')
              if (id) onMover(id, etapa.id)
            }}
            className={`flex w-72 flex-shrink-0 flex-col rounded-2xl border p-2 transition-colors ${sobre === etapa.id ? 'border-orange bg-orange/5' : 'border-border-primary bg-bg-secondary/50'}`}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: etapa.color }} />
                <span className="truncate text-xs font-semibold text-text-primary">{etapa.nombre}</span>
                <span className="rounded-full bg-bg-primary px-1.5 text-[10px] font-bold text-text-secondary">{total}</span>
              </div>
              {monto > 0 && <span className="text-[11px] font-semibold text-text-secondary" title="Valor de los leads en esta etapa">{formatMXNCorto(monto)}</span>}
            </div>
            <div className="flex max-h-[calc(100vh-300px)] min-h-[80px] flex-col gap-2 overflow-y-auto">
              {leads.map((l) => <LeadCard key={l.id} lead={l} etapa={etapa} mostrarAsesor={mostrarAsesor} onOpen={onOpen} onAbandonar={onAbandonar} />)}
              {nextCursor && (
                <button className="rounded-lg py-1.5 text-xs text-orange hover:bg-bg-primary" onClick={() => onMas(etapa.id)}>
                  Ver más ({total - leads.length})
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
