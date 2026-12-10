'use client'

import { Pill } from '@/components/ui/Pill'
import { formatFechaHora, formatHace, formatMXN } from '@/lib/utils/fechas'
import type { LeadEtapa, LeadListItem } from '@/types/leads'

interface Props {
  leads: LeadListItem[]
  etapas: LeadEtapa[]
  total: number
  hasMore: boolean
  mostrarAsesor: boolean
  onOpen: (id: string) => void
  onMas: () => void
}

export function LeadsLista({ leads, etapas, total, hasMore, mostrarAsesor, onOpen, onMas }: Props) {
  const byId = new Map(etapas.map((e) => [e.id, e]))
  return (
    <div className="kibah-card kibah-card-flat overflow-hidden">
      <div className="overflow-x-auto">
        <table className="kibah-table w-full text-sm">
          <thead>
            <tr>
              <th>Prospecto</th><th>Etapa</th><th>Presupuesto</th><th>Motivo</th>
              {mostrarAsesor && <th>Asesor</th>}
              <th>Próxima actividad</th><th>Última actividad</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => {
              const etapa = byId.get(l.etapa_id)
              return (
                <tr key={l.id} className="cursor-pointer" onClick={() => onOpen(l.id)}>
                  <td>
                    <div className="font-medium text-text-primary">{l.nombre}</div>
                    <div className="text-[11px] text-text-tertiary">{l.telefono ?? l.email ?? ''}</div>
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <span className="h-2 w-2 rounded-full" style={{ background: etapa?.color }} />{etapa?.nombre ?? l.etapa_id}
                    </span>
                  </td>
                  <td>{formatMXN(l.presupuesto)}</td>
                  <td>{l.motivo ?? '—'}</td>
                  {mostrarAsesor && <td>{l.asesor_nombre ?? 'Sin asignar'}</td>}
                  <td>
                    {l.tareas_vencidas > 0
                      ? <Pill color="red">{l.tareas_vencidas} vencida{l.tareas_vencidas > 1 ? 's' : ''}</Pill>
                      : l.proxima_tarea_at ? formatFechaHora(l.proxima_tarea_at) : <span className="text-text-tertiary">Sin actividad</span>}
                  </td>
                  <td>{formatHace(l.ultima_actividad_at)}{l.no_leido && <Pill color="green" className="ml-1">Sin leer</Pill>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {leads.length === 0 && <p className="p-8 text-center text-sm text-text-secondary">No hay leads con estos filtros.</p>}
      <div className="flex items-center justify-between border-t border-border-primary px-4 py-2 text-xs text-text-secondary">
        <span>{leads.length} de {total}</span>
        {hasMore && <button className="text-orange hover:underline" onClick={onMas}>Cargar más</button>}
      </div>
    </div>
  )
}
