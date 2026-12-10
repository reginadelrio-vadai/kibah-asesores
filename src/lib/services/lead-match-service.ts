import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'
import { getDesarrolloIdsPorPrecio } from '@/lib/dal/desarrollos-precio'
import { getDesarrollosCandidatos } from '@/lib/dal/lead-desarrollos'
import {
  RECOMENDACIONES_CANDIDATOS,
  RECOMENDACIONES_MAX,
  RECOMENDACIONES_MODEL,
  RECOMENDACIONES_RANGO_ABAJO,
  RECOMENDACIONES_RANGO_ARRIBA,
} from '@/lib/utils/constants'
import type { Lead, Recomendacion } from '@/types/leads'

export class RecomendacionError extends Error {
  constructor(message: string, public status = 500) {
    super(message)
  }
}

type Candidato = Awaited<ReturnType<typeof getDesarrollosCandidatos>>[number]

// Sin min/max: los structured outputs no aceptan esas restricciones; se acotan después.
const salidaSchema = z.object({
  recomendaciones: z.array(
    z.object({
      desarrollo_id: z.number(),
      score: z.number(),
      razones: z.array(z.string()),
    })
  ),
})

const SYSTEM_PROMPT = `Eres asesor inmobiliario senior de Kibah (CDMX). Recibes el formulario de un prospecto y una lista de desarrollos (edificios) del inventario. Elige los que mejor le convienen y explica por qué, para que el asesor se los ofrezca.

Criterios, en orden: que el rango de precio de sus unidades encaje con el presupuesto; la zona que pidió; recámaras; su motivo (para inversión: unidades compactas, preventa con plusvalía, zonas con demanda de renta; para vivir: espacio, amenidades, entrega); su tiempo de compra (si es inmediato, prioriza entrega inmediata).

Reglas:
- Solo usa desarrollo_id de la lista. No inventes datos que no estén en la lista.
- score de 1 a 99: qué tan bien encaja.
- razones: 2 a 3 frases cortas en español, concretas (precio vs presupuesto, zona, entrega...).
- Devuelve como máximo ${RECOMENDACIONES_MAX}, de mejor a peor. Si ninguno encaja, devuelve la lista vacía.`

function precioRef(c: Candidato): number | null {
  return c.precio_min ?? c.precio_max
}

const norm = (s: string | null | undefined) =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Puntaje rápido para ordenar candidatos y como respaldo si no hay IA. */
function heuristica(lead: Lead, c: Candidato): { score: number; razones: string[] } {
  const razones: string[] = []
  let score = 50
  const p = precioRef(c)
  if (lead.presupuesto && p) {
    const diff = (p - lead.presupuesto) / lead.presupuesto
    score += Math.round(30 - Math.abs(diff) * 100)
    razones.push(diff <= 0 ? 'Tiene unidades dentro de su presupuesto' : `Desde ${Math.round(diff * 100)}% arriba del presupuesto (hay margen de negociación)`)
  }
  const zona = norm(lead.zona)
  if (zona && (norm(c.colonia).includes(zona) || norm(c.alcaldia).includes(zona) || zona.includes(norm(c.colonia)))) {
    score += 15
    razones.push(`En la zona que busca (${c.colonia ?? c.alcaldia})`)
  }
  if (lead.recamaras && c.recamaras_max !== null && c.recamaras_max >= lead.recamaras) {
    score += 8
    razones.push(`Tiene unidades de ${lead.recamaras} recámaras o más`)
  }
  if (norm(lead.tiempo_compra) === 'inmediato' && norm(c.tipo_preventa).includes('inmediata')) {
    score += 8
    razones.push('Entrega inmediata, coincide con su urgencia')
  }
  if (norm(lead.motivo).startsWith('inversion') && norm(c.tipo_preventa).includes('preventa')) {
    score += 5
    razones.push('Preventa: mayor plusvalía a la entrega')
  }
  return { score: Math.max(1, Math.min(99, score)), razones }
}

function toRecomendacion(c: Candidato, score: number, razones: string[]): Recomendacion {
  return {
    desarrollo_id: c.id,
    nombre_kibah: c.nombre_kibah,
    colonia: c.colonia,
    alcaldia: c.alcaldia,
    precio_min: c.precio_min,
    precio_max: c.precio_max,
    imagen_principal: c.imagen_principal,
    score: Math.max(1, Math.min(99, Math.round(score))),
    razones: razones.slice(0, 3),
  }
}

function perfil(lead: Lead): string {
  return [
    `Presupuesto: ${lead.presupuesto ? `$${Math.round(lead.presupuesto).toLocaleString('es-MX')} MXN` : 'no indicado'}`,
    `Zona: ${lead.zona || 'sin preferencia'}`,
    `Recámaras: ${lead.recamaras ?? 'sin preferencia'}`,
    `Motivo: ${lead.motivo || 'no indicado'}`,
    `Tiempo de compra: ${lead.tiempo_compra || 'no indicado'}`,
    `Forma de pago: ${lead.forma_pago || 'no indicada'}`,
    lead.comentarios ? `Comentarios: ${lead.comentarios}` : null,
  ].filter(Boolean).join('\n')
}

/** Recomienda desarrollos (padres) para el lead según su formulario de presupuesto. */
export async function recomendarDesarrollos(lead: Lead): Promise<{ data: Recomendacion[]; fuente: 'ia' | 'reglas' }> {
  if (!lead.presupuesto || lead.presupuesto <= 0) {
    throw new RecomendacionError('Captura el presupuesto del cliente para buscar desarrollos.', 400)
  }
  const min = lead.presupuesto * (1 - RECOMENDACIONES_RANGO_ABAJO)
  const max = lead.presupuesto * (1 + RECOMENDACIONES_RANGO_ARRIBA)
  const ids = await getDesarrolloIdsPorPrecio(min, max)
  const todos = await getDesarrollosCandidatos(ids, 200)
  if (todos.length === 0) return { data: [], fuente: 'reglas' }

  const ordenados = todos
    .map((c) => ({ c, h: heuristica(lead, c) }))
    .sort((a, b) => b.h.score - a.h.score)
    .slice(0, RECOMENDACIONES_CANDIDATOS)

  if (!process.env.ANTHROPIC_API_KEY) {
    return { data: ordenados.slice(0, RECOMENDACIONES_MAX).map(({ c, h }) => toRecomendacion(c, h.score, h.razones)), fuente: 'reglas' }
  }

  const lista = ordenados.map(({ c }) => ({
    desarrollo_id: c.id,
    nombre: c.nombre_kibah,
    colonia: c.colonia,
    alcaldia: c.alcaldia,
    precio_desde: c.precio_min,
    precio_hasta: c.precio_max,
    recamaras: [c.recamaras_min, c.recamaras_max],
    m2: [c.m2_totales_min, c.m2_totales_max],
    entrega: c.tipo_preventa,
    fecha_entrega: c.fecha_entrega,
    acabado: c.tipo_entrega,
    amenidades: c.amenidades?.slice(0, 200) ?? null,
  }))

  try {
    const client = new Anthropic()
    const message = await client.beta.messages.parse({
      model: RECOMENDACIONES_MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: betaZodOutputFormat(salidaSchema) },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Prospecto:\n${perfil(lead)}\n\nDesarrollos disponibles (JSON):\n${JSON.stringify(lista)}`,
        },
      ],
    })
    if (message.stop_reason === 'refusal' || !message.parsed_output) throw new Error('sin respuesta')

    const byId = new Map(ordenados.map(({ c }) => [c.id, c]))
    const data = message.parsed_output.recomendaciones
      .filter((r) => byId.has(r.desarrollo_id))
      .slice(0, RECOMENDACIONES_MAX)
      .map((r) => toRecomendacion(byId.get(r.desarrollo_id)!, r.score, r.razones))
    return { data, fuente: 'ia' }
  } catch (err) {
    // Si la IA falla, se responde con el orden por reglas para no dejar al asesor sin opciones.
    console.error('Recomendaciones IA:', err instanceof Error ? err.message : err)
    return { data: ordenados.slice(0, RECOMENDACIONES_MAX).map(({ c, h }) => toRecomendacion(c, h.score, h.razones)), fuente: 'reglas' }
  }
}
