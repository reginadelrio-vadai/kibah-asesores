import { META_GRAPH_URL } from '@/lib/utils/constants'
import type { MetaCampania } from '@/types/marketing'

/**
 * Cliente de la Marketing API de Meta (Graph API). Solo servidor.
 * Variables: META_ADS_ACCESS_TOKEN (permiso ads_read) y META_ADS_ACCOUNT_ID (act_XXXX o solo dígitos).
 */

export class MetaAdsError extends Error {
  constructor(message: string, public status = 502) {
    super(message)
  }
}

/** Tipos de acción que Meta usa para contar leads (formularios instantáneos, pixel, etc.). */
const LEAD_ACTION_TYPES = ['lead', 'onsite_conversion.lead_grouped', 'offsite_conversion.fb_pixel_lead'] as const
const MAX_PAGES = 10

export function metaAdsConfigurado(): boolean {
  return !!process.env.META_ADS_ACCESS_TOKEN && !!process.env.META_ADS_ACCOUNT_ID
}

function cuenta(): string {
  const raw = (process.env.META_ADS_ACCOUNT_ID ?? '').trim()
  const digits = raw.replace(/^act_/i, '').replace(/\D/g, '')
  if (!digits) throw new MetaAdsError('META_ADS_ACCOUNT_ID no es válido (usa act_XXXXXXXX o solo los dígitos).', 503)
  return `act_${digits}`
}

interface MetaErrorBody {
  error?: { message?: string; code?: number; error_subcode?: number; type?: string }
}

function traducirError(status: number, body: MetaErrorBody): MetaAdsError {
  const code = body.error?.code
  if (code === 190) return new MetaAdsError('El token de Meta Ads expiró o no es válido. Genera uno nuevo (permiso ads_read) y actualiza META_ADS_ACCESS_TOKEN.', 503)
  if (code === 10 || code === 200 || code === 294 || status === 403) {
    return new MetaAdsError('El token de Meta Ads no tiene permiso para leer esta cuenta publicitaria (se necesita ads_read y acceso a la cuenta).', 503)
  }
  if (code === 4 || code === 17 || code === 613 || code === 80004) {
    return new MetaAdsError('Meta está limitando las consultas. Intenta de nuevo en unos minutos.', 429)
  }
  if (code === 100) return new MetaAdsError(`Meta rechazó la consulta: ${body.error?.message ?? 'parámetro inválido'}. Revisa META_ADS_ACCOUNT_ID.`, 502)
  return new MetaAdsError(`Error de Meta Ads (${status}): ${body.error?.message ?? 'sin detalle'}`, 502)
}

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

interface InsightRow {
  campaign_id?: string
  campaign_name?: string
  spend?: string
  impressions?: string
  clicks?: string
  ctr?: string
  cpc?: string
  actions?: { action_type?: string; value?: string }[]
}

interface InsightsPage {
  data?: InsightRow[]
  paging?: { next?: string }
}

/** Cuenta leads: usa el primer tipo de acción que traiga valor (no se suman para no duplicar). */
function contarLeads(actions: InsightRow['actions']): number {
  const lista = Array.isArray(actions) ? actions : []
  for (const tipo of LEAD_ACTION_TYPES) {
    const a = lista.find((x) => x.action_type === tipo)
    if (a) return num(a.value)
  }
  return 0
}

async function getJson(url: string): Promise<InsightsPage> {
  const res = await fetch(url, { cache: 'no-store' })
  const body = (await res.json().catch(() => ({}))) as InsightsPage & MetaErrorBody
  if (!res.ok || body.error) throw traducirError(res.status, body)
  return body
}

/** Métricas por campaña entre dos fechas (YYYY-MM-DD, inclusivas). */
export async function getCampaniasInsights(desde: string, hasta: string): Promise<MetaCampania[]> {
  const token = process.env.META_ADS_ACCESS_TOKEN
  if (!token) throw new MetaAdsError('Falta META_ADS_ACCESS_TOKEN.', 503)

  const qs = new URLSearchParams({
    level: 'campaign',
    fields: 'campaign_id,campaign_name,spend,impressions,clicks,ctr,cpc,actions',
    time_range: JSON.stringify({ since: desde, until: hasta }),
    limit: '500',
    access_token: token,
  })
  let url: string | undefined = `${META_GRAPH_URL}/${cuenta()}/insights?${qs.toString()}`
  const filas: MetaCampania[] = []

  for (let i = 0; i < MAX_PAGES && url; i++) {
    const page: InsightsPage = await getJson(url)
    for (const r of page.data ?? []) {
      filas.push({
        campaign_id: r.campaign_id ?? '',
        campaign_name: r.campaign_name?.trim() || 'Sin nombre',
        spend: num(r.spend),
        impressions: num(r.impressions),
        clicks: num(r.clicks),
        ctr: num(r.ctr),
        cpc: num(r.cpc),
        leads: contarLeads(r.actions),
      })
    }
    url = page.paging?.next
  }
  return filas
}
