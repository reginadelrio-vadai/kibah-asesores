import { createAdminClient } from '@/lib/supabase/admin'
import { escapeIlike } from '@/lib/utils/ilike'
import { CAPTACION_PER_PAGE, CRM_TABLES_013 } from '@/lib/utils/constants'
import { CAPTACION_TABS } from '@/lib/utils/constants-captacion'
import type { Captacion, CaptacionColumna, CaptacionListItem } from '@/types/captacion'

const TABLE = CRM_TABLES_013.CAPTACIONES

export interface CaptacionFiltros {
  /** Asesor sin acceso total: solo las suyas. */
  soloAsesorId?: string
  asesorId?: string
  estatus?: string
  q?: string
  pasoMin?: number
  pasoMax?: number
}

/** Agrega el nombre del asesor (una sola consulta a profiles). */
async function conAsesor(rows: Captacion[]): Promise<CaptacionListItem[]> {
  const ids = [...new Set(rows.map((r) => r.asesor_id).filter((v): v is string => !!v))]
  const nombres = new Map<string, string>()
  if (ids.length > 0) {
    const supabase = createAdminClient()
    const { data, error } = await supabase.from('profiles').select('id, full_name').in('id', ids)
    if (error) throw new Error(error.message)
    for (const p of (data ?? []) as { id: string; full_name: string | null }[]) nombres.set(p.id, p.full_name ?? '')
  }
  return rows.map((r) => ({ ...r, asesor_nombre: r.asesor_id ? nombres.get(r.asesor_id) ?? null : null }))
}

function baseQuery(f: CaptacionFiltros) {
  const supabase = createAdminClient()
  let q = supabase.from(TABLE).select('*', { count: 'exact' })
  if (f.soloAsesorId) q = q.eq('asesor_id', f.soloAsesorId)
  else if (f.asesorId) q = q.eq('asesor_id', f.asesorId)
  if (f.estatus) q = q.eq('estatus', f.estatus)
  if (f.pasoMin !== undefined) q = q.gte('paso', f.pasoMin)
  if (f.pasoMax !== undefined) q = q.lte('paso', f.pasoMax)
  if (f.q) {
    const term = escapeIlike(f.q.replace(/[,()]/g, ' '))
    if (term) q = q.or(`propietario.ilike.%${term}%,telefono.ilike.%${term}%,colonia.ilike.%${term}%,calle.ilike.%${term}%`)
  }
  return q
}

interface CaptacionesPage {
  data: CaptacionListItem[]
  total: number
  nextCursor: string | null
}

export async function getCaptacionesPage(f: CaptacionFiltros, cursor?: string | null, perPage = CAPTACION_PER_PAGE): Promise<CaptacionesPage> {
  let q = baseQuery(f).order('folio', { ascending: false }).limit(perPage + 1)
  if (cursor) q = q.lt('folio', cursor)
  const { data, error, count } = await q
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as Captacion[]
  const hasMore = rows.length > perPage
  if (hasMore) rows.pop()
  return {
    data: await conAsesor(rows),
    total: count ?? rows.length,
    nextCursor: hasMore && rows.length > 0 ? String(rows[rows.length - 1].folio) : null,
  }
}

/** Kanban: una columna por pestaña (grupo de pasos). */
export async function getCaptacionesKanban(f: CaptacionFiltros, perPage: number): Promise<CaptacionColumna[]> {
  return Promise.all(
    CAPTACION_TABS.map(async (t) => {
      const page = await getCaptacionesPage({ ...f, pasoMin: t.min, pasoMax: t.max }, null, perPage)
      return { id: t.id, label: t.label, captaciones: page.data, total: page.total, nextCursor: page.nextCursor }
    })
  )
}

export async function getCaptacionById(id: string): Promise<CaptacionListItem | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  return (await conAsesor([data as Captacion]))[0]
}

export type CaptacionInsert = Partial<Omit<Captacion, 'id' | 'folio' | 'created_at' | 'updated_at'>> & { propietario: string }

export async function createCaptacion(data: CaptacionInsert): Promise<Captacion> {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from(TABLE).insert(data).select('*').single()
  if (error) throw new Error(error.message)
  return row as Captacion
}

export async function insertCaptaciones(rows: CaptacionInsert[]): Promise<number> {
  if (rows.length === 0) return 0
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).insert(rows)
  if (error) throw new Error(error.message)
  return rows.length
}

export async function updateCaptacion(id: string, patch: Partial<Captacion>): Promise<Captacion> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  return data as Captacion
}

export async function deleteCaptacion(id: string): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function findCaptacionByWhaapyContact(contactId: string): Promise<Captacion | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('whaapy_contact_id', contactId).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as Captacion | null) ?? null
}

export async function findCaptacionByTelefono(telefono: string): Promise<Captacion | null> {
  const digits = telefono.replace(/\D/g, '').slice(-10)
  if (digits.length < 10) return null
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').ilike('telefono', `%${digits}`).limit(1)
  if (error) throw new Error(error.message)
  return ((data ?? [])[0] as Captacion | undefined) ?? null
}

/** Captaciones ya ligadas a estos contactos de Whaapy. */
export async function getWhaapyIdsExistentes(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set()
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('whaapy_contact_id').in('whaapy_contact_id', ids)
  if (error) throw new Error(error.message)
  return new Set(((data ?? []) as { whaapy_contact_id: string }[]).map((r) => r.whaapy_contact_id))
}

/** Captaciones sin contacto de Whaapy (para ligarlas por teléfono al sincronizar). */
export async function getCaptacionesSinWhaapy(limit = 5000): Promise<Pick<Captacion, 'id' | 'telefono'>[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('id, telefono')
    .is('whaapy_contact_id', null)
    .not('telefono', 'is', null)
    .limit(limit)
  if (error) throw new Error(error.message)
  return (data ?? []) as Pick<Captacion, 'id' | 'telefono'>[]
}
