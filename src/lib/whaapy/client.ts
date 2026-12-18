import { WHAAPY_API_URL, WHAAPY_MENSAJES_LIMIT } from '@/lib/utils/constants'
import type { ChatMensaje } from '@/types/leads'
import { extraerMensajes, normalizarMensaje } from './mensajes'

/**
 * Cliente de la API de Whaapy (docs.whaapy.com). Solo servidor: usa WHAAPY_API_KEY.
 * Scopes necesarios en la API key: messages:read, messages:write, conversations:read,
 * contacts:read, contacts:write, funnels:read, funnels:write, team:read (asignación de asesores).
 */

/**
 * Status HTTP para errores de Whaapy. No usamos 502/503: Cloudflare (delante de crm.kibah.com.mx)
 * reemplaza esas respuestas por su propia página y el mensaje nunca llega al navegador.
 */
const WHAAPY_ERROR_STATUS = 424

export class WhaapyError extends Error {
  constructor(message: string, public status: number = WHAAPY_ERROR_STATUS, public code?: string) {
    super(message)
  }
}

export function whaapyConfigurado(): boolean {
  return !!process.env.WHAAPY_API_KEY
}

export async function whaapyFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = process.env.WHAAPY_API_KEY
  if (!key) throw new WhaapyError('Falta configurar WHAAPY_API_KEY en el servidor.', WHAAPY_ERROR_STATUS)

  const res = await fetch(`${WHAAPY_API_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  })

  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const code = typeof body.code === 'string' ? body.code : undefined
    if (code === '131047') {
      throw new WhaapyError('Pasaron más de 24 h desde el último mensaje del cliente: WhatsApp solo permite enviar una plantilla aprobada. Escríbele desde Whaapy con una plantilla.', 422, code)
    }
    if (res.status === 401) throw new WhaapyError('La API key de Whaapy no es válida.', WHAAPY_ERROR_STATUS)
    if (res.status === 403) throw new WhaapyError('La API key de Whaapy no tiene permiso para esta acción (revisa los scopes).', WHAAPY_ERROR_STATUS)
    if (res.status === 404) throw new WhaapyError('No encontrado en Whaapy.', 404)
    if (res.status === 429) throw new WhaapyError('Whaapy está limitando las peticiones. Intenta en un minuto.', 429)
    // Whaapy a veces responde sin "message" (o vacío): mostrar al menos el código real.
    const crudo = (typeof body.message === 'string' && body.message) || (typeof body.error === 'string' && body.error) || ''
    // Whaapy a veces regresa su SQL completo en el mensaje: no mostrarlo en pantalla.
    const msg = crudo.startsWith('Failed query') ? 'error interno de Whaapy' : crudo.slice(0, 200)
    console.error('[whaapy]', init.method ?? 'GET', path.split('?')[0], res.status, crudo.slice(0, 500) || '(sin mensaje)')
    throw new WhaapyError(msg ? `Whaapy: ${msg} (${res.status})` : `Whaapy respondió con error ${res.status}. Intenta de nuevo en un momento.`, WHAAPY_ERROR_STATUS, code)
  }
  return body as T
}

// ── Embudo (etapas) ─────────────────────────────────────────────
export interface WhaapyStage {
  id: string
  name: string
  position: number
  color: string | null
}

export async function listStages(): Promise<WhaapyStage[]> {
  const res = await whaapyFetch<{ stages: WhaapyStage[] }>('/funnel/v1/stages')
  return res.stages ?? []
}

export async function moveContactToStage(contactId: string, stageId: string | null): Promise<void> {
  await whaapyFetch(`/funnel/v1/contacts/${encodeURIComponent(contactId)}/move`, {
    method: 'POST',
    body: JSON.stringify({ stage_id: stageId }),
  })
}

// ── Contactos ───────────────────────────────────────────────────
export interface WhaapyContact {
  id: string
  phone_number: string | null
  name: string | null
  email: string | null
  tags: string[]
  /** Campos personalizados (clave-valor, sin tipo): motivo_de_compra, rango_presupuesto… */
  custom_fields?: Record<string, unknown> | null
  /** Notas internas del contacto en Whaapy (un solo texto). */
  notes?: string | null
  funnel_stage: { id: string; name: string } | null
  /** Agente de Whaapy asignado al contacto (sus conversaciones se le asignan a él). */
  assigned_agent_id?: string | null
  source: string | null
  created_at: string
  last_contact_at: string | null
}

interface ContactsPage {
  contacts: WhaapyContact[]
  pagination: { has_more: boolean; next_cursor: string | null }
}

/** 'todos': del más viejo al más nuevo (sync completo). 'recientes': los modificados más recientemente. */
export async function listContacts(cursor?: string | null, orden: 'todos' | 'recientes' = 'todos'): Promise<ContactsPage> {
  const qs = new URLSearchParams(
    orden === 'recientes'
      ? { limit: '100', sort_by: 'updated_at', sort_order: 'desc' }
      : { limit: '100', sort_by: 'created_at', sort_order: 'asc' }
  )
  if (cursor) qs.set('cursor', cursor)
  return whaapyFetch<ContactsPage>(`/contacts/v1?${qs.toString()}`)
}

/** Contactos asignados a un agente de Whaapy (POST /contacts/v1/search), de 100 en 100. */
export async function searchContactsPorAgente(agenteId: string, cursor?: string | null): Promise<ContactsPage> {
  const body: Record<string, unknown> = { filters: { assigned_agent_id: agenteId }, limit: 100 }
  if (cursor) body.cursor = cursor
  const res = await whaapyFetch<Partial<ContactsPage>>('/contacts/v1/search', { method: 'POST', body: JSON.stringify(body) })
  return {
    contacts: Array.isArray(res.contacts) ? res.contacts : [],
    pagination: { has_more: res.pagination?.has_more === true, next_cursor: res.pagination?.next_cursor ?? null },
  }
}

export async function findContactByPhone(phone: string): Promise<WhaapyContact | null> {
  const res = await whaapyFetch<ContactsPage>('/contacts/v1/search', {
    method: 'POST',
    body: JSON.stringify({ filters: { phone_number: { eq: normalizarTelefono(phone) } }, limit: 1 }),
  })
  return res.contacts?.[0] ?? null
}

// ── Conversaciones y mensajes ───────────────────────────────────
interface WhaapyConversation {
  id: string
  phoneNumber: string
  contactName: string | null
  unreadCount: number
  contact?: { id: string } | null
}

export async function getConversationByPhone(phone: string): Promise<WhaapyConversation | null> {
  try {
    const res = await whaapyFetch<{ data: WhaapyConversation }>(
      `/conversations/v1/by-phone/${encodeURIComponent(normalizarTelefono(phone))}`
    )
    return res.data ?? null
  } catch (err) {
    if (err instanceof WhaapyError && err.status === 404) return null
    throw err
  }
}

interface MessagesPage {
  /** En orden cronológico (más viejo primero). */
  data: ChatMensaje[]
  hasMore: boolean
  oldestMessageId: string | null
}

/** Mensajes de una conversación. `before` = id del más viejo ya cargado. */
export async function getMessages(conversationId: string, before?: string | null): Promise<MessagesPage> {
  const qs = new URLSearchParams({ limit: String(WHAAPY_MENSAJES_LIMIT) })
  if (before) qs.set('before', before)
  const body = await whaapyFetch<Record<string, unknown>>(`/conversations/v1/${encodeURIComponent(conversationId)}/messages?${qs.toString()}`)
  const data = extraerMensajes(body)
    .map(normalizarMensaje)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  const meta = (body.meta && typeof body.meta === 'object' ? body.meta : body.pagination ?? {}) as Record<string, unknown>
  const hasMore = meta.hasMore === true || meta.has_more === true
  const oldest = meta.oldestMessageId ?? meta.oldest_message_id
  return { data, hasMore, oldestMessageId: typeof oldest === 'string' ? oldest : (data[0]?.id ?? null) }
}

interface SendResult {
  data: { id: string; conversationId: string; content: string; status: string; createdAt: string }
}

export async function sendText(to: string, content: string): Promise<SendResult['data']> {
  const res = await whaapyFetch<SendResult>('/messages/v1', {
    method: 'POST',
    body: JSON.stringify({ to: normalizarTelefono(to), content }),
  })
  return res.data
}

/** E.164 para México: 10 dígitos → +52XXXXXXXXXX; si ya trae lada, solo se limpia. */
export function normalizarTelefono(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) return `+52${digits}`
  return `+${digits}`
}
