import { WHAAPY_CAMPO_VALOR, WHAAPY_CONVERSACIONES_LIMIT } from '@/lib/utils/constants'
import { whaapyFetch } from './client'

/**
 * Whaapy no tiene valor por etapa ni "deals": el valor del cliente se guarda como
 * campo personalizado del contacto (PATCH /contacts/v1/{id}, custom_fields se combina).
 */
export async function setValorContacto(contactId: string, valor: number | null): Promise<void> {
  await whaapyFetch(`/contacts/v1/${encodeURIComponent(contactId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ custom_fields: { [WHAAPY_CAMPO_VALOR]: valor ?? 0 } }),
  })
}

export interface ConversacionResumen {
  id: string
  telefono: string | null
  nombre: string | null
  noLeidos: number
  estatus: string | null
  ultimoMensaje: string | null
  actualizada: string | null
}

const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)

function normalizar(raw: unknown): ConversacionResumen | null {
  if (!raw || typeof raw !== 'object') return null
  const c = raw as Record<string, unknown>
  const id = str(c.id)
  if (!id) return null
  const last = (c.lastMessage ?? c.last_message ?? null) as Record<string, unknown> | string | null
  const ultimo = typeof last === 'string' ? last : last && typeof last === 'object' ? str(last.content) ?? str(last.text) : null
  return {
    id,
    telefono: str(c.phoneNumber) ?? str(c.phone_number),
    nombre: str(c.contactName) ?? str(c.contact_name),
    noLeidos: typeof c.unreadCount === 'number' ? c.unreadCount : 0,
    estatus: str(c.status),
    ultimoMensaje: ultimo,
    actualizada: str(c.lastMessageAt) ?? str(c.last_message_at) ?? str(c.updatedAt) ?? str(c.updated_at),
  }
}

/** Conversaciones activas de la bandeja de Whaapy (GET /conversations/v1). */
export async function listConversaciones(search?: string | null): Promise<ConversacionResumen[]> {
  const qs = new URLSearchParams({ status: 'active', limit: String(WHAAPY_CONVERSACIONES_LIMIT) })
  if (search) qs.set('search', search)
  const body = await whaapyFetch<Record<string, unknown>>(`/conversations/v1?${qs.toString()}`)
  const data = Array.isArray(body.data) ? body.data : Array.isArray(body.conversations) ? body.conversations : []
  return data.map(normalizar).filter((c): c is ConversacionResumen => !!c)
}
