import { getLeadsEnPeriodo, getOperacionesDeLeads, type LeadMarketing } from '@/lib/dal/marketing'
import { getCampaniasInsights, metaAdsConfigurado, MetaAdsError } from '@/lib/meta/ads-client'
import { APP_UTC_OFFSET, MARKETING_ETAPAS_CITA } from '@/lib/utils/constants'
import {
  MARKETING_ETAPAS_APARTADO,
  MARKETING_ORGANICO_LABEL,
  MARKETING_PERIODO_DIAS,
  MARKETING_PERIODO_MES,
  MARKETING_SIN_ORIGEN_LABEL,
} from '@/lib/utils/constants-marketing'
import { hoyLocal } from '@/lib/utils/fechas'
import type {
  FilaCampania,
  FilaOrigen,
  MarketingPeriodo,
  MarketingResumen,
  MarketingTotales,
  MetaCampania,
  MetaEstado,
} from '@/types/marketing'

const DAY_MS = 24 * 60 * 60 * 1000
const CITA = new Set<string>(MARKETING_ETAPAS_CITA)
const APARTADO = new Set<string>(MARKETING_ETAPAS_APARTADO)

const norm = (s: string | null | undefined) =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

const sumarDias = (fecha: string, dias: number) =>
  new Date(new Date(`${fecha}T12:00:00Z`).getTime() + dias * DAY_MS).toISOString().slice(0, 10)

/** Rango de fechas locales (YYYY-MM-DD, inclusivo) del periodo. */
export function rangoPeriodo(periodo: MarketingPeriodo): { desde: string; hasta: string } {
  const hoy = hoyLocal()
  if (periodo === MARKETING_PERIODO_MES) return { desde: `${hoy.slice(0, 8)}01`, hasta: hoy }
  const dias = MARKETING_PERIODO_DIAS[periodo as keyof typeof MARKETING_PERIODO_DIAS]
  return { desde: sumarDias(hoy, -(dias - 1)), hasta: hoy }
}

const div = (a: number, b: number) => (b > 0 ? a / b : null)

function filaVacia(campana: string, fuente: FilaCampania['fuente'], meta?: MetaCampania): FilaCampania {
  return {
    campana,
    campaign_id: meta?.campaign_id ?? null,
    fuente,
    inversion: meta?.spend ?? 0,
    impresiones: meta?.impressions ?? 0,
    clics: meta?.clicks ?? 0,
    ctr: meta?.ctr ?? 0,
    leads_meta: meta?.leads ?? 0,
    leads_crm: 0,
    citas: 0,
    apartados: 0,
    comision: 0,
  }
}

/** Campaña de Meta a la que pertenece el texto de `campana` del lead (igual o contenido, sin acentos). */
function buscarCampania(campana: string, metas: { key: string; fila: FilaCampania }[]): FilaCampania | null {
  const c = norm(campana)
  if (!c) return null
  const exacta = metas.find((m) => m.key === c)
  if (exacta) return exacta.fila
  const parcial = metas.find((m) => m.key && (m.key.includes(c) || c.includes(m.key)))
  return parcial?.fila ?? null
}

async function leerMeta(desde: string, hasta: string): Promise<{ estado: MetaEstado; campanias: MetaCampania[] }> {
  if (!metaAdsConfigurado()) return { estado: { configurado: false, error: null }, campanias: [] }
  try {
    return { estado: { configurado: true, error: null }, campanias: await getCampaniasInsights(desde, hasta) }
  } catch (err) {
    const msg = err instanceof MetaAdsError ? err.message : 'No se pudo consultar Meta Ads.'
    return { estado: { configurado: true, error: msg }, campanias: [] }
  }
}

function totales(filas: FilaCampania[]): MarketingTotales {
  const t = filas.reduce(
    (a, f) => ({
      inversion: a.inversion + f.inversion,
      leads_meta: a.leads_meta + f.leads_meta,
      leads_crm: a.leads_crm + f.leads_crm,
      citas: a.citas + f.citas,
      apartados: a.apartados + f.apartados,
      comision: a.comision + f.comision,
    }),
    { inversion: 0, leads_meta: 0, leads_crm: 0, citas: 0, apartados: 0, comision: 0 }
  )
  const leadsPagados = filas.filter((f) => f.fuente === 'meta').reduce((a, f) => a + Math.max(f.leads_meta, f.leads_crm), 0)
  const citasPagadas = filas.filter((f) => f.fuente === 'meta').reduce((a, f) => a + f.citas, 0)
  const apartadosPagados = filas.filter((f) => f.fuente === 'meta').reduce((a, f) => a + f.apartados, 0)
  const comisionPagada = filas.filter((f) => f.fuente === 'meta').reduce((a, f) => a + f.comision, 0)
  return {
    ...t,
    costo_lead: div(t.inversion, leadsPagados),
    costo_cita: div(t.inversion, citasPagadas),
    costo_apartado: div(t.inversion, apartadosPagados),
    roi: t.inversion > 0 ? (comisionPagada - t.inversion) / t.inversion : null,
  }
}

/** Inversión de Meta Ads contra el embudo del CRM (leads, citas, apartados, comisión) por campaña. */
export async function getResumenMarketing(periodo: MarketingPeriodo): Promise<MarketingResumen> {
  const { desde, hasta } = rangoPeriodo(periodo)
  const desdeIso = new Date(`${desde}T00:00:00${APP_UTC_OFFSET}`).toISOString()
  const hastaIso = new Date(`${sumarDias(hasta, 1)}T00:00:00${APP_UTC_OFFSET}`).toISOString()

  const [{ estado, campanias }, leads] = await Promise.all([leerMeta(desde, hasta), getLeadsEnPeriodo(desdeIso, hastaIso)])
  const operaciones = await getOperacionesDeLeads(leads.map((l) => l.id))
  const comisionPorLead = new Map<string, number>()
  for (const o of operaciones) {
    comisionPorLead.set(o.lead_id, (comisionPorLead.get(o.lead_id) ?? 0) + (Number(o.valor_operacion) * Number(o.pct_comision)) / 100)
  }

  const metas = campanias.map((c) => ({ key: norm(c.campaign_name), fila: filaVacia(c.campaign_name, 'meta', c) }))
  const soloCrm = new Map<string, FilaCampania>()
  const organico = filaVacia(MARKETING_ORGANICO_LABEL, 'organico')
  const origenes = new Map<string, FilaOrigen>()

  const sumar = (f: { citas: number; apartados: number; comision: number }, l: LeadMarketing) => {
    const comision = comisionPorLead.get(l.id) ?? 0
    if (CITA.has(l.etapa_id)) f.citas++
    if (APARTADO.has(l.etapa_id) || comisionPorLead.has(l.id)) f.apartados++
    f.comision += comision
  }

  for (const l of leads) {
    const campana = l.campana?.trim() ?? ''
    let fila = campana ? buscarCampania(campana, metas) : organico
    if (!fila) {
      const key = norm(campana)
      fila = soloCrm.get(key) ?? filaVacia(campana, 'crm')
      soloCrm.set(key, fila)
    }
    fila.leads_crm++
    sumar(fila, l)

    const origen = l.origen?.trim() || MARKETING_SIN_ORIGEN_LABEL
    const o = origenes.get(origen) ?? { origen, leads: 0, citas: 0, apartados: 0, comision: 0 }
    o.leads++
    sumar(o, l)
    origenes.set(origen, o)
  }

  const filas = [
    ...metas.map((m) => m.fila).sort((a, b) => b.inversion - a.inversion),
    ...Array.from(soloCrm.values()).sort((a, b) => b.leads_crm - a.leads_crm),
    ...(organico.leads_crm > 0 ? [organico] : []),
  ]

  return {
    periodo,
    desde,
    hasta,
    meta: estado,
    filas,
    porOrigen: Array.from(origenes.values()).sort((a, b) => b.leads - a.leads),
    totales: totales(filas),
  }
}
