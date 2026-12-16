import type { CITA_ESTATUS_VALORES } from '@/lib/utils/constants'

export type CitaEstatus = (typeof CITA_ESTATUS_VALORES)[number]

export interface LeadCita {
  id: string
  folio: number
  lead_id: string
  asesor_id: string | null
  fecha_at: string
  duracion_min: number
  modalidad: string
  lugar: string | null
  desarrollo_id: number | null
  estatus: CitaEstatus
  estatus_at: string | null
  notas: string | null
  /** Evento en el Google Calendar del asesor (sql/019). */
  google_event_id?: string | null
  created_at: string
}

/** Cita con nombres para listas (ficha del lead y página de Citas). */
export interface CitaListItem extends LeadCita {
  lead_nombre: string | null
  asesor_nombre: string | null
  desarrollo_nombre: string | null
}

export interface CitasConteo {
  total: number
  agendada: number
  realizada: number
  no_asistio: number
  cancelada: number
}

export interface CitasResumen {
  totales: CitasConteo
  porAsesor: (CitasConteo & { asesor_id: string | null; asesor_nombre: string | null })[]
}
