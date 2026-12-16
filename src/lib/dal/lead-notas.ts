import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES } from '@/lib/utils/constants'
import type { LeadNota } from '@/types/leads'

const TABLE = CRM_TABLES.NOTAS
const NOTAS_MAX = 100

interface Row extends Omit<LeadNota, 'autor_nombre'> {
  profiles: { full_name: string } | null
}

export async function getNotasByLead(leadId: string): Promise<LeadNota[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('*, profiles!kibah_crm_lead_notas_autor_id_fkey(full_name)')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
    .limit(NOTAS_MAX)
  if (error) throw new Error(error.message)
  return ((data ?? []) as unknown as Row[]).map(({ profiles, ...n }) => ({ ...n, autor_nombre: profiles?.full_name ?? null }))
}

export async function createNota(leadId: string, autorId: string, texto: string): Promise<LeadNota> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .insert({ lead_id: leadId, autor_id: autorId, texto })
    .select('*, profiles!kibah_crm_lead_notas_autor_id_fkey(full_name)')
    .single()
  if (error) throw new Error(error.message)
  const { profiles, ...n } = data as unknown as Row
  return { ...n, autor_nombre: profiles?.full_name ?? null }
}

export async function updateNota(id: string, leadId: string, texto: string): Promise<LeadNota> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .update({ texto })
    .eq('id', id)
    .eq('lead_id', leadId)
    .select('*, profiles!kibah_crm_lead_notas_autor_id_fkey(full_name)')
    .single()
  if (error) throw new Error(error.message)
  const { profiles, ...n } = data as unknown as Row
  return { ...n, autor_nombre: profiles?.full_name ?? null }
}

export async function deleteNota(id: string, leadId: string): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('id', id).eq('lead_id', leadId)
  if (error) throw new Error(error.message)
}

/** Textos de las notas de varios leads (para no duplicar las que trae Whaapy). */
export async function getTextosNotas(leadIds: string[]): Promise<{ lead_id: string; texto: string }[]> {
  if (leadIds.length === 0) return []
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('lead_id, texto').in('lead_id', leadIds)
  if (error) throw new Error(error.message)
  return (data ?? []) as { lead_id: string; texto: string }[]
}

/** Notas sin autor (vienen de Whaapy). */
export async function insertNotasSistema(rows: { lead_id: string; texto: string; created_at?: string }[]): Promise<number> {
  if (rows.length === 0) return 0
  const supabase = createAdminClient()
  // created_at siempre explícito: en un insert masivo las llaves que faltan se mandan como null.
  const ahora = new Date().toISOString()
  const { error } = await supabase.from(TABLE).insert(rows.map((r) => ({ ...r, created_at: r.created_at ?? ahora, autor_id: null })))
  if (error) throw new Error(error.message)
  return rows.length
}
