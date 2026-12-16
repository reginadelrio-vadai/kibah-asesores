import { createEvent, deleteEvent, updateEvent } from '@/lib/google/calendar'
import { getTokenByUserId } from '@/lib/dal/google-tokens'
import { APP_TIMEZONE, CITA_RECORDATORIO_MIN } from '@/lib/utils/constants'
import type { LeadCita } from '@/types/citas'

/**
 * Evento de la cita en el Google Calendar del asesor de la cita (no de quien la captura):
 * el servidor guarda el refresh token de Google de cada usuario conectado.
 */
type CitaEvento = Pick<LeadCita, 'asesor_id' | 'fecha_at' | 'duracion_min' | 'modalidad' | 'lugar' | 'notas'>

function datos(c: CitaEvento, leadNombre: string | null, desarrollo: string | null) {
  const fin = new Date(new Date(c.fecha_at).getTime() + c.duracion_min * 60_000).toISOString()
  return {
    title: `Cita (${c.modalidad})${leadNombre ? ` · ${leadNombre}` : ''}`,
    start: c.fecha_at,
    end: fin,
    location: [desarrollo, c.lugar].filter(Boolean).join(' · ') || undefined,
    description: c.notas ?? undefined,
    timeZone: APP_TIMEZONE,
  }
}

export async function crearEventoCita(c: CitaEvento, leadNombre: string | null, desarrollo: string | null, propio: boolean): Promise<{ id?: string; aviso?: string }> {
  if (!c.asesor_id) return {}
  if (!(await getTokenByUserId(c.asesor_id))) {
    return { aviso: propio ? 'Cita guardada, pero no tienes Google Calendar conectado (conéctalo en Calendario).' : 'Cita guardada, pero el asesor no tiene Google Calendar conectado: no le llegará el recordatorio.' }
  }
  try {
    const ev = await createEvent(c.asesor_id, { ...datos(c, leadNombre, desarrollo), reminders: [{ method: 'popup', minutes: CITA_RECORDATORIO_MIN }] })
    return { id: ev.id }
  } catch (err) {
    return { aviso: `Cita guardada, pero Google Calendar respondió: ${err instanceof Error ? err.message : 'error'}` }
  }
}

export async function moverEventoCita(eventId: string, c: CitaEvento, leadNombre: string | null, desarrollo: string | null): Promise<string | undefined> {
  if (!c.asesor_id) return undefined
  try {
    await updateEvent(c.asesor_id, eventId, datos(c, leadNombre, desarrollo))
    return undefined
  } catch {
    return 'Se guardó el cambio, pero no se pudo actualizar el evento en Google Calendar.'
  }
}

export async function borrarEventoCita(eventId: string, asesorId: string | null): Promise<string | undefined> {
  if (!asesorId) return undefined
  try {
    await deleteEvent(asesorId, eventId)
    return undefined
  } catch {
    return 'No se pudo quitar el evento de Google Calendar; bórralo a mano.'
  }
}
