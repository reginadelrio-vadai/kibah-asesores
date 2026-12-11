import { createAdminClient } from '@/lib/supabase/admin'
import { escapeIlike } from '@/lib/utils/ilike'
import { CRM_TABLES, CRM_TABLES_013, FINANZAS_PER_PAGE, OPERACION_ESTATUS } from '@/lib/utils/constants'
import { FINANZAS_LEADS_BUSQUEDA_MAX, FINANZAS_RESUMEN_MAX_ROWS, FINANZAS_SIN_FECHA_MAX } from '@/lib/utils/constants-finanzas'
import { normalizarSocios } from '@/lib/utils/comisiones'
import type { Operacion, OperacionConNombres } from '@/types/finanzas'

const TABLE = CRM_TABLES_013.OPERACIONES
const NUMERICOS = ['valor_operacion', 'pct_comision', 'pct_asesor', 'pct_director', 'pct_captacion'] as const

function mapOperacion(r: Record<string, unknown>): Operacion {
  const op = { ...r } as unknown as Operacion
  for (const k of NUMERICOS) op[k] = Number(r[k]) || 0
  op.folio = Number(r.folio)
  op.desarrollo_id = r.desarrollo_id === null || r.desarrollo_id === undefined ? null : Number(r.desarrollo_id)
  op.socios = normalizarSocios(r.socios)
  return op
}

/** Nombres de perfiles (asesor, captador) por id. */
export async function getNombresPerfiles(ids: (string | null)[]): Promise<Map<string, string>> {
  const unicos = [...new Set(ids.filter((i): i is string => !!i))]
  if (unicos.length === 0) return new Map()
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('profiles').select('id, full_name').in('id', unicos)
  if (error) throw new Error(error.message)
  return new Map(((data ?? []) as { id: string; full_name: string }[]).map((p) => [p.id, p.full_name]))
}

async function conNombres(ops: Operacion[]): Promise<OperacionConNombres[]> {
  const nombres = await getNombresPerfiles(ops.flatMap((o) => [o.asesor_id, o.captador_id]))
  return ops.map((o) => ({
    ...o,
    asesor_nombre: o.asesor_id ? nombres.get(o.asesor_id) ?? null : null,
    captador_nombre: o.captador_id ? nombres.get(o.captador_id) ?? null : null,
  }))
}

export interface OperacionesFiltros {
  estatus?: string
  q?: string
}

export async function getOperacionesPage(f: OperacionesFiltros, cursor?: string) {
  const supabase = createAdminClient()
  let q = supabase.from(TABLE).select('*').order('folio', { ascending: false }).limit(FINANZAS_PER_PAGE + 1)
  if (cursor) q = q.lt('folio', cursor)
  if (f.estatus) q = q.eq('estatus', f.estatus)
  if (f.q) {
    const term = escapeIlike(f.q.replace(/[,()]/g, ' '))
    if (term) q = q.or(`cliente.ilike.%${term}%,propiedad.ilike.%${term}%,unidad.ilike.%${term}%`)
  }
  const { data, error } = await q
  if (error) throw new Error(error.message)
  const rows = ((data ?? []) as Record<string, unknown>[]).map(mapOperacion)
  const hasMore = rows.length > FINANZAS_PER_PAGE
  if (hasMore) rows.pop()
  return {
    data: await conNombres(rows),
    nextCursor: hasMore && rows.length > 0 ? String(rows[rows.length - 1].folio) : null,
  }
}

export async function getOperacion(id: string): Promise<Operacion | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? mapOperacion(data as Record<string, unknown>) : null
}

export async function getOperacionByLead(leadId: string): Promise<Operacion | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('lead_id', leadId).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? mapOperacion(data as Record<string, unknown>) : null
}

export type OperacionInsert = Partial<Omit<Operacion, 'id' | 'folio' | 'created_at' | 'updated_at'>> & { cliente: string; created_by?: string | null }

export async function createOperacion(data: OperacionInsert): Promise<Operacion> {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from(TABLE).insert(data).select('*').single()
  if (error) throw Object.assign(new Error(error.message), { code: error.code })
  return mapOperacion(row as Record<string, unknown>)
}

export async function updateOperacion(id: string, patch: Partial<Operacion>): Promise<Operacion> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  return mapOperacion(data as Record<string, unknown>)
}

export async function deleteOperacion(id: string): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Operaciones no canceladas, para KPIs. */
export async function getOperacionesActivas(): Promise<Operacion[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .neq('estatus', OPERACION_ESTATUS.CANCELADA)
    .order('folio', { ascending: false })
    .limit(FINANZAS_RESUMEN_MAX_ROWS)
  if (error) throw new Error(error.message)
  return ((data ?? []) as Record<string, unknown>[]).map(mapOperacion)
}

/** Operaciones no canceladas con fecha estimada de cobro (o de entrega) dentro del rango. */
export async function getOperacionesEnRango(desde: string, hasta: string): Promise<OperacionConNombres[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .neq('estatus', OPERACION_ESTATUS.CANCELADA)
    .or(
      `and(fecha_cobro_estimada.gte.${desde},fecha_cobro_estimada.lte.${hasta}),` +
        `and(fecha_cobro_estimada.is.null,fecha_entrega.gte.${desde},fecha_entrega.lte.${hasta})`
    )
    .limit(FINANZAS_RESUMEN_MAX_ROWS)
  if (error) throw new Error(error.message)
  return conNombres(((data ?? []) as Record<string, unknown>[]).map(mapOperacion))
}

/** Operaciones por cobrar sin ninguna fecha: para que no se pierdan en el calendario. */
export async function getOperacionesSinFecha(): Promise<OperacionConNombres[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('estatus', OPERACION_ESTATUS.PENDIENTE)
    .is('fecha_cobro_estimada', null)
    .is('fecha_entrega', null)
    .order('folio', { ascending: false })
    .limit(FINANZAS_SIN_FECHA_MAX)
  if (error) throw new Error(error.message)
  return conNombres(((data ?? []) as Record<string, unknown>[]).map(mapOperacion))
}

// ── Datos del lead para armar la operación ─────────────────────────────
export interface CartaPropuestaMeta {
  id_propiedad: string | null
  unidad: string | null
  valor_departamento: number | null
  nombre_desarrollador: string | null
  director_ventas: string | null
}

/** Metadata de la carta propuesta más reciente del expediente del lead. */
export async function getUltimaCartaPropuesta(leadId: string): Promise<CartaPropuestaMeta | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(CRM_TABLES.DOCUMENTOS)
    .select('metadata')
    .eq('lead_id', leadId)
    .eq('categoria', 'carta_propuesta')
    .order('created_at', { ascending: false })
    .limit(1)
  if (error) throw new Error(error.message)
  const m = ((data ?? [])[0] as { metadata: Record<string, unknown> | null } | undefined)?.metadata
  if (!m) return null
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
  const valor = Number(m.valor_departamento)
  return {
    id_propiedad: s(m.id_propiedad),
    unidad: s(m.unidad),
    valor_departamento: Number.isFinite(valor) && valor > 0 ? valor : null,
    nombre_desarrollador: s(m.nombre_desarrollador),
    director_ventas: s(m.director_ventas),
  }
}

/** Nombre Kibah y unidad de una propiedad hija. */
export async function getUnidadInfo(idPropiedad: string): Promise<{ nombre_kibah: string | null; unidad: string | null } | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('propiedades_view')
    .select('nombre_kibah, unidad')
    .eq('id_propiedad', idPropiedad)
    .limit(1)
  if (error) throw new Error(error.message)
  return ((data ?? [])[0] as { nombre_kibah: string | null; unidad: string | null } | undefined) ?? null
}

/** Primer desarrollo (padre) ligado al lead. */
export async function getPrimerDesarrolloLigado(leadId: string): Promise<number | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(CRM_TABLES.DESARROLLOS)
    .select('desarrollo_id')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: true })
    .limit(1)
  if (error) throw new Error(error.message)
  const id = (data ?? [])[0]?.desarrollo_id
  return id === undefined || id === null ? null : Number(id)
}

/** Leads para ligar a una operación manual. */
export async function buscarLeads(q: string) {
  const supabase = createAdminClient()
  let query = supabase.from(CRM_TABLES.LEADS).select('id, nombre, telefono, asesor_id, valor, presupuesto').order('folio', { ascending: false }).limit(FINANZAS_LEADS_BUSQUEDA_MAX)
  const term = escapeIlike(q.replace(/[,()]/g, ' ').trim())
  if (term) query = query.or(`nombre.ilike.%${term}%,telefono.ilike.%${term}%`)
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data ?? []) as { id: string; nombre: string; telefono: string | null; asesor_id: string | null; valor: number | null; presupuesto: number | null }[]
}

/** Personas que pueden ser asesor o captador (perfiles activos). */
export async function getPersonas(): Promise<{ id: string; nombre: string }[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('profiles').select('id, full_name, is_active').eq('is_active', true).order('full_name')
  if (error) throw new Error(error.message)
  return ((data ?? []) as { id: string; full_name: string }[]).map((p) => ({ id: p.id, nombre: p.full_name }))
}
