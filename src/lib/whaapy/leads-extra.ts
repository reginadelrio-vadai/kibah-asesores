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
  foto: string | null
  noLeidos: number
  estatus: string | null
  ultimoMensaje: string | null
  actualizada: string | null
  asignadoA: string | null
}

const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

/** Normaliza una conversación de GET /conversations/v1 (docs.whaapy.com/api-reference/conversations/list). */
export function normalizarConversacion(raw: unknown): ConversacionResumen | null {
  const c = obj(raw)
  const id = str(c.id)
  if (!id) return null
  const last = c.lastMessage ?? c.last_message
  const ultimo = str(c.lastMessagePreview) ?? (typeof last === 'string' ? last : str(obj(last).content) ?? str(obj(last).text))
  return {
    id,
    telefono: str(c.phoneNumber) ?? str(c.phone_number),
    nombre: str(c.contactName) ?? str(c.contact_name) ?? str(obj(c.contact).name),
    foto: str(c.profilePictureUrl),
    noLeidos: typeof c.unreadCount === 'number' ? c.unreadCount : 0,
    estatus: str(c.status),
    ultimoMensaje: ultimo,
    actualizada: str(c.lastMessageAt) ?? str(c.last_message_at) ?? str(c.updatedAt) ?? str(c.updated_at),
    asignadoA: str(obj(c.assignedTo).agentName),
  }
}

/**
 * Rutas para listar conversaciones. La documentada (GET /conversations/v1) la resuelve Whaapy como
 * "conversación con id v1" y truena con 500; se prueban variantes y se recuerda la que responde.
 */
const RUTAS_LISTA = ['/conversations/v1/', '/conversations', '/conversations/v1'] as const
let rutaLista: string | null = null

function extraerLista(body: Record<string, unknown>): unknown[] | null {
  if (Array.isArray(body.data)) return body.data
  if (Array.isArray(body.conversations)) return body.conversations
  return null
}

/** Bandeja de Whaapy, las más recientes primero. */
export async function listConversaciones(search?: string | null): Promise<ConversacionResumen[]> {
  const qs = new URLSearchParams({ limit: String(WHAAPY_CONVERSACIONES_LIMIT) })
  if (search) qs.set('search', search)
  const rutas = rutaLista ? [rutaLista, ...RUTAS_LISTA.filter((r) => r !== rutaLista)] : [...RUTAS_LISTA]
  let ultimoError: unknown = null
  for (const ruta of rutas) {
    try {
      const lista = extraerLista(await whaapyFetch<Record<string, unknown>>(`${ruta}?${qs.toString()}`))
      if (!lista) continue
      rutaLista = ruta
      return lista
        .map(normalizarConversacion)
        .filter((c): c is ConversacionResumen => !!c)
        .sort((a, b) => (b.actualizada ?? '').localeCompare(a.actualizada ?? ''))
    } catch (err) {
      ultimoError = err
    }
  }
  throw ultimoError ?? new Error('Whaapy no regresó la lista de conversaciones')
}

/** Una conversación por id (GET /conversations/v1/{id}). */
export async function getConversacion(id: string): Promise<ConversacionResumen | null> {
  const body = await whaapyFetch<Record<string, unknown>>(`/conversations/v1/${encodeURIComponent(id)}`)
  return normalizarConversacion(body.data ?? body)
}
