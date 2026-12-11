import type { MARKETING_PERIODOS } from '@/lib/utils/constants'

export type MarketingPeriodo = keyof typeof MARKETING_PERIODOS

/** Métricas de una campaña leídas de Meta Ads. */
export interface MetaCampania {
  campaign_id: string
  campaign_name: string
  spend: number
  impressions: number
  clicks: number
  ctr: number
  cpc: number
  leads: number
}

/** Una fila de la tabla: campaña de Meta y/o campaña capturada en el CRM. */
export interface FilaCampania {
  campana: string
  campaign_id: string | null
  /** 'meta' = viene de Meta (con o sin leads en CRM); 'crm' = solo existe en el CRM; 'organico' = leads sin campaña. */
  fuente: 'meta' | 'crm' | 'organico'
  inversion: number
  impresiones: number
  clics: number
  ctr: number
  leads_meta: number
  leads_crm: number
  citas: number
  apartados: number
  comision: number
}

export interface FilaOrigen {
  origen: string
  leads: number
  citas: number
  apartados: number
  comision: number
}

export interface MarketingTotales {
  inversion: number
  leads_meta: number
  leads_crm: number
  citas: number
  apartados: number
  comision: number
  costo_lead: number | null
  costo_cita: number | null
  costo_apartado: number | null
  /** (comisión − inversión) / inversión. null si no hay inversión. */
  roi: number | null
}

export interface MetaEstado {
  configurado: boolean
  error: string | null
}

export interface MarketingResumen {
  periodo: MarketingPeriodo
  desde: string
  hasta: string
  meta: MetaEstado
  filas: FilaCampania[]
  porOrigen: FilaOrigen[]
  totales: MarketingTotales
}

export interface MarketingAnalisis {
  resumen: string
  hallazgos: string[]
  recomendaciones: { accion: string; detalle: string; prioridad: 'alta' | 'media' | 'baja' }[]
}
