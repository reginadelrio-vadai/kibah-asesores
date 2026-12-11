import type { ChatMensaje } from '@/types/leads'

/**
 * Normaliza un mensaje de Whaapy a ChatMensaje. La API no siempre trae los mismos
 * campos (plantillas, botones, multimedia, camelCase vs snake_case), así que se toma
 * el primer campo que exista y nunca se devuelve un objeto donde la UI espera texto.
 */

type Raw = Record<string, unknown>

const pick = (o: Raw, ...keys: string[]): unknown => {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k]
  return undefined
}

const str = (v: unknown): string | null => {
  if (typeof v === 'string') return v || null
  if (typeof v === 'number') return String(v)
  return null
}

/** Texto legible de content/body/text, aunque venga como objeto ({ text }, { body }, { caption }…). */
function texto(v: unknown): string | null {
  const s = str(v)
  if (s !== null) return s
  if (v && typeof v === 'object') {
    const o = v as Raw
    return str(pick(o, 'text', 'body', 'caption', 'title', 'name')) ?? texto(pick(o, 'text', 'body'))
  }
  return null
}

function fecha(v: unknown): string {
  if (typeof v === 'number') return new Date(v < 1e12 ? v * 1000 : v).toISOString()
  if (typeof v === 'string' && !Number.isNaN(new Date(v).getTime())) return v
  return new Date().toISOString()
}

function direccion(o: Raw): ChatMensaje['direction'] {
  const d = str(pick(o, 'direction', 'type_direction'))?.toLowerCase()
  if (d === 'outbound' || d === 'outgoing' || d === 'out' || d === 'sent') return 'outbound'
  if (d === 'inbound' || d === 'incoming' || d === 'in' || d === 'received') return 'inbound'
  const fromMe = pick(o, 'fromMe', 'from_me', 'isFromMe', 'is_from_me')
  return fromMe === true ? 'outbound' : 'inbound'
}

export function normalizarMensaje(raw: unknown, i: number): ChatMensaje {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Raw
  const media = pick(o, 'mediaUrl', 'media_url', 'media')
  return {
    id: str(pick(o, 'id', 'messageId', 'message_id', 'wamid')) ?? `msg-${i}`,
    content: texto(pick(o, 'content', 'body', 'text', 'message')),
    messageType: str(pick(o, 'messageType', 'message_type', 'type')) ?? 'mensaje',
    direction: direccion(o),
    status: str(pick(o, 'status')),
    sentByAi: pick(o, 'sentByAi', 'sent_by_ai', 'isAi', 'is_ai') === true,
    mediaUrl: str(media) ?? (media && typeof media === 'object' ? str((media as Raw).url) : null),
    timestamp: fecha(pick(o, 'timestamp', 'createdAt', 'created_at', 'sentAt', 'sent_at')),
  }
}

/** Saca la lista de mensajes de la respuesta, venga como data: [...], data: { messages }, o messages: [...]. */
export function extraerMensajes(body: unknown): unknown[] {
  if (Array.isArray(body)) return body
  if (!body || typeof body !== 'object') return []
  const o = body as Raw
  if (Array.isArray(o.data)) return o.data
  if (o.data && typeof o.data === 'object') {
    const d = o.data as Raw
    if (Array.isArray(d.messages)) return d.messages
  }
  if (Array.isArray(o.messages)) return o.messages
  return []
}
