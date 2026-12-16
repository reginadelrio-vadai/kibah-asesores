import { NextResponse } from 'next/server'
import * as dal from '@/lib/dal/lead-citas'
import { touchLead } from '@/lib/dal/leads'
import { requireLeadAccess, isLeadAccessError, type LeadAccess } from '@/lib/auth/lead-auth'
import { CITA_DURACION_DEFAULT_MIN, CITA_ESTATUS } from '@/lib/utils/constants'
import type { CitaEstatus, LeadCita } from '@/types/citas'
import type { Lead } from '@/types/leads'

export interface CitaDatos {
  fecha_at: string
  duracion_min?: number
  modalidad: string
  lugar?: string | null
  desarrollo_id?: number | null
  notas?: string | null
  estatus?: CitaEstatus
}

/** La cita es del asesor del lead (o de quien la registra si el lead no tiene asesor). */
export async function crearCita(lead: Lead, userId: string, d: CitaDatos): Promise<LeadCita> {
  const estatus = d.estatus ?? CITA_ESTATUS.AGENDADA
  const cita = await dal.createCita({
    lead_id: lead.id,
    asesor_id: lead.asesor_id ?? userId,
    fecha_at: d.fecha_at,
    duracion_min: d.duracion_min ?? CITA_DURACION_DEFAULT_MIN,
    modalidad: d.modalidad,
    lugar: d.lugar ?? null,
    desarrollo_id: d.desarrollo_id ?? null,
    notas: d.notas ?? null,
    estatus,
    estatus_at: estatus === CITA_ESTATUS.AGENDADA ? null : new Date().toISOString(),
    created_by: userId,
  })
  await touchLead(lead.id)
  return cita
}

/** Cambia datos o estatus; `estatus_at` guarda cuándo se marcó realizada / no asistió / cancelada. */
export async function actualizarCita(cita: LeadCita, d: Partial<CitaDatos>): Promise<LeadCita> {
  const patch: Partial<LeadCita> = {}
  if (d.fecha_at !== undefined) patch.fecha_at = d.fecha_at
  if (d.duracion_min !== undefined) patch.duracion_min = d.duracion_min
  if (d.modalidad !== undefined) patch.modalidad = d.modalidad
  if (d.lugar !== undefined) patch.lugar = d.lugar
  if (d.desarrollo_id !== undefined) patch.desarrollo_id = d.desarrollo_id
  if (d.notas !== undefined) patch.notas = d.notas
  if (d.estatus !== undefined && d.estatus !== cita.estatus) {
    patch.estatus = d.estatus
    patch.estatus_at = d.estatus === CITA_ESTATUS.AGENDADA ? null : new Date().toISOString()
  }
  if (Object.keys(patch).length === 0) return cita
  const actualizada = await dal.updateCita(cita.id, patch)
  await touchLead(cita.lead_id)
  return actualizada
}

/** Sesión + cita de un lead visible para el usuario (Dirección/Gerencia: todas; asesor: las de sus leads). */
export async function requireCitaAccess(id: string): Promise<{ cita: LeadCita; access: LeadAccess } | NextResponse> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Cita no encontrada' }, { status: 404 })
  const cita = await dal.getCitaById(id)
  if (!cita) return NextResponse.json({ error: 'Cita no encontrada' }, { status: 404 })
  const access = await requireLeadAccess(cita.lead_id)
  if (isLeadAccessError(access)) return access
  return { cita, access }
}
