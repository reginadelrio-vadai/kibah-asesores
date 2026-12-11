import { createAdminClient } from '@/lib/supabase/admin'
import { escapeIlike } from '@/lib/utils/ilike'
import { CRM_TABLES_013, REPARTO_PER_PAGE } from '@/lib/utils/constants'
import { DESARROLLO_FINANZAS_COLS } from '@/lib/utils/constants-finanzas'
import { normalizarSocios, repartoDefault } from '@/lib/utils/comisiones'
import type { Reparto, RepartoFila, Socio } from '@/types/finanzas'

const TABLE = CRM_TABLES_013.REPARTO

export interface DesarrolloFinanzas {
  id: number
  nombre_kibah: string | null
  nombre_desarrollador: string | null
  contacto_desarrollador: string | null
  pct_comision: number | null
  fecha_entrega: string | null
}

const n = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0)
const nOrNull = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : n(v))

function mapReparto(r: Record<string, unknown>): Reparto {
  return {
    desarrollo_id: n(r.desarrollo_id),
    pct_comision: nOrNull(r.pct_comision),
    pct_asesor: n(r.pct_asesor),
    pct_director: n(r.pct_director),
    pct_captacion: n(r.pct_captacion),
    socios: normalizarSocios(r.socios),
    esquema_cobro: (r.esquema_cobro as string | null) ?? null,
    notas: (r.notas as string | null) ?? null,
    updated_at: (r.updated_at as string | null) ?? null,
  }
}

function filaDesde(d: DesarrolloFinanzas, r: Reparto | undefined): RepartoFila {
  const base: Reparto = r ?? {
    desarrollo_id: d.id,
    pct_comision: null,
    ...repartoDefault(),
    esquema_cobro: null,
    notas: null,
    updated_at: null,
  }
  return {
    ...base,
    nombre_kibah: d.nombre_kibah,
    nombre_desarrollador: d.nombre_desarrollador,
    contacto_desarrollador: d.contacto_desarrollador,
    pct_comision_desarrollo: nOrNull(d.pct_comision),
    configurado: !!r,
  }
}

export async function getRepartosByIds(ids: number[]): Promise<Map<number, Reparto>> {
  if (ids.length === 0) return new Map()
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').in('desarrollo_id', ids)
  if (error) throw new Error(error.message)
  return new Map(((data ?? []) as Record<string, unknown>[]).map((r) => [n(r.desarrollo_id), mapReparto(r)]))
}

export async function getRepartoByDesarrollo(id: number): Promise<Reparto | null> {
  return (await getRepartosByIds([id])).get(id) ?? null
}

/** Desarrollos (padres) con su reparto, paginados por id desc. */
export async function getRepartoPage(q: string | undefined, cursor: string | undefined) {
  const supabase = createAdminClient()
  let query = supabase
    .from('desarrollos_view')
    .select(DESARROLLO_FINANZAS_COLS)
    .order('id', { ascending: false })
    .limit(REPARTO_PER_PAGE + 1)
  if (cursor) query = query.lt('id', cursor)
  if (q) {
    const term = escapeIlike(q.replace(/[,()]/g, ' '))
    if (term) query = query.or(`nombre_kibah.ilike.%${term}%,nombre_desarrollador.ilike.%${term}%`)
  }
  const { data, error } = await query
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as DesarrolloFinanzas[]
  const hasMore = rows.length > REPARTO_PER_PAGE
  if (hasMore) rows.pop()
  const repartos = await getRepartosByIds(rows.map((d) => d.id))
  return {
    data: rows.map((d) => filaDesde(d, repartos.get(d.id))),
    nextCursor: hasMore && rows.length > 0 ? String(rows[rows.length - 1].id) : null,
  }
}

export async function getDesarrolloFinanzas(id: number): Promise<DesarrolloFinanzas | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('desarrollos_view').select(DESARROLLO_FINANZAS_COLS).eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as DesarrolloFinanzas | null) ?? null
}

export async function getDesarrolloFinanzasPorNombre(nombreKibah: string): Promise<DesarrolloFinanzas | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('desarrollos_view')
    .select(DESARROLLO_FINANZAS_COLS)
    .eq('nombre_kibah', nombreKibah)
    .order('id', { ascending: false })
    .limit(1)
  if (error) throw new Error(error.message)
  return ((data ?? [])[0] as DesarrolloFinanzas | undefined) ?? null
}

export async function getFilaReparto(id: number): Promise<RepartoFila | null> {
  const d = await getDesarrolloFinanzas(id)
  if (!d) return null
  return filaDesde(d, (await getRepartoByDesarrollo(id)) ?? undefined)
}

export interface RepartoUpsert {
  pct_comision: number | null
  pct_asesor: number
  pct_director: number
  pct_captacion: number
  socios: Socio[]
  esquema_cobro: string | null
  notas: string | null
}

export async function upsertReparto(desarrolloId: number, data: RepartoUpsert, userId: string): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from(TABLE)
    .upsert({ desarrollo_id: desarrolloId, ...data, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: 'desarrollo_id' })
  if (error) throw new Error(error.message)
}

/** Quita la configuración propia: el desarrollo vuelve al reparto por default. */
export async function deleteReparto(desarrolloId: number): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('desarrollo_id', desarrolloId)
  if (error) throw new Error(error.message)
}
