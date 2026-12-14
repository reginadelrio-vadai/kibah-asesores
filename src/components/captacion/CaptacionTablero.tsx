'use client'

import { useState } from 'react'
import { formatFechaHora, formatMXN } from '@/lib/utils/fechas'
import { CAPTACION_ESTATUS_LABELS, etapaCaptacion } from '@/lib/utils/constants-captacion'
import type { CaptacionColumna, CaptacionListItem } from '@/types/captacion'
import { CaptacionCard, DRAG_TYPE } from './CaptacionCard'

interface Props {
  captaciones: CaptacionListItem[]
  total: number
  hasMore: boolean
  mostrarAsesor: boolean
  onOpen: (id: string) => void
  onMas: () => void
}

function Vacio() {
  return <p className="rounded-xl border border-dashed border-border-primary p-10 text-center text-sm text-text-secondary">No hay captaciones con estos filtros.</p>
}

function Pie({ mostradas, total, hasMore, onMas }: { mostradas: number; total: number; hasMore: boolean; onMas: () => void }) {
  return (
    <div className="flex items-center justify-between px-3 py-2 text-xs text-text-secondary">
      <span>{mostradas} de {total}</span>
      {hasMore && <button className="text-orange hover:underline" onClick={onMas}>Cargar más</button>}
    </div>
  )
}

interface PipelineProps {
  columnas: CaptacionColumna[]
  mostrarAsesor: boolean
  onOpen: (id: string) => void
  onMover: (id: string, etapa: string) => void
  onMas: (etapa: string) => void
}

/** Pipeline de captación: se arrastra la tarjeta a otra columna para cambiar la etapa. */
export function CaptacionPipeline({ columnas, mostrarAsesor, onOpen, onMover, onMas }: PipelineProps) {
  const [sobre, setSobre] = useState<string | null>(null)
  return (
    <div className="flex gap-3 overflow-x-auto pb-3">
      {columnas.map((col) => {
        const etapa = etapaCaptacion(col.etapa)
        return (
          <div
            key={col.etapa}
            onDragOver={(e) => { e.preventDefault(); setSobre(col.etapa) }}
            onDragLeave={() => setSobre((s) => (s === col.etapa ? null : s))}
            onDrop={(e) => {
              e.preventDefault()
              setSobre(null)
              const id = e.dataTransfer.getData(DRAG_TYPE)
              if (id) onMover(id, col.etapa)
            }}
            className={`flex w-72 flex-shrink-0 flex-col rounded-2xl border p-2 transition-colors ${sobre === col.etapa ? 'border-orange bg-orange/5' : 'border-border-primary bg-bg-secondary/50'}`}
          >
            <div className="mb-2 flex items-center gap-2 px-1">
              <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: etapa.color }} />
              <span className="truncate text-xs font-semibold text-text-primary">{etapa.label}</span>
              <span className="rounded-full bg-bg-primary px-1.5 text-[10px] font-bold text-text-secondary">{col.total}</span>
            </div>
            <div className="flex max-h-[calc(100vh-380px)] min-h-[80px] flex-col gap-2 overflow-y-auto">
              {col.captaciones.map((c) => <CaptacionCard key={c.id} captacion={c} mostrarAsesor={mostrarAsesor} onOpen={onOpen} />)}
              {col.nextCursor && (
                <button className="rounded-lg py-1.5 text-xs text-orange hover:bg-bg-primary" onClick={() => onMas(col.etapa)}>
                  Ver más ({col.total - col.captaciones.length})
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function CaptacionLista({ captaciones, total, hasMore, mostrarAsesor, onOpen, onMas }: Props) {
  if (captaciones.length === 0) return <Vacio />
  return (
    <div className="kibah-card kibah-card-flat overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border-primary text-left text-xs text-text-secondary">
            <th className="px-3 py-2 font-medium">Propietario</th>
            <th className="px-3 py-2 font-medium">Ubicación</th>
            <th className="px-3 py-2 font-medium">Precio esperado</th>
            <th className="px-3 py-2 font-medium">Tipo</th>
            <th className="px-3 py-2 font-medium">Etapa</th>
            <th className="px-3 py-2 font-medium">Estatus</th>
            {mostrarAsesor && <th className="px-3 py-2 font-medium">Asesor</th>}
            <th className="px-3 py-2 font-medium">Alta</th>
          </tr>
        </thead>
        <tbody>
          {captaciones.map((c) => (
            <tr key={c.id} className="cursor-pointer border-b border-border-primary last:border-0 hover:bg-bg-secondary/60" onClick={() => onOpen(c.id)}>
              <td className="px-3 py-2.5">
                <div className="font-medium text-text-primary">{c.propietario}</div>
                <div className="text-[11px] text-text-tertiary">{c.telefono ?? '—'}</div>
              </td>
              <td className="px-3 py-2.5 text-text-secondary">{[c.calle, c.colonia].filter(Boolean).join(', ') || '—'}</td>
              <td className="px-3 py-2.5 text-text-primary">{c.precio_esperado ? formatMXN(c.precio_esperado) : '—'}</td>
              <td className="px-3 py-2.5 text-text-secondary">{[c.tipo_propiedad, c.operacion && c.operacion.charAt(0).toUpperCase() + c.operacion.slice(1)].filter(Boolean).join(' · ') || '—'}</td>
              <td className="px-3 py-2.5">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-text-secondary">
                  <span className="h-2 w-2 rounded-full" style={{ background: etapaCaptacion(c.etapa).color }} />{etapaCaptacion(c.etapa).label}
                </span>
              </td>
              <td className="px-3 py-2.5 text-text-secondary">{CAPTACION_ESTATUS_LABELS[c.estatus] ?? c.estatus}</td>
              {mostrarAsesor && <td className="px-3 py-2.5 text-text-secondary">{c.asesor_nombre ?? 'Sin asignar'}</td>}
              <td className="px-3 py-2.5 text-xs text-text-tertiary">{formatFechaHora(c.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-border-primary"><Pie mostradas={captaciones.length} total={total} hasMore={hasMore} onMas={onMas} /></div>
    </div>
  )
}
