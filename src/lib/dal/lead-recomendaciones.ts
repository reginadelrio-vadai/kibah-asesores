import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES } from '@/lib/utils/constants'
import type { Recomendacion, RecomendacionesGuardadas } from '@/types/leads'

const TABLE = CRM_TABLES.RECOMENDACIONES

interface Row {
  data: Recomendacion[]
  fuente: 'ia' | 'reglas'
  perfil: string
  created_at: string
}

/** Recomendaciones guardadas del lead (null si nunca se pidieron). */
export async function getRecomendaciones(leadId: string): Promise<RecomendacionesGuardadas | null> {
  const { data, error } = await createAdminClient().from(TABLE).select('data, fuente, perfil, created_at').eq('lead_id', leadId).maybeSingle()
  if (error) throw new Error(error.message)
  const r = data as Row | null
  return r ? { data: Array.isArray(r.data) ? r.data : [], fuente: r.fuente, perfil: r.perfil, guardadas_at: r.created_at } : null
}

export async function guardarRecomendaciones(leadId: string, data: Recomendacion[], fuente: 'ia' | 'reglas', perfil: string): Promise<string> {
  const created_at = new Date().toISOString()
  const { error } = await createAdminClient().from(TABLE).upsert({ lead_id: leadId, data, fuente, perfil, created_at }, { onConflict: 'lead_id' })
  if (error) throw new Error(error.message)
  return created_at
}
