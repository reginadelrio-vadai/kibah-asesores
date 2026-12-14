import { createAdminClient } from '@/lib/supabase/admin'
import { CAPTACION_ACTIVIDAD_LIMIT, CRM_TABLES_013 } from '@/lib/utils/constants'
import type { CaptacionActividad } from '@/types/captacion'

const TABLE = CRM_TABLES_013.CAPTACION_ACTIVIDAD

export type CaptacionActividadInsert = Omit<CaptacionActividad, 'id' | 'created_at' | 'ocurrido_at'> & { ocurrido_at?: string }

export async function insertActividad(rows: CaptacionActividadInsert[]): Promise<void> {
  if (rows.length === 0) return
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).insert(rows)
  if (error) throw new Error(error.message)
}

interface ActividadFiltros {
  /** Asesor sin acceso total: solo la actividad de sus captaciones. */
  captacionIds?: string[]
}

export interface ActividadPage {
  data: CaptacionActividad[]
  nextCursor: string | null
}

/** Historial más reciente primero; el cursor es el ocurrido_at del último renglón. */
export async function getActividad(f: ActividadFiltros, cursor?: string | null, perPage = CAPTACION_ACTIVIDAD_LIMIT): Promise<ActividadPage> {
  if (f.captacionIds && f.captacionIds.length === 0) return { data: [], nextCursor: null }
  const supabase = createAdminClient()
  let q = supabase.from(TABLE).select('*').order('ocurrido_at', { ascending: false }).limit(perPage + 1)
  if (f.captacionIds) q = q.in('captacion_id', f.captacionIds)
  if (cursor) q = q.lt('ocurrido_at', cursor)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as CaptacionActividad[]
  const hasMore = rows.length > perPage
  if (hasMore) rows.pop()
  return { data: rows, nextCursor: hasMore && rows.length > 0 ? rows[rows.length - 1].ocurrido_at : null }
}

export async function contarActividadDesde(desde: string, f: ActividadFiltros): Promise<number> {
  if (f.captacionIds && f.captacionIds.length === 0) return 0
  const supabase = createAdminClient()
  let q = supabase.from(TABLE).select('id', { count: 'exact', head: true }).gte('ocurrido_at', desde)
  if (f.captacionIds) q = q.in('captacion_id', f.captacionIds)
  const { count, error } = await q
  if (error) throw new Error(error.message)
  return count ?? 0
}
