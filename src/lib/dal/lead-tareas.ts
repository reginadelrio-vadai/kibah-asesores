import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES, MI_DIA_MAX_TAREAS } from '@/lib/utils/constants'
import type { LeadTarea, LeadTareaConLead } from '@/types/leads'

const TABLE = CRM_TABLES.TAREAS
const SELECT_CON_LEAD = `*, leads:${CRM_TABLES.LEADS}(nombre, etapa_id), profiles!kibah_crm_lead_tareas_asesor_id_fkey(full_name)`

interface RowConLead extends LeadTarea {
  leads: { nombre: string; etapa_id: string } | null
  profiles: { full_name: string } | null
}

function conLead(r: RowConLead): LeadTareaConLead {
  const { leads, profiles, ...t } = r
  return { ...t, lead_nombre: leads?.nombre ?? null, lead_etapa_id: leads?.etapa_id ?? null, asesor_nombre: profiles?.full_name ?? null }
}

/** Tareas pendientes de un asesor (o de todos si asesorId es null) entre dos fechas. */
export async function getTareasPendientes(
  asesorId: string | null,
  desde: Date | null,
  hasta: Date | null
): Promise<LeadTareaConLead[]> {
  const supabase = createAdminClient()
  let q = supabase
    .from(TABLE)
    .select(SELECT_CON_LEAD)
    .eq('completada', false)
    .order('vence_at', { ascending: true })
    .limit(MI_DIA_MAX_TAREAS)
  if (asesorId) q = q.eq('asesor_id', asesorId)
  if (desde) q = q.gte('vence_at', desde.toISOString())
  if (hasta) q = q.lt('vence_at', hasta.toISOString())
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return ((data ?? []) as unknown as RowConLead[]).map(conLead)
}

/** Tareas completadas hoy (para el contador de Mi Día). */
export async function countCompletadasDesde(asesorId: string | null, desde: Date): Promise<number> {
  const supabase = createAdminClient()
  let q = supabase
    .from(TABLE)
    .select('id', { count: 'exact', head: true })
    .eq('completada', true)
    .gte('completada_at', desde.toISOString())
  if (asesorId) q = q.eq('asesor_id', asesorId)
  const { count, error } = await q
  if (error) throw new Error(error.message)
  return count ?? 0
}

export async function getTareasByLead(leadId: string): Promise<LeadTarea[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('lead_id', leadId)
    .order('completada', { ascending: true })
    .order('vence_at', { ascending: true })
    .limit(MI_DIA_MAX_TAREAS)
  if (error) throw new Error(error.message)
  return (data ?? []) as LeadTarea[]
}

export async function getTareaById(id: string): Promise<LeadTarea | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as LeadTarea | null) ?? null
}

export type TareaInsert = Omit<LeadTarea, 'id' | 'created_at' | 'completada' | 'completada_at' | 'google_event_id'> & {
  created_by: string
}

export async function createTarea(data: TareaInsert): Promise<LeadTarea> {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from(TABLE).insert(data).select('*').single()
  if (error) throw new Error(error.message)
  return row as LeadTarea
}

export async function updateTarea(id: string, patch: Partial<LeadTarea>): Promise<LeadTarea> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  return data as LeadTarea
}

export async function deleteTarea(id: string): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  if (error) throw new Error(error.message)
}
