import { createAdminClient } from '@/lib/supabase/admin'
import { LEAD_ABANDONO_PATRON, LEAD_ESTADOS, RPC_PIPELINE_RESUMEN } from '@/lib/utils/constants'
import type { LeadEstado } from '@/types/leads'

const PATRON = `%${LEAD_ABANDONO_PATRON}%`

interface FiltrableCampana<T> {
  ilike(col: string, pattern: string): T
  or(filters: string): T
}

/**
 * Activos (default): sin tag de abandonado (campana NULL también cuenta como activo).
 * Abandonados: solo los que tienen el tag. Todos: sin filtro.
 */
export function filtrarEstado<T extends FiltrableCampana<T>>(q: T, estado: LeadEstado = LEAD_ESTADOS.ACTIVOS): T {
  if (estado === LEAD_ESTADOS.TODOS) return q
  if (estado === LEAD_ESTADOS.ABANDONADOS) return q.ilike('campana', PATRON)
  return q.or(`campana.is.null,campana.not.ilike.${PATRON}`)
}

export interface PipelineResumen {
  etapa_id: string
  leads: number
  valor: number
}

/**
 * Leads y valor por etapa (valor del cliente o, si no hay, su presupuesto). asesorId null = todos.
 * `estado` necesita sql/021; si aún no se corrió, cae a la versión sin estado (incluye abandonados).
 */
export async function getPipelineResumen(asesorId: string | null, estado: LeadEstado = LEAD_ESTADOS.TODOS): Promise<PipelineResumen[]> {
  const supabase = createAdminClient()
  // "todos" es el default de la función: se llama sin p_estado para que sirva con y sin sql/021.
  const args = estado === LEAD_ESTADOS.TODOS ? { p_asesor: asesorId } : { p_asesor: asesorId, p_estado: estado }
  let res = await supabase.rpc(RPC_PIPELINE_RESUMEN, args)
  if (res.error && estado !== LEAD_ESTADOS.TODOS) {
    console.warn('[pipeline] sin p_estado (¿falta sql/021?):', res.error.message)
    res = await supabase.rpc(RPC_PIPELINE_RESUMEN, { p_asesor: asesorId })
  }
  if (res.error) throw new Error(res.error.message)
  return ((res.data ?? []) as { etapa_id: string; leads: number | string; valor: number | string }[]).map((r) => ({
    etapa_id: r.etapa_id,
    leads: Number(r.leads) || 0,
    valor: Number(r.valor) || 0,
  }))
}
