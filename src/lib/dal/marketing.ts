import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES, CRM_TABLES_013, OPERACION_ESTATUS } from '@/lib/utils/constants'

/** Lead reducido para el embudo de marketing (sin datos personales). */
export interface LeadMarketing {
  id: string
  origen: string | null
  campana: string | null
  etapa_id: string
}

export interface OperacionMarketing {
  lead_id: string
  valor_operacion: number
  pct_comision: number
}

const BATCH = 1000
const MAX_LEADS = 20000
const IDS_CHUNK = 200

/** Leads creados en el rango [desde, hasta) (ISO). Lee en lotes de 1000. */
export async function getLeadsEnPeriodo(desde: string, hasta: string): Promise<LeadMarketing[]> {
  const supabase = createAdminClient()
  const out: LeadMarketing[] = []
  for (let from = 0; from < MAX_LEADS; from += BATCH) {
    const { data, error } = await supabase
      .from(CRM_TABLES.LEADS)
      .select('id, origen, campana, etapa_id')
      .gte('created_at', desde)
      .lt('created_at', hasta)
      .order('folio', { ascending: true })
      .range(from, from + BATCH - 1)
    if (error) throw new Error(error.message)
    const rows = (data ?? []) as LeadMarketing[]
    out.push(...rows)
    if (rows.length < BATCH) break
  }
  return out
}

/** Operaciones (no canceladas) de estos leads. */
export async function getOperacionesDeLeads(leadIds: string[]): Promise<OperacionMarketing[]> {
  if (leadIds.length === 0) return []
  const supabase = createAdminClient()
  const out: OperacionMarketing[] = []
  for (let i = 0; i < leadIds.length; i += IDS_CHUNK) {
    const { data, error } = await supabase
      .from(CRM_TABLES_013.OPERACIONES)
      .select('lead_id, valor_operacion, pct_comision')
      .in('lead_id', leadIds.slice(i, i + IDS_CHUNK))
      .neq('estatus', OPERACION_ESTATUS.CANCELADA)
    if (error) throw new Error(error.message)
    out.push(...((data ?? []) as OperacionMarketing[]))
  }
  return out
}
