import { WHAAPY_CAMPO_VALOR, WHAAPY_CONVERSACIONES_LIMIT } from '@/lib/utils/constants'
import { whaapyFetch, WhaapyError, type WhaapyContact } from './client'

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
  /** Id del agente de Whaapy asignado (assignedTo.agentId). */
  agenteId: string | null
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
    agenteId: str(obj(c.assignedTo).agentId),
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

async function pedirLista(params: Record<string, string>): Promise<{ lista: ConversacionResumen[]; hasMore: boolean }> {
  const qs = new URLSearchParams(params).toString()
  const rutas = rutaLista ? [rutaLista, ...RUTAS_LISTA.filter((r) => r !== rutaLista)] : [...RUTAS_LISTA]
  let ultimoError: unknown = null
  for (const ruta of rutas) {
    try {
      const body = await whaapyFetch<Record<string, unknown>>(`${ruta}?${qs}`)
      const lista = extraerLista(body)
      if (!lista) continue
      rutaLista = ruta
      return {
        lista: lista.map(normalizarConversacion).filter((c): c is ConversacionResumen => !!c),
        hasMore: obj(body.meta).hasMore === true,
      }
    } catch (err) {
      ultimoError = err
    }
  }
  throw ultimoError ?? new Error('Whaapy no regresó la lista de conversaciones')
}

/** Bandeja de Whaapy, las más recientes primero. */
export async function listConversaciones(search?: string | null): Promise<ConversacionResumen[]> {
  const params: Record<string, string> = { limit: String(WHAAPY_CONVERSACIONES_LIMIT) }
  if (search) params.search = search
  const { lista } = await pedirLista(params)
  return lista.sort((a, b) => (b.actualizada ?? '').localeCompare(a.actualizada ?? ''))
}

/** Una página de todas las conversaciones (paginación por offset de Whaapy, máx. 100). */
export function listConversacionesPagina(offset: number, limit: number) {
  return pedirLista({ limit: String(limit), offset: String(offset) })
}

/** Una conversación por id (GET /conversations/v1/{id}). */
export async function getConversacion(id: string): Promise<ConversacionResumen | null> {
  const body = await whaapyFetch<Record<string, unknown>>(`/conversations/v1/${encodeURIComponent(id)}`)
  return normalizarConversacion(body.data ?? body)
}

export interface AgenteWhaapy {
  id: string
  nombre: string | null
  email: string | null
}

/** Agentes del equipo de Whaapy (GET /team/v1, scope team:read). */
export async function listAgentes(): Promise<AgenteWhaapy[]> {
  const body = await whaapyFetch<Record<string, unknown>>('/team/v1')
  const lista = Array.isArray(body.agents) ? body.agents : Array.isArray(body.data) ? body.data : []
  return lista
    .map((raw) => {
      const a = obj(raw)
      const id = str(a.id)
      return id ? { id, nombre: str(a.name), email: str(a.email) } : null
    })
    .filter((a): a is AgenteWhaapy => !!a)
}

export interface ContactoDetalle {
  contacto: WhaapyContact
  /** Conversación más reciente del contacto (para saber a qué agente está asignado). */
  conversacionId: string | null
}

/** Un contacto con sus conversaciones (GET /contacts/v1/{id}). null si ya no existe en Whaapy. */
export async function getContactoDetalle(id: string): Promise<ContactoDetalle | null> {
  let body: Record<string, unknown>
  try {
    body = await whaapyFetch<Record<string, unknown>>(`/contacts/v1/${encodeURIComponent(id)}`)
  } catch (err) {
    if (err instanceof WhaapyError && err.status === 404) return null
    throw err
  }
  const c = obj(body.contact ?? body.data ?? body) as Partial<WhaapyContact>
  if (typeof c.id !== 'string') return null
  const convs = (Array.isArray(body.conversations) ? body.conversations : []).map(obj)
  convs.sort((a, b) => (str(b.last_message_at) ?? '').localeCompare(str(a.last_message_at) ?? ''))
  return {
    contacto: { ...c, tags: Array.isArray(c.tags) ? c.tags : [] } as WhaapyContact,
    conversacionId: str(convs[0]?.id),
  }
}
