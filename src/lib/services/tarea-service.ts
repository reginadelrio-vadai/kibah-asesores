import { createEvent, deleteEvent, updateEvent } from '@/lib/google/calendar'
import { getTokenByUserId } from '@/lib/dal/google-tokens'
import * as tareasDal from '@/lib/dal/lead-tareas'
import { touchLead } from '@/lib/dal/leads'
import { APP_TIMEZONE, TAREA_RECORDATORIO_MIN } from '@/lib/utils/constants'
import type { LeadTarea } from '@/types/leads'

export interface TareaInput {
  lead_id: string | null
  lead_nombre?: string | null
  titulo: string
  tipo: string
  vence_at: string
  duracion_min: number
  recordatorio_google: boolean
  descripcion: string | null
  origen: string
}

export interface TareaResult {
  tarea: LeadTarea
  /** Aviso cuando la tarea se guardó pero no se pudo poner en Google Calendar. */
  aviso?: string
}

function finDe(inicio: string, minutos: number): string {
  return new Date(new Date(inicio).getTime() + minutos * 60_000).toISOString()
}

function tituloEvento(t: { tipo: string; titulo: string }, leadNombre?: string | null): string {
  return leadNombre ? `${t.tipo}: ${t.titulo} · ${leadNombre}` : `${t.tipo}: ${t.titulo}`
}

function avisoSinGoogle(propio: boolean): string {
  return propio
    ? 'La tarea se guardó, pero no tienes Google Calendar conectado. Conéctalo en Calendario para recibir el recordatorio.'
    : 'La tarea se guardó, pero el asesor no tiene Google Calendar conectado: no le llegará el recordatorio hasta que lo conecte en Calendario.'
}

/**
 * El evento siempre vive en el calendario del dueño de la tarea (asesor_id), sin importar quién
 * la cree o la cambie: el servidor guarda el refresh token de Google de cada usuario conectado.
 */
async function crearEvento(duenoId: string, propio: boolean, t: TareaInput): Promise<{ id?: string; aviso?: string }> {
  const token = await getTokenByUserId(duenoId)
  if (!token) return { aviso: avisoSinGoogle(propio) }
  try {
    const ev = await createEvent(duenoId, {
      title: tituloEvento(t, t.lead_nombre),
      start: t.vence_at,
      end: finDe(t.vence_at, t.duracion_min),
      description: t.descripcion ?? undefined,
      timeZone: APP_TIMEZONE,
      reminders: [{ method: 'popup', minutes: TAREA_RECORDATORIO_MIN }],
    })
    return { id: ev.id }
  } catch (err) {
    return { aviso: `La tarea se guardó, pero Google Calendar respondió: ${err instanceof Error ? err.message : 'error'}` }
  }
}

/** La tarea queda a nombre de `asesorId` (dueño del lead o quien la crea). */
export async function crearTarea(userId: string, asesorId: string, input: TareaInput): Promise<TareaResult> {
  const tarea = await tareasDal.createTarea({
    lead_id: input.lead_id,
    asesor_id: asesorId,
    titulo: input.titulo,
    tipo: input.tipo,
    vence_at: input.vence_at,
    duracion_min: input.duracion_min,
    recordatorio_google: input.recordatorio_google,
    descripcion: input.descripcion,
    origen: input.origen,
    created_by: userId,
  })
  if (input.lead_id) await touchLead(input.lead_id)

  if (!input.recordatorio_google) return { tarea }
  const ev = await crearEvento(asesorId, asesorId === userId, input)
  if (!ev.id) return { tarea, aviso: ev.aviso }
  const conEvento = await tareasDal.updateTarea(tarea.id, { google_event_id: ev.id })
  return { tarea: conEvento }
}

export interface TareaPatch {
  completada?: boolean
  vence_at?: string
  titulo?: string
  tipo?: string
  descripcion?: string | null
}

export async function actualizarTarea(_userId: string, tarea: LeadTarea, patch: TareaPatch): Promise<TareaResult> {
  const cambios: Partial<LeadTarea> = { ...patch }
  if (patch.completada !== undefined) cambios.completada_at = patch.completada ? new Date().toISOString() : null

  const actualizada = await tareasDal.updateTarea(tarea.id, cambios)
  if (tarea.lead_id) await touchLead(tarea.lead_id)

  let aviso: string | undefined
  const moverEvento = tarea.google_event_id && tarea.asesor_id && (patch.vence_at || patch.titulo || patch.tipo)
  if (moverEvento && tarea.google_event_id && tarea.asesor_id) {
    try {
      const inicio = patch.vence_at ?? tarea.vence_at
      await updateEvent(tarea.asesor_id, tarea.google_event_id, {
        title: tituloEvento({ tipo: patch.tipo ?? tarea.tipo, titulo: patch.titulo ?? tarea.titulo }),
        start: inicio,
        end: finDe(inicio, tarea.duracion_min),
        timeZone: APP_TIMEZONE,
      })
    } catch {
      aviso = 'Se guardó el cambio, pero no se pudo mover el evento en Google Calendar.'
    }
  }
  return { tarea: actualizada, aviso }
}

export async function eliminarTarea(_userId: string, tarea: LeadTarea): Promise<{ aviso?: string }> {
  await tareasDal.deleteTarea(tarea.id)
  if (tarea.google_event_id && tarea.asesor_id) {
    try {
      await deleteEvent(tarea.asesor_id, tarea.google_event_id)
    } catch {
      return { aviso: 'Se borró la tarea, pero el evento sigue en Google Calendar.' }
    }
  }
  return {}
}
