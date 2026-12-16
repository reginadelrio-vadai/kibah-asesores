import { createAdminClient } from '@/lib/supabase/admin'
import { escapeIlike } from '@/lib/utils/ilike'
import { CAPTACION_ESTATUS, CAPTACION_ETAPA, CAPTACION_ETAPAS, CAPTACION_MODALIDADES, CAPTACION_PER_PAGE, CRM_TABLES_013 } from '@/lib/utils/constants'
import type { Captacion, CaptacionColumna, CaptacionListItem } from '@/types/captacion'

const TABLE = CRM_TABLES_013.CAPTACIONES

export interface CaptacionFiltros {
  /** Asesor sin acceso total: solo las suyas. */
  soloAsesorId?: string
  asesorId?: string
  estatus?: string
  etapa?: string
  q?: string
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
  if (f.etapa) q = q.eq('etapa', f.etapa)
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

/** Pipeline: una columna por etapa con su primera página. */
export async function getCaptacionesPipeline(f: CaptacionFiltros, perPage: number): Promise<CaptacionColumna[]> {
  return Promise.all(
    CAPTACION_ETAPAS.map(async (e) => {
      const page = await getCaptacionesPage({ ...f, etapa: e.id }, null, perPage)
      return { etapa: e.id, captaciones: page.data, total: page.total, nextCursor: page.nextCursor }
    })
  )
}

function conteoQuery(f: Pick<CaptacionFiltros, 'soloAsesorId' | 'asesorId'>) {
  const supabase = createAdminClient()
  let q = supabase.from(TABLE).select('id', { count: 'exact', head: true }).neq('estatus', CAPTACION_ESTATUS.DESCARTADA)
  if (f.soloAsesorId) q = q.eq('asesor_id', f.soloAsesorId)
  else if (f.asesorId) q = q.eq('asesor_id', f.asesorId)
  return q
}

async function contar(q: PromiseLike<{ count: number | null; error: { message: string } | null }>): Promise<number> {
  const { count, error } = await q
  if (error) throw new Error(error.message)
  return count ?? 0
}

/** Conteos de arriba (sin descartadas). Respeta el alcance del asesor. */
export async function getCaptacionesConteos(f: Pick<CaptacionFiltros, 'soloAsesorId' | 'asesorId'>) {
  const [enProceso, exclusivas, esperandoDocumentos, listas] = await Promise.all([
    contar(conteoQuery(f).neq('etapa', CAPTACION_ETAPA.LISTA_COMERCIALIZAR)),
    contar(conteoQuery(f).eq('modalidad', CAPTACION_MODALIDADES.EXCLUSIVA)),
    contar(conteoQuery(f).eq('etapa', CAPTACION_ETAPA.DOCUMENTACION)),
    contar(conteoQuery(f).eq('etapa', CAPTACION_ETAPA.LISTA_COMERCIALIZAR)),
  ])
  return { enProceso, exclusivas, esperandoDocumentos, listas }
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

export async function insertCaptaciones(rows: CaptacionInsert[]): Promise<Captacion[]> {
  if (rows.length === 0) return []
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).insert(rows).select('*')
  if (error) throw new Error(error.message)
  return (data ?? []) as Captacion[]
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

/** Captaciones con teléfono que aún no están en Whaapy (las más nuevas primero), para crearlas allá. */
export async function getCaptacionesParaWhaapy(limit: number): Promise<Pick<Captacion, 'id' | 'propietario' | 'telefono' | 'email' | 'asesor_id' | 'whaapy_contact_id'>[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('id, propietario, telefono, email, asesor_id, whaapy_contact_id')
    .is('whaapy_contact_id', null)
    .not('telefono', 'is', null)
    .neq('telefono', '')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error(error.message)
  return (data ?? []) as Pick<Captacion, 'id' | 'propietario' | 'telefono' | 'email' | 'asesor_id' | 'whaapy_contact_id'>[]
}

/** Ids de las captaciones de un asesor (para limitar su historial de actividad). */
export async function getCaptacionIdsDeAsesor(asesorId: string): Promise<string[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('id').eq('asesor_id', asesorId).limit(5000)
  if (error) throw new Error(error.message)
  return ((data ?? []) as { id: string }[]).map((r) => r.id)
}

/** Asesor que captó la propiedad (la captación ligada a ese id_propiedad más reciente). */
export async function getCaptadorDePropiedad(idPropiedad: string): Promise<string | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('asesor_id')
    .eq('id_propiedad', idPropiedad)
    .neq('estatus', CAPTACION_ESTATUS.DESCARTADA)
    .not('asesor_id', 'is', null)
    .order('folio', { ascending: false })
    .limit(1)
  if (error) throw new Error(error.message)
  return ((data ?? [])[0] as { asesor_id: string } | undefined)?.asesor_id ?? null
}

/**
 * Borradores de "Nueva captación" que el usuario dejó sin tocar (p. ej. recargó la página con el modal abierto):
 * sin nombre, sin contacto de Whaapy y sin ningún cambio desde que se crearon.
 */
export async function getBorradoresIntactos(userId: string, propietarioVacio: string): Promise<string[]> {
  const { data, error } = await createAdminClient()
    .from(TABLE)
    .select('id, created_at, updated_at')
    .eq('created_by', userId)
    .eq('propietario', propietarioVacio)
    .is('whaapy_contact_id', null)
    .limit(50)
  if (error) throw new Error(error.message)
  return (data ?? []).filter((r) => Date.parse(r.updated_at) === Date.parse(r.created_at)).map((r) => r.id)
}
