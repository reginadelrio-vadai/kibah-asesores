'use client'

import { AlertTriangle, Archive, ArchiveRestore, CalendarClock, MessageCircle } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { diasDesde, formatFechaHora, formatMXNCorto } from '@/lib/utils/fechas'
import { estaAbandonado } from '@/lib/utils/abandono'
import { LEAD_ALERTA_DIAS_DEFAULT } from '@/lib/utils/constants'
import type { LeadEtapa, LeadListItem } from '@/types/leads'

interface LeadCardProps {
  lead: LeadListItem
  etapa?: LeadEtapa
  mostrarAsesor: boolean
  onOpen: (id: string) => void
  /** Botón rápido para abandonar (true) o reactivar (false) el lead. */
  onAbandonar?: (lead: LeadListItem, abandonar: boolean) => void
}

export function LeadCard({ lead, etapa, mostrarAsesor, onOpen, onAbandonar }: LeadCardProps) {
  const dias = diasDesde(lead.ultima_actividad_at)
  const abandonado = estaAbandonado(lead.campana)
  const alerta = etapa?.alerta_dias ?? (etapa ? null : LEAD_ALERTA_DIAS_DEFAULT)
  const sinTocar = !abandonado && alerta !== null && dias >= alerta && lead.tareas_pendientes === 0
  const AccionIcon = abandonado ? ArchiveRestore : Archive

  return (
    <div className="group relative">
      <button
        type="button"
        draggable
        onDragStart={(e) => { e.dataTransfer.setData('text/lead-id', lead.id); e.dataTransfer.effectAllowed = 'move' }}
        onClick={() => onOpen(lead.id)}
        className={`kibah-card kibah-card-flat block w-full cursor-pointer p-3 text-left transition-shadow hover:shadow-md ${abandonado ? 'opacity-60' : ''}`}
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
          {abandonado && <Pill icon={Archive}>Abandonado</Pill>}
          {lead.no_leido && <Pill color="green" icon={MessageCircle}>Sin leer</Pill>}
          {lead.tareas_vencidas > 0 && <Pill color="red" icon={AlertTriangle}>{lead.tareas_vencidas} vencida{lead.tareas_vencidas > 1 ? 's' : ''}</Pill>}
          {lead.proxima_tarea_at && lead.tareas_vencidas === 0 && <Pill color="blue" icon={CalendarClock}>{formatFechaHora(lead.proxima_tarea_at)}</Pill>}
          {sinTocar && <Pill color="amber">{dias} días sin tocar</Pill>}
          {lead.motivo && <Pill>{lead.motivo}</Pill>}
        </div>
        {mostrarAsesor && <div className="mt-2 truncate pr-8 text-[11px] text-text-secondary">{lead.asesor_nombre ?? 'Sin asignar'}</div>}
      </button>
      {onAbandonar && (
        <button
          type="button"
          onClick={() => onAbandonar(lead, !abandonado)}
          className="absolute bottom-2 right-2 rounded-md border border-border-primary bg-bg-primary p-1.5 text-text-tertiary opacity-0 transition-opacity hover:border-orange hover:text-orange focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          title={abandonado ? 'Reactivar lead' : 'Mandar a abandonados'}
          aria-label={abandonado ? 'Reactivar lead' : 'Mandar a abandonados'}
        >
          <AccionIcon className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      )}
    </div>
  )
}
