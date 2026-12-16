import { createAdminClient } from '@/lib/supabase/admin'
import { CITAS_PER_PAGE, CITAS_POR_LEAD_MAX, CRM_TABLES } from '@/lib/utils/constants'
import type { CitaEstatus, CitaListItem, CitasConteo, CitasResumen, LeadCita } from '@/types/citas'

const TABLE = CRM_TABLES.CITAS
const LOTE = 1000

export type CitaInsert = Omit<LeadCita, 'id' | 'folio' | 'created_at' | 'estatus_at'> & { estatus_at?: string | null; created_by: string }

/** Agrega nombre del lead, del asesor y del desarrollo. */
async function enriquecer(rows: LeadCita[]): Promise<CitaListItem[]> {
  if (rows.length === 0) return []
  const sb = createAdminClient()
  const uniq = <T,>(xs: (T | null)[]) => Array.from(new Set(xs.filter((x): x is T => x !== null)))
  const [leads, perfiles, des] = await Promise.all([
    sb.from(CRM_TABLES.LEADS).select('id, nombre').in('id', uniq(rows.map((r) => r.lead_id))),
    sb.from('profiles').select('id, full_name').in('id', uniq(rows.map((r) => r.asesor_id))),
    sb.from('desarrollos_view').select('id, nombre_kibah').in('id', uniq(rows.map((r) => r.desarrollo_id))),
  ])
  const nombreLead = new Map(((leads.data ?? []) as { id: string; nombre: string }[]).map((l) => [l.id, l.nombre]))
  const nombreAsesor = new Map(((perfiles.data ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name]))
  const nombreDes = new Map(((des.data ?? []) as { id: number; nombre_kibah: string | null }[]).map((d) => [d.id, d.nombre_kibah]))
  return rows.map((r) => ({
    ...r,
    lead_nombre: nombreLead.get(r.lead_id) ?? null,
    asesor_nombre: r.asesor_id ? nombreAsesor.get(r.asesor_id) ?? null : null,
    desarrollo_nombre: r.desarrollo_id ? nombreDes.get(r.desarrollo_id) ?? null : null,
  }))
}

export async function getCitasByLead(leadId: string): Promise<CitaListItem[]> {
  const { data, error } = await createAdminClient().from(TABLE).select('*').eq('lead_id', leadId).order('fecha_at', { ascending: false }).limit(CITAS_POR_LEAD_MAX)
  if (error) throw new Error(error.message)
  return enriquecer((data ?? []) as LeadCita[])
}

export async function getCitaById(id: string): Promise<LeadCita | null> {
  const { data, error } = await createAdminClient().from(TABLE).select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as LeadCita | null) ?? null
}

export async function createCita(c: CitaInsert): Promise<LeadCita> {
  const { data, error } = await createAdminClient().from(TABLE).insert(c).select('*').single()
  if (error) throw new Error(error.message)
  return data as LeadCita
}

export async function updateCita(id: string, patch: Partial<LeadCita>): Promise<LeadCita> {
  const { data, error } = await createAdminClient().from(TABLE).update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id).select('*').single()
  if (error) throw new Error(error.message)
  return data as LeadCita
}

export async function deleteCita(id: string): Promise<void> {
  const { error } = await createAdminClient().from(TABLE).delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export interface CitasFiltros {
  /** Asesores sin acceso total: solo sus citas. */
  soloAsesorId?: string
  asesorId?: string
  estatus?: CitaEstatus
  /** ISO, inclusive. */
  desde?: string
  /** ISO, exclusivo. */
  hasta?: string
}

/** Igualdades y rango de fechas de los filtros (se aplican igual en la lista y en el resumen). */
function condiciones(f: CitasFiltros): { eq: [string, string][]; desde?: string; hasta?: string } {
  const eq: [string, string][] = []
  if (f.soloAsesorId) eq.push(['asesor_id', f.soloAsesorId])
  else if (f.asesorId) eq.push(['asesor_id', f.asesorId])
  if (f.estatus) eq.push(['estatus', f.estatus])
  return { eq, desde: f.desde, hasta: f.hasta }
}

/** Página de citas (más recientes primero), cursor "<fecha_at>~<folio>". */
export async function getCitasPage(f: CitasFiltros, cursor?: string): Promise<{ data: CitaListItem[]; nextCursor: string | null }> {
  const k = condiciones(f)
  let q = createAdminClient().from(TABLE).select('*')
  for (const [c, v] of k.eq) q = q.eq(c, v)
  if (k.desde) q = q.gte('fecha_at', k.desde)
  if (k.hasta) q = q.lt('fecha_at', k.hasta)
  if (cursor) {
    const [fechaAt, folio] = cursor.split('~')
    q = q.or(`fecha_at.lt.${fechaAt},and(fecha_at.eq.${fechaAt},folio.lt.${folio})`)
  }
  const { data, error } = await q.order('fecha_at', { ascending: false }).order('folio', { ascending: false }).limit(CITAS_PER_PAGE + 1)
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as LeadCita[]
  const pagina = rows.slice(0, CITAS_PER_PAGE)
  const ultima = pagina[pagina.length - 1]
  return { data: await enriquecer(pagina), nextCursor: rows.length > CITAS_PER_PAGE && ultima ? `${ultima.fecha_at}~${ultima.folio}` : null }
}

const vacio = (): CitasConteo => ({ total: 0, agendada: 0, realizada: 0, no_asistio: 0, cancelada: 0 })

/** Conteo por estatus, total y por asesor, en el rango y filtros dados. */
export async function getCitasResumen(f: CitasFiltros): Promise<CitasResumen> {
  const sb = createAdminClient()
  const totales = vacio()
  const porAsesor = new Map<string, CitasConteo>()
  const k = condiciones(f)
  for (let off = 0; ; off += LOTE) {
    let q = sb.from(TABLE).select('asesor_id, estatus')
    for (const [c, v] of k.eq) q = q.eq(c, v)
    if (k.desde) q = q.gte('fecha_at', k.desde)
    if (k.hasta) q = q.lt('fecha_at', k.hasta)
    const { data, error } = await q.order('folio').range(off, off + LOTE - 1)
    if (error) throw new Error(error.message)
    const rows = (data ?? []) as { asesor_id: string | null; estatus: CitaEstatus }[]
    for (const r of rows) {
      const clave = r.asesor_id ?? ''
      const c = porAsesor.get(clave) ?? vacio()
      c.total++; c[r.estatus]++
      totales.total++; totales[r.estatus]++
      porAsesor.set(clave, c)
    }
    if (rows.length < LOTE) break
  }
  const ids = Array.from(porAsesor.keys()).filter(Boolean)
  const { data: perfiles } = ids.length ? await sb.from('profiles').select('id, full_name').in('id', ids) : { data: [] }
  const nombre = new Map(((perfiles ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name]))
  return {
    totales,
    porAsesor: Array.from(porAsesor.entries())
      .map(([id, c]) => ({ ...c, asesor_id: id || null, asesor_nombre: id ? nombre.get(id) ?? null : null }))
      .sort((a, b) => b.total - a.total),
  }
}

/** Nombre del desarrollo (para el evento de Google Calendar). */
export async function getNombreDesarrollo(id: number | null): Promise<string | null> {
  if (!id) return null
  const { data } = await createAdminClient().from('desarrollos_view').select('nombre_kibah').eq('id', id).maybeSingle()
  return (data as { nombre_kibah: string | null } | null)?.nombre_kibah ?? null
}
