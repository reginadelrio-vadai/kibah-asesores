'use client'

import { formatFechaHora, formatMXN } from '@/lib/utils/fechas'
import { CAPTACION_ESTATUS_LABELS } from '@/lib/utils/constants-captacion'
import type { CaptacionColumna, CaptacionListItem } from '@/types/captacion'
import { CaptacionCard } from './CaptacionCard'
import { PasoBarra } from './PasoProgreso'

interface KanbanProps {
  columnas: CaptacionColumna[]
  mostrarAsesor: boolean
  onOpen: (id: string) => void
  onMas: (colId: string) => void
}

/** Una columna por grupo de pasos (las mismas pestañas del modal). */
export function CaptacionKanban({ columnas, mostrarAsesor, onOpen, onMas }: KanbanProps) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-3">
      {columnas.map((col) => (
        <div key={col.id} className="flex w-72 flex-shrink-0 flex-col rounded-2xl border border-border-primary bg-bg-secondary/50 p-2">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="truncate text-xs font-semibold text-text-primary">{col.label}</span>
            <span className="rounded-full bg-bg-primary px-1.5 text-[10px] font-bold text-text-secondary">{col.total}</span>
          </div>
          <div className="flex max-h-[calc(100vh-300px)] min-h-[80px] flex-col gap-2 overflow-y-auto">
            {col.captaciones.map((c) => <CaptacionCard key={c.id} captacion={c} mostrarAsesor={mostrarAsesor} onOpen={onOpen} />)}
            {col.nextCursor && (
              <button className="rounded-lg py-1.5 text-xs text-orange hover:bg-bg-primary" onClick={() => onMas(col.id)}>
                Ver más ({col.total - col.captaciones.length})
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

interface ListaProps {
  captaciones: CaptacionListItem[]
  total: number
  hasMore: boolean
  mostrarAsesor: boolean
  onOpen: (id: string) => void
  onMas: () => void
}

export function CaptacionLista({ captaciones, total, hasMore, mostrarAsesor, onOpen, onMas }: ListaProps) {
  if (captaciones.length === 0) {
    return <p className="rounded-xl border border-dashed border-border-primary p-10 text-center text-sm text-text-secondary">No hay captaciones con estos filtros.</p>
  }
  return (
    <div className="kibah-card kibah-card-flat overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border-primary text-left text-xs text-text-secondary">
            <th className="px-3 py-2 font-medium">Propietario</th>
            <th className="px-3 py-2 font-medium">Ubicación</th>
            <th className="px-3 py-2 font-medium">Precio esperado</th>
            <th className="w-52 px-3 py-2 font-medium">Avance</th>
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
              <td className="px-3 py-2.5"><PasoBarra paso={c.paso} /></td>
              <td className="px-3 py-2.5 text-text-secondary">{CAPTACION_ESTATUS_LABELS[c.estatus] ?? c.estatus}</td>
              {mostrarAsesor && <td className="px-3 py-2.5 text-text-secondary">{c.asesor_nombre ?? 'Sin asignar'}</td>}
              <td className="px-3 py-2.5 text-xs text-text-tertiary">{formatFechaHora(c.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between border-t border-border-primary px-3 py-2 text-xs text-text-secondary">
        <span>{captaciones.length} de {total}</span>
        {hasMore && <button className="text-orange hover:underline" onClick={onMas}>Cargar más</button>}
      </div>
    </div>
  )
}
