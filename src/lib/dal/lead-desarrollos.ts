import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES } from '@/lib/utils/constants'
import type { LeadDesarrollo } from '@/types/leads'

const TABLE = CRM_TABLES.DESARROLLOS
const DESARROLLO_COLS = 'id, nombre_kibah, colonia, alcaldia, precio_min, precio_max, imagen_principal, tipo_preventa'

interface Liga { desarrollo_id: number; origen: string; razon: string | null; created_at: string }
interface DesarrolloRow {
  id: number
  nombre_kibah: string | null
  colonia: string | null
  alcaldia: string | null
  precio_min: number | null
  precio_max: number | null
  imagen_principal: string | null
  tipo_preventa: string | null
}

export async function getDesarrollosByLead(leadId: string): Promise<LeadDesarrollo[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('desarrollo_id, origen, razon, created_at')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  const ligas = (data ?? []) as Liga[]
  if (ligas.length === 0) return []

  const { data: des, error: desErr } = await supabase
    .from('desarrollos_view')
    .select(DESARROLLO_COLS)
    .in('id', ligas.map((l) => l.desarrollo_id))
  if (desErr) throw new Error(desErr.message)
  const byId = new Map(((des ?? []) as DesarrolloRow[]).map((d) => [d.id, d]))

  return ligas.map((l) => {
    const d = byId.get(l.desarrollo_id)
    return {
      ...l,
      nombre_kibah: d?.nombre_kibah ?? null,
      colonia: d?.colonia ?? null,
      alcaldia: d?.alcaldia ?? null,
      precio_min: d?.precio_min ?? null,
      precio_max: d?.precio_max ?? null,
      imagen_principal: d?.imagen_principal ?? null,
      tipo_preventa: d?.tipo_preventa ?? null,
    }
  })
}

export async function ligarDesarrollo(
  leadId: string,
  desarrolloId: number,
  origen: string,
  razon: string | null,
  userId: string
): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from(TABLE)
    .upsert({ lead_id: leadId, desarrollo_id: desarrolloId, origen, razon, created_by: userId }, { onConflict: 'lead_id,desarrollo_id' })
  if (error) throw new Error(error.message)
}

export async function desligarDesarrollo(leadId: string, desarrolloId: number): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('lead_id', leadId).eq('desarrollo_id', desarrolloId)
  if (error) throw new Error(error.message)
}

/** Desarrollos candidatos para la IA, por id (ya filtrados por precio de sus unidades). */
export async function getDesarrollosCandidatos(ids: number[], limit: number) {
  if (ids.length === 0) return []
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('desarrollos_view')
    .select(`${DESARROLLO_COLS}, recamaras_min, recamaras_max, m2_totales_min, m2_totales_max, tipo_entrega, fecha_entrega, amenidades, disponibilidad`)
    .in('id', ids.slice(0, 200))
    .limit(limit)
  if (error) throw new Error(error.message)
  return (data ?? []) as (DesarrolloRow & {
    recamaras_min: number | null
    recamaras_max: number | null
    m2_totales_min: number | null
    m2_totales_max: number | null
    tipo_entrega: string | null
    fecha_entrega: string | null
    amenidades: string | null
    disponibilidad: string | null
  })[]
}

/** Búsqueda de desarrollos por nombre o colonia para ligarlos a mano. */
export async function buscarDesarrollos(term: string, limit = 10): Promise<DesarrolloRow[]> {
  const supabase = createAdminClient()
  const t = term.replace(/[,()%_\\]/g, ' ').trim()
  let q = supabase.from('desarrollos_view').select(DESARROLLO_COLS).order('nombre_kibah', { ascending: true }).limit(limit)
  if (t) q = q.or(`nombre_kibah.ilike.%${t}%,colonia.ilike.%${t}%,alcaldia.ilike.%${t}%`)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return (data ?? []) as DesarrolloRow[]
}
