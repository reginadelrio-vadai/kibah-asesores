import { CAPTACION_ETAPA_WHAAPY, CAPTACION_TAG } from '@/lib/utils/constants'
import { CAPTACION_SYNC_PAGE } from '@/lib/utils/constants-captacion'
import { WhaapyError, findContactByPhone, listStages, normalizarTelefono, whaapyFetch, type WhaapyContact } from './client'

interface ContactsPage {
  contacts: WhaapyContact[]
  pagination: { has_more: boolean; next_cursor: string | null }
}

/** Contactos de Whaapy con el tag de captación (POST /contacts/v1/search). */
export async function searchContactosCaptacion(cursor?: string | null): Promise<ContactsPage> {
  const body: Record<string, unknown> = {
    filters: { tags: { any: [CAPTACION_TAG, 'captación', 'Captacion', 'Captación'] } },
    limit: CAPTACION_SYNC_PAGE,
  }
  if (cursor) body.cursor = cursor
  const res = await whaapyFetch<Partial<ContactsPage>>('/contacts/v1/search', { method: 'POST', body: JSON.stringify(body) })
  return {
    contacts: Array.isArray(res.contacts) ? res.contacts : [],
    pagination: { has_more: res.pagination?.has_more === true, next_cursor: res.pagination?.next_cursor ?? null },
  }
}

/** Un contacto por id (GET /contacts/v1/{id}). La respuesta puede venir como {contact} o directa. */
export async function getContacto(id: string): Promise<WhaapyContact | null> {
  const res = await whaapyFetch<Record<string, unknown>>(`/contacts/v1/${encodeURIComponent(id)}`)
  const c = (res.contact ?? res.data ?? res) as Partial<WhaapyContact>
  if (!c || typeof c.id !== 'string') return null
  return { ...c, tags: Array.isArray(c.tags) ? c.tags : [] } as WhaapyContact
}

const normalizar = (s: string) => s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function tieneTagCaptacion(c: { tags?: unknown }): boolean {
  return Array.isArray(c.tags) && c.tags.some((t) => typeof t === 'string' && normalizar(t) === CAPTACION_TAG)
}

/** La etapa "Captación" del embudo de Whaapy (propietarios, no compradores). */
export function esEtapaCaptacion(nombre: string | null | undefined): boolean {
  return !!nombre && normalizar(nombre) === CAPTACION_ETAPA_WHAAPY
}

/** Id de la etapa "Captación" del embudo de Whaapy; null si no existe. */
export async function etapaCaptacionId(): Promise<string | null> {
  return (await listStages()).find((s) => esEtapaCaptacion(s.name))?.id ?? null
}

export interface ContactoCaptacion {
  telefono: string
  nombre: string | null
  email: string | null
  stageId: string | null
  agenteId: string | null
}

/**
 * Crea el contacto del propietario con el tag de captación y en la etapa "Captación".
 * Si el teléfono ya existe en Whaapy (409), le agrega el tag y lo mueve a esa etapa sin quitarle sus otros tags.
 */
export async function crearContactoCaptacion(c: ContactoCaptacion): Promise<string> {
  const body: Record<string, unknown> = { phone_number: normalizarTelefono(c.telefono), tags: [CAPTACION_TAG], source: 'api' }
  if (c.nombre) body.name = c.nombre
  if (c.email) body.email = c.email
  if (c.stageId) body.funnel_stage_id = c.stageId
  if (c.agenteId) body.assigned_agent_id = c.agenteId
  try {
    const res = await whaapyFetch<{ contact?: Partial<WhaapyContact> }>('/contacts/v1', { method: 'POST', body: JSON.stringify(body) })
    if (typeof res.contact?.id === 'string') return res.contact.id
  } catch (err) {
    if (!(err instanceof WhaapyError) || !/409|duplica|existe/i.test(err.message)) throw err
  }
  const existente = await findContactByPhone(c.telefono)
  if (!existente) throw new WhaapyError('Whaapy no regresó el contacto creado.')
  const patch: Record<string, unknown> = { add_tags: [CAPTACION_TAG] }
  if (c.stageId) patch.funnel_stage_id = c.stageId
  await whaapyFetch(`/contacts/v1/${encodeURIComponent(existente.id)}`, { method: 'PATCH', body: JSON.stringify(patch) })
  return existente.id
}

interface WhaapyAgente { id: string; name: string | null; email: string | null }

/** Nombre de un usuario de Whaapy (updated_by del webhook) con GET /team/v1. */
export async function nombreUsuarioWhaapy(userId: string | null): Promise<string | null> {
  if (!userId) return null
  try {
    const res = await whaapyFetch<{ agents?: WhaapyAgente[] }>('/team/v1')
    const a = (Array.isArray(res.agents) ? res.agents : []).find((x) => x.id === userId)
    return a ? a.name?.trim() || a.email || null : null
  } catch {
    // Sin permiso team:read o Whaapy caído: se guarda el id y la UI muestra "Usuario de Whaapy".
    return null
  }
}
