'use client'

import { AlertTriangle, CalendarClock, MessageCircle } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { diasDesde, formatFechaHora, formatMXNCorto } from '@/lib/utils/fechas'
import { LEAD_ALERTA_DIAS_DEFAULT } from '@/lib/utils/constants'
import type { LeadEtapa, LeadListItem } from '@/types/leads'

interface LeadCardProps {
  lead: LeadListItem
  etapa?: LeadEtapa
  mostrarAsesor: boolean
  onOpen: (id: string) => void
}

export function LeadCard({ lead, etapa, mostrarAsesor, onOpen }: LeadCardProps) {
  const dias = diasDesde(lead.ultima_actividad_at)
  const alerta = etapa?.alerta_dias ?? (etapa ? null : LEAD_ALERTA_DIAS_DEFAULT)
  const sinTocar = alerta !== null && dias >= alerta && lead.tareas_pendientes === 0

  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => { e.dataTransfer.setData('text/lead-id', lead.id); e.dataTransfer.effectAllowed = 'move' }}
      onClick={() => onOpen(lead.id)}
      className="kibah-card kibah-card-flat block w-full cursor-pointer p-3 text-left transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-text-primary">{lead.nombre}</div>
          <div className="truncate text-[11px] text-text-tertiary">{lead.telefono ?? lead.email ?? '—'}</div>
        </div>
        {lead.valor ? (
          <span className="text-xs font-bold text-text-primary" title="Valor en pipeline">{formatMXNCorto(Number(lead.valor))}</span>
        ) : lead.presupuesto ? (
          <span className="text-xs text-text-secondary" title="Presupuesto (sin valor capturado)">{formatMXNCorto(Number(lead.presupuesto))}</span>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {lead.no_leido && <Pill color="green" icon={MessageCircle}>Sin leer</Pill>}
        {lead.tareas_vencidas > 0 && <Pill color="red" icon={AlertTriangle}>{lead.tareas_vencidas} vencida{lead.tareas_vencidas > 1 ? 's' : ''}</Pill>}
        {lead.proxima_tarea_at && lead.tareas_vencidas === 0 && <Pill color="blue" icon={CalendarClock}>{formatFechaHora(lead.proxima_tarea_at)}</Pill>}
        {sinTocar && <Pill color="amber">{dias} días sin tocar</Pill>}
        {lead.motivo && <Pill>{lead.motivo}</Pill>}
      </div>
      {mostrarAsesor && <div className="mt-2 truncate text-[11px] text-text-secondary">{lead.asesor_nombre ?? 'Sin asignar'}</div>}
    </button>
  )
}
