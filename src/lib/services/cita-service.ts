import { NextResponse } from 'next/server'
import * as dal from '@/lib/dal/lead-citas'
import { getEtapas } from '@/lib/dal/lead-etapas'
import { touchLead } from '@/lib/dal/leads'
import { requireLeadAccess, isLeadAccessError, type LeadAccess } from '@/lib/auth/lead-auth'
import { cambiarEtapa } from '@/lib/services/lead-service'
import { borrarEventoCita, crearEventoCita, moverEventoCita } from '@/lib/services/cita-calendario'
import { CITA_DURACION_DEFAULT_MIN, CITA_ESTATUS, LEAD_ETAPA_CITA_AGENDADA, LEAD_ETAPA_CITA_CONCRETADA } from '@/lib/utils/constants'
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
  recordatorio_google?: boolean
}

export interface CitaResultado {
  cita: LeadCita
  /** Etapa a la que se movió el lead (si se movió). */
  etapa?: string
  avisos: string[]
}

/**
 * Agendada → etapa "Cita agendada"; realizada → "Cita concretada". Solo hacia adelante: si el lead
 * ya está en una etapa posterior (Apartado, Firma…) no se le regresa. También se mueve en Whaapy.
 */
async function avanzarEtapa(lead: Lead, estatus: CitaEstatus, userId: string): Promise<{ etapa?: string; aviso?: string }> {
  const destino = estatus === CITA_ESTATUS.AGENDADA ? LEAD_ETAPA_CITA_AGENDADA : estatus === CITA_ESTATUS.REALIZADA ? LEAD_ETAPA_CITA_CONCRETADA : null
  if (!destino || lead.etapa_id === destino) return {}
  const etapas = await getEtapas()
  const meta = etapas.find((e) => e.id === destino)
  const actual = etapas.find((e) => e.id === lead.etapa_id)
  if (!meta || (actual && actual.orden >= meta.orden)) return {}
  const r = await cambiarEtapa(lead, destino, userId)
  return { etapa: meta.nombre, aviso: r.aviso }
}

/** Liga el evento a la cita. Si no se puede (sql/019 sin correr), quita el evento para no dejarlo huérfano. */
async function guardarEvento(citaId: string, eventId: string, asesorId: string | null): Promise<string | undefined> {
  try {
    await dal.updateCita(citaId, { google_event_id: eventId })
    return undefined
  } catch {
    await borrarEventoCita(eventId, asesorId)
    return 'Cita guardada sin recordatorio de Google: falta correr sql/019 en Supabase.'
  }
}

/** La cita es del asesor del lead (o de quien la registra si el lead no tiene asesor). */
export async function crearCita(lead: Lead, userId: string, d: CitaDatos): Promise<CitaResultado> {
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
  const avisos: string[] = []
  if (estatus === CITA_ESTATUS.AGENDADA && d.recordatorio_google !== false) {
    const ev = await crearEventoCita(cita, lead.nombre, await dal.getNombreDesarrollo(cita.desarrollo_id), cita.asesor_id === userId)
    if (ev.aviso) avisos.push(ev.aviso)
    if (ev.id) {
      const a = await guardarEvento(cita.id, ev.id, cita.asesor_id)
      if (a) avisos.push(a)
      else cita.google_event_id = ev.id
    }
  }
  const et = await avanzarEtapa(lead, estatus, userId)
  if (et.aviso) avisos.push(et.aviso)
  return { cita, etapa: et.etapa, avisos }
}

/** Cambia datos o estatus. Cancelada quita el evento de Google; cambiar fecha/lugar lo mueve. */
export async function actualizarCita(cita: LeadCita, lead: Lead, userId: string, d: Partial<CitaDatos>): Promise<CitaResultado> {
  const patch: Partial<LeadCita> = {}
  if (d.fecha_at !== undefined) patch.fecha_at = d.fecha_at
  if (d.duracion_min !== undefined) patch.duracion_min = d.duracion_min
  if (d.modalidad !== undefined) patch.modalidad = d.modalidad
  if (d.lugar !== undefined) patch.lugar = d.lugar
  if (d.desarrollo_id !== undefined) patch.desarrollo_id = d.desarrollo_id
  if (d.notas !== undefined) patch.notas = d.notas
  const cambiaEstatus = d.estatus !== undefined && d.estatus !== cita.estatus
  if (cambiaEstatus && d.estatus) {
    patch.estatus = d.estatus
    patch.estatus_at = d.estatus === CITA_ESTATUS.AGENDADA ? null : new Date().toISOString()
  }
  if (Object.keys(patch).length === 0) return { cita, avisos: [] }

  let actualizada = await dal.updateCita(cita.id, patch)
  await touchLead(cita.lead_id)
  const avisos: string[] = []
  const eventId = cita.google_event_id
  if (eventId && actualizada.estatus === CITA_ESTATUS.CANCELADA) {
    const a = await borrarEventoCita(eventId, cita.asesor_id)
    if (a) avisos.push(a)
    else actualizada = await dal.updateCita(cita.id, { google_event_id: null })
  } else if (eventId && (patch.fecha_at || patch.duracion_min || patch.modalidad || patch.lugar !== undefined || patch.desarrollo_id !== undefined || patch.notas !== undefined)) {
    const a = await moverEventoCita(eventId, actualizada, lead.nombre, await dal.getNombreDesarrollo(actualizada.desarrollo_id))
    if (a) avisos.push(a)
  }
  let etapa: string | undefined
  if (cambiaEstatus && d.estatus) {
    const et = await avanzarEtapa(lead, d.estatus, userId)
    etapa = et.etapa
    if (et.aviso) avisos.push(et.aviso)
  }
  return { cita: actualizada, etapa, avisos }
}

/** Borra la cita y su evento de Google. */
export async function eliminarCita(cita: LeadCita): Promise<string | undefined> {
  await dal.deleteCita(cita.id)
  return cita.google_event_id ? borrarEventoCita(cita.google_event_id, cita.asesor_id) : undefined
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
