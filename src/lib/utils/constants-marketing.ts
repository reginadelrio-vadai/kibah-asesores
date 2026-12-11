import { LEAD_ETAPA_APARTADO } from './constants-crm'

// Constantes propias de Marketing ROI (complementan MARKETING_* de constants-crm.ts).

/** Etapas que cuentan como apartado aunque todavía no exista la operación en Finanzas. */
export const MARKETING_ETAPAS_APARTADO = [LEAD_ETAPA_APARTADO, 'firma'] as const
/** Días que cubre cada periodo (incluye hoy). 'mes' = del día 1 a hoy. */
export const MARKETING_PERIODO_DIAS = { '7d': 7, '30d': 30, '90d': 90 } as const
export const MARKETING_PERIODO_MES = 'mes'
export const MARKETING_PERIODO_DEFAULT = '30d'
export const MARKETING_PERIODO_LABELS: Record<string, string> = {
  '7d': 'Últimos 7 días',
  '30d': 'Últimos 30 días',
  '90d': 'Últimos 90 días',
  mes: 'Este mes',
}
export const MARKETING_ORGANICO_LABEL = 'Orgánico / sin campaña'
export const MARKETING_SIN_ORIGEN_LABEL = 'Sin origen'
/** Máximo de campañas que se mandan a Claude para el análisis. */
export const MARKETING_ANALISIS_MAX_FILAS = 60
