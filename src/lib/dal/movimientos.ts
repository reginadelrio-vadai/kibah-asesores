import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES_013, FINANZAS_PER_PAGE, MOVIMIENTO_ESTATUS } from '@/lib/utils/constants'
import { FINANZAS_RESUMEN_MAX_ROWS } from '@/lib/utils/constants-finanzas'
import type { Movimiento } from '@/types/finanzas'

const TABLE = CRM_TABLES_013.MOVIMIENTOS

function mapMov(r: Record<string, unknown>): Movimiento {
  return { ...(r as unknown as Movimiento), monto: Number(r.monto) || 0, folio: Number(r.folio) }
}

export interface MovimientosFiltros {
  desde: string
  hasta: string
  tipo?: string
}

export async function getMovimientosPage(f: MovimientosFiltros, cursor?: string) {
  const supabase = createAdminClient()
  let q = supabase
    .from(TABLE)
    .select('*')
    .gte('fecha', f.desde)
    .lte('fecha', f.hasta)
    .order('folio', { ascending: false })
    .limit(FINANZAS_PER_PAGE + 1)
  if (f.tipo) q = q.eq('tipo', f.tipo)
  if (cursor) q = q.lt('folio', cursor)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  const rows = ((data ?? []) as Record<string, unknown>[]).map(mapMov)
  const hasMore = rows.length > FINANZAS_PER_PAGE
  if (hasMore) rows.pop()
  return { data: rows, nextCursor: hasMore && rows.length > 0 ? String(rows[rows.length - 1].folio) : null }
}

/** Todos los movimientos del rango (para totales del mes). */
export async function getMovimientosRango(desde: string, hasta: string, soloProgramados = false): Promise<Movimiento[]> {
  const supabase = createAdminClient()
  let q = supabase.from(TABLE).select('*').gte('fecha', desde).lte('fecha', hasta).order('fecha').limit(FINANZAS_RESUMEN_MAX_ROWS)
  if (soloProgramados) q = q.eq('estatus', MOVIMIENTO_ESTATUS.PROGRAMADO)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return ((data ?? []) as Record<string, unknown>[]).map(mapMov)
}

export type MovimientoInsert = Omit<Movimiento, 'id' | 'folio' | 'created_at'> & { created_by?: string | null }

export async function createMovimiento(data: MovimientoInsert): Promise<Movimiento> {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from(TABLE).insert(data).select('*').single()
  if (error) throw new Error(error.message)
  return mapMov(row as Record<string, unknown>)
}

export async function updateMovimiento(id: string, patch: Partial<Movimiento>): Promise<Movimiento> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  return mapMov(data as Record<string, unknown>)
}

export async function deleteMovimiento(id: string): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Borra los movimientos automáticos de una operación (al revertir cobrada / reparto pagado). */
export async function deleteMovimientosDeOperacion(operacionId: string, tipo: string, categoria: string): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('operacion_id', operacionId).eq('tipo', tipo).eq('categoria', categoria)
  if (error) throw new Error(error.message)
}
