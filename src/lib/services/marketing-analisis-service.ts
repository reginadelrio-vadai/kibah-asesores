import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'
import { MARKETING_ANALISIS_MODEL } from '@/lib/utils/constants'
import { MARKETING_ANALISIS_MAX_FILAS, MARKETING_PERIODO_LABELS } from '@/lib/utils/constants-marketing'
import type { MarketingAnalisis, MarketingResumen } from '@/types/marketing'

export class AnalisisError extends Error {
  constructor(message: string, public status = 500) {
    super(message)
  }
}

const salidaSchema = z.object({
  resumen: z.string(),
  hallazgos: z.array(z.string()),
  recomendaciones: z.array(
    z.object({
      accion: z.string(),
      detalle: z.string(),
      prioridad: z.enum(['alta', 'media', 'baja']),
    })
  ),
})

const SYSTEM_PROMPT = `Eres el analista de marketing de Kibah, una inmobiliaria en CDMX que vende departamentos (ticket alto, ciclo de venta de semanas o meses). Recibes la inversión en Meta Ads por campaña y el embudo del CRM de esas campañas: leads, citas, apartados y comisión generada (MXN).

Tu trabajo: decirle a la dirección qué está funcionando y qué hacer con el presupuesto.

Reglas:
- Usa solo los números que recibes. No inventes datos ni benchmarks específicos.
- Considera que los apartados tardan: una campaña reciente con citas pero sin apartados no es necesariamente mala.
- Señala diferencias entre leads de Meta y leads registrados en el CRM (fugas de captura o campañas mal nombradas).
- resumen: 2-3 frases.
- hallazgos: 3 a 6 frases concretas con cifras.
- recomendaciones: 3 a 6 acciones (escalar, pausar, reasignar presupuesto, mejorar seguimiento, nombrar campañas en el CRM), cada una con detalle y prioridad.
- Escribe en español de México, directo y sin relleno.`

const r2 = (n: number | null) => (n === null ? null : Math.round(n * 100) / 100)

function payload(res: MarketingResumen) {
  return {
    periodo: `${MARKETING_PERIODO_LABELS[res.periodo] ?? res.periodo} (${res.desde} a ${res.hasta})`,
    meta_ads: res.meta.configurado ? (res.meta.error ? `error: ${res.meta.error}` : 'conectado') : 'no conectado',
    totales: { ...res.totales, roi: r2(res.totales.roi) },
    campanias: res.filas.slice(0, MARKETING_ANALISIS_MAX_FILAS).map((f) => ({
      campana: f.campana,
      fuente: f.fuente,
      inversion: r2(f.inversion),
      impresiones: f.impresiones,
      clics: f.clics,
      ctr: r2(f.ctr),
      leads_meta: f.leads_meta,
      leads_crm: f.leads_crm,
      citas: f.citas,
      apartados: f.apartados,
      comision: r2(f.comision),
    })),
    por_origen: res.porOrigen,
  }
}

/** Pide a Claude hallazgos y recomendaciones sobre el resumen agregado (sin datos personales). */
export async function analizarMarketing(res: MarketingResumen): Promise<MarketingAnalisis> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new AnalisisError('Falta configurar ANTHROPIC_API_KEY en el servidor para el análisis con Claude.', 503)
  }
  if (res.filas.length === 0) throw new AnalisisError('No hay datos en este periodo para analizar.', 400)

  try {
    const client = new Anthropic()
    const message = await client.beta.messages.parse({
      model: MARKETING_ANALISIS_MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: betaZodOutputFormat(salidaSchema) },
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: `Datos del periodo (JSON):\n${JSON.stringify(payload(res))}` }],
    })
    if (message.stop_reason === 'refusal' || !message.parsed_output) throw new Error('sin respuesta')
    return message.parsed_output
  } catch (err) {
    console.error('Análisis marketing:', err instanceof Error ? err.message : err)
    throw new AnalisisError('Claude no pudo generar el análisis. Intenta de nuevo en un momento.', 502)
  }
}
