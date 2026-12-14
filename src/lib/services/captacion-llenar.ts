import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'
import { getConversationByPhone, getMessages, whaapyConfigurado } from '@/lib/whaapy/client'
import {
  CAPTACION_LLENAR_MAX_MENSAJES,
  CAPTACION_LLENAR_MODEL,
  CAPTACION_OPERACIONES,
  CAPTACION_ORIGENES,
  CAPTACION_SITUACIONES,
  CAPTACION_TIPOS_PROPIEDAD,
} from '@/lib/utils/constants'
import { CAPTACION_CAMPOS_IA, CAPTACION_CAMPOS_IA_NUMERICOS } from '@/lib/utils/constants-captacion'
import type { Captacion, SugerenciaCampo } from '@/types/captacion'
import type { ChatMensaje } from '@/types/leads'

export class LlenarError extends Error {
  constructor(message: string, public status = 400) {
    super(message)
  }
}

// Todos opcionales (null = el chat no lo dice). Sin min/max: los structured outputs no los aceptan.
const salidaSchema = z.object({
  propietario: z.string().nullable(),
  email: z.string().nullable(),
  origen: z.string().nullable(),
  colonia: z.string().nullable(),
  calle: z.string().nullable(),
  alcaldia: z.string().nullable(),
  precio_esperado: z.number().nullable(),
  tipo_propiedad: z.string().nullable(),
  operacion: z.string().nullable(),
  situacion: z.string().nullable(),
  estado: z.string().nullable(),
  codigo_postal: z.string().nullable(),
  horario_contacto: z.string().nullable(),
  precio_renta: z.number().nullable(),
  superficie_construida: z.number().nullable(),
  m2_habitables: z.number().nullable(),
  recamaras: z.number().nullable(),
  banos: z.number().nullable(),
  estacionamientos: z.number().nullable(),
  orientacion: z.string().nullable(),
  caracteristicas: z.string().nullable(),
})

const SYSTEM_PROMPT = `Eres asistente de captación de Kibah, una inmobiliaria en CDMX. Recibes la conversación de WhatsApp entre un asesor de Kibah y el propietario de un inmueble que quiere vender o rentar. Extrae los datos del inmueble y del propietario para llenar la ficha de captación.

Reglas:
- Solo usa lo que dice la conversación. Si un dato no aparece, regresa null. No inventes.
- precio_esperado: número en pesos mexicanos sin formato (ej. "3.5 millones" → 3500000).
- origen: una de ${CAPTACION_ORIGENES.join(', ')} (cómo se enteró de Kibah), o null.
- tipo_propiedad: una de ${CAPTACION_TIPOS_PROPIEDAD.join(', ')}, o null.
- operacion: "venta" o "renta", o null.
- situacion: "desocupada", "habilitada" o "rentada", o null.
- precio_renta: renta mensual en pesos, número sin formato, o null.
- superficie_construida, m2_habitables: metros cuadrados como número, o null.
- recamaras, banos, estacionamientos: números (medio baño = 0.5), o null.
- estado: entidad federativa (ej. "CDMX", "Estado de México"); codigo_postal: 5 dígitos; horario_contacto: cuándo prefiere que lo contacten.
- caracteristicas: notas breves en español de lo que no cubren los otros campos (amenidades, estado de conservación), o null.`

/** Últimos mensajes de la conversación con el propietario, del más viejo al más nuevo. */
async function leerChat(c: Captacion): Promise<ChatMensaje[]> {
  let conversationId = c.whaapy_conversation_id
  if (!conversationId) {
    const conv = await getConversationByPhone(c.telefono as string)
    if (!conv) throw new LlenarError('No hay conversación de WhatsApp con este número.', 404)
    conversationId = conv.id
  }
  let mensajes: ChatMensaje[] = []
  let before: string | null = null
  while (mensajes.length < CAPTACION_LLENAR_MAX_MENSAJES) {
    const page = await getMessages(conversationId, before)
    mensajes = [...page.data, ...mensajes]
    if (!page.hasMore || !page.oldestMessageId) break
    before = page.oldestMessageId
  }
  return mensajes.slice(-CAPTACION_LLENAR_MAX_MENSAJES)
}

function enLista(v: string | null, lista: readonly string[]): string | null {
  if (!v) return null
  const n = v.trim().toLowerCase()
  return lista.find((x) => x.toLowerCase() === n) ?? null
}

/** Lee el chat de WhatsApp y propone valores para los campos de los pasos 1 y 2. */
export async function llenarDesdeChat(c: Captacion): Promise<SugerenciaCampo[]> {
  if (!process.env.ANTHROPIC_API_KEY) throw new LlenarError('Falta configurar ANTHROPIC_API_KEY en el servidor para usar la IA.', 503)
  if (!whaapyConfigurado()) throw new LlenarError('Falta la conexión con Whaapy (WHAAPY_API_KEY).', 503)
  if (!c.telefono) throw new LlenarError('Captura el teléfono del propietario para leer su chat.', 400)

  const mensajes = (await leerChat(c)).filter((m) => m.content)
  if (mensajes.length === 0) throw new LlenarError('La conversación no tiene mensajes de texto que leer.', 404)

  const transcript = mensajes
    .map((m) => `${m.direction === 'inbound' ? 'Propietario' : 'Kibah'}: ${m.content}`)
    .join('\n')

  const client = new Anthropic()
  const message = await client.beta.messages.parse({
    model: CAPTACION_LLENAR_MODEL,
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: betaZodOutputFormat(salidaSchema) },
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: `Conversación:\n${transcript}` }],
  })
  const out = message.parsed_output
  if (message.stop_reason === 'refusal' || !out) throw new LlenarError('La IA no pudo leer la conversación. Intenta de nuevo.', 502)

  const limpio: Record<string, string | number | null> = {
    ...out,
    origen: enLista(out.origen, CAPTACION_ORIGENES),
    tipo_propiedad: enLista(out.tipo_propiedad, CAPTACION_TIPOS_PROPIEDAD),
    operacion: enLista(out.operacion, CAPTACION_OPERACIONES),
    situacion: enLista(out.situacion, CAPTACION_SITUACIONES),
  }
  // Números: solo positivos; los precios sin centavos.
  for (const k of CAPTACION_CAMPOS_IA_NUMERICOS) {
    const v = out[k]
    limpio[k] = typeof v === 'number' && v > 0 ? (k.startsWith('precio') ? Math.round(v) : v) : null
  }
  return Object.keys(CAPTACION_CAMPOS_IA)
    .map((campo) => ({ campo, valor: limpio[campo] }))
    .filter((s): s is SugerenciaCampo => s.valor !== null && s.valor !== undefined && String(s.valor).trim() !== '')
    .map((s) => (typeof s.valor === 'string' ? { ...s, valor: s.valor.trim() } : s))
}
