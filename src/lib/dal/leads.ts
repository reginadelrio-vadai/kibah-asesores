import { createAdminClient } from '@/lib/supabase/admin'
import { escapeIlike } from '@/lib/utils/ilike'
import { haceDias, inicioFechaLocal } from '@/lib/utils/fechas'
import {
  CRM_TABLES,
  LEAD_ALERTA_DIAS_DEFAULT,
  LEAD_FILTROS,
  LEADS_NUEVOS_DIAS,
  LEADS_PER_COLUMN,
  LEADS_PER_PAGE,
  RPC_PIPELINE_RESUMEN,
} from '@/lib/utils/constants'
import { getEtapas } from '@/lib/dal/lead-etapas'
import type { KanbanColumna, Lead, LeadEtapa, LeadListItem } from '@/types/leads'

const VIEW = CRM_TABLES.LEADS_VIEW
const TABLE = CRM_TABLES.LEADS

export interface LeadFiltros {
  /** Si viene, solo leads de este asesor (asesores sin acceso total). */
  soloAsesorId?: string
  /** Filtro de asesor elegido en pantalla (Director/Gerencia). */
  asesorId?: string
  etapaId?: string
  q?: string
  /** Rangos de fecha (YYYY-MM-DD, días locales completos). */
  creadoDesde?: string
  creadoHasta?: string
  /** Última actividad del asesor en el CRM (ultima_actividad_at). */
  actividadDesde?: string
  actividadHasta?: string
  /** Último mensaje de WhatsApp del cliente (ultimo_mensaje_at). */
  mensajeDesde?: string
  mensajeHasta?: string
  chips?: string[]
}

/** Etapas que generan aviso de "sin tocar" (las cerradas no). */
function etapasConAlerta(etapas: LeadEtapa[]): string[] {
  return etapas.filter((e) => e.alerta_dias !== null).map((e) => e.id)
}

function baseQuery(f: LeadFiltros, etapas: LeadEtapa[]) {
  const supabase = createAdminClient()
  let q = supabase.from(VIEW).select('*', { count: 'exact' })

  if (f.soloAsesorId) q = q.eq('asesor_id', f.soloAsesorId)
  else if (f.asesorId) q = q.eq('asesor_id', f.asesorId)
  if (f.etapaId) q = q.eq('etapa_id', f.etapaId)
  const rangos = [
    ['created_at', f.creadoDesde, f.creadoHasta],
    ['ultima_actividad_at', f.actividadDesde, f.actividadHasta],
    ['ultimo_mensaje_at', f.mensajeDesde, f.mensajeHasta],
  ] as const
  for (const [col, desde, hasta] of rangos) {
    if (desde) q = q.gte(col, inicioFechaLocal(desde).toISOString())
    if (hasta) q = q.lt(col, inicioFechaLocal(hasta, 1).toISOString())
  }

  if (f.q) {
    // Comas y paréntesis rompen el filtro or() de PostgREST.
    const term = escapeIlike(f.q.replace(/[,()]/g, ' '))
    if (term) q = q.or(`nombre.ilike.%${term}%,telefono.ilike.%${term}%,email.ilike.%${term}%`)
  }

  const chips = new Set(f.chips ?? [])
  if (chips.has(LEAD_FILTROS.NUEVOS)) q = q.gte('created_at', haceDias(LEADS_NUEVOS_DIAS).toISOString())
  if (chips.has(LEAD_FILTROS.NO_LEIDOS)) q = q.eq('no_leido', true)
  if (chips.has(LEAD_FILTROS.CON_TAREAS)) q = q.gt('tareas_pendientes', 0)
  if (chips.has(LEAD_FILTROS.VENCIDAS)) q = q.gt('tareas_vencidas', 0)
  if (chips.has(LEAD_FILTROS.SIN_TAREAS)) q = q.eq('tareas_pendientes', 0)
  if (chips.has(LEAD_FILTROS.SIN_ASIGNAR) && !f.soloAsesorId) q = q.is('asesor_id', null)
  if (chips.has(LEAD_FILTROS.SIN_TOCAR)) {
    q = q
      .lt('ultima_actividad_at', haceDias(LEAD_ALERTA_DIAS_DEFAULT).toISOString())
      .in('etapa_id', etapasConAlerta(etapas))
  }
  return q
}

interface LeadsPage {
  data: LeadListItem[]
  total: number
  nextCursor: string | null
}

/** Lista paginada por folio (cursor). Sirve para la vista de lista y para "ver más" de una columna. */
export async function getLeadsPage(
  f: LeadFiltros,
  cursor?: string | null,
  perPage = LEADS_PER_PAGE,
  etapas?: LeadEtapa[]
): Promise<LeadsPage> {
  let q = baseQuery(f, etapas ?? (await getEtapas()))
    .order('folio', { ascending: false })
    .limit(perPage + 1)
  if (cursor) q = q.lt('folio', cursor)

  const { data, error, count } = await q
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as LeadListItem[]
  const hasMore = rows.length > perPage
  if (hasMore) rows.pop()
  return {
    data: rows,
    total: count ?? rows.length,
    nextCursor: hasMore && rows.length > 0 ? String(rows[rows.length - 1].folio) : null,
  }
}

export interface PipelineResumen {
  etapa_id: string
  leads: number
  valor: number
}

/** Leads y valor por etapa (valor del cliente o, si no hay, su presupuesto). asesorId null = todos. */
export async function getPipelineResumen(asesorId: string | null): Promise<PipelineResumen[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.rpc(RPC_PIPELINE_RESUMEN, { p_asesor: asesorId })
  if (error) throw new Error(error.message)
  return ((data ?? []) as { etapa_id: string; leads: number | string; valor: number | string }[]).map((r) => ({
    etapa_id: r.etapa_id,
    leads: Number(r.leads) || 0,
    valor: Number(r.valor) || 0,
  }))
}

/** Kanban: primera página de cada etapa con su total y valor. */
export async function getKanban(f: LeadFiltros): Promise<KanbanColumna[]> {
  const etapas = await getEtapas()
  const visibles = f.etapaId ? etapas.filter((e) => e.id === f.etapaId) : etapas
  const conFechas = !!(f.creadoDesde || f.creadoHasta || f.actividadDesde || f.actividadHasta || f.mensajeDesde || f.mensajeHasta)
  const sinFiltros = !f.q && !conFechas && (f.chips ?? []).length === 0
  const resumen = new Map(
    (await getPipelineResumen(f.soloAsesorId ?? f.asesorId ?? null)).map((r) => [r.etapa_id, r.valor])
  )
  return Promise.all(
    visibles.map(async (etapa) => {
      const page = await getLeadsPage({ ...f, etapaId: etapa.id }, null, LEADS_PER_COLUMN, etapas)
      // Con búsqueda, fechas o chips el total por etapa no aplica: se suma solo lo cargado.
      const valor = sinFiltros
        ? resumen.get(etapa.id) ?? 0
        : page.data.reduce((a, l) => a + (Number(l.valor ?? l.presupuesto) || 0), 0)
      return { etapa, leads: page.data, total: page.total, valor, nextCursor: page.nextCursor }
    })
  )
}

export async function getLeadById(id: string): Promise<LeadListItem | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(VIEW).select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as LeadListItem | null) ?? null
}

export async function getLeadsByIds(ids: string[]): Promise<Pick<Lead, 'id' | 'nombre' | 'etapa_id'>[]> {
  if (ids.length === 0) return []
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('id, nombre, etapa_id').in('id', ids)
  if (error) throw new Error(error.message)
  return (data ?? []) as Pick<Lead, 'id' | 'nombre' | 'etapa_id'>[]
}

export async function findLeadByTelefono(telefono: string): Promise<Lead | null> {
  const digits = telefono.replace(/\D/g, '').slice(-10)
  if (digits.length < 10) return null
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').ilike('telefono', `%${digits}`).limit(1)
  if (error) throw new Error(error.message)
  return ((data ?? [])[0] as Lead | undefined) ?? null
}

export async function findLeadByWhaapyContact(contactId: string): Promise<Lead | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('whaapy_contact_id', contactId).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as Lead | null) ?? null
}

export type LeadInsert = Partial<Omit<Lead, 'id' | 'folio' | 'created_at' | 'updated_at'>> & { nombre: string }

export async function createLead(data: LeadInsert): Promise<Lead> {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from(TABLE).insert(data).select('*').single()
  if (error) throw new Error(error.message)
  return row as Lead
}

/** Asigna el mismo asesor a varios leads de una vez. Regresa cuántos se actualizaron. */
export async function setAsesorLeads(ids: string[], asesorId: string): Promise<number> {
  if (ids.length === 0) return 0
  const { data, error } = await createAdminClient()
    .from(TABLE)
    .update({ asesor_id: asesorId, updated_at: new Date().toISOString() })
    .in('id', ids)
    .select('id')
  if (error) throw new Error(error.message)
  return data?.length ?? 0
}

export async function updateLead(id: string, patch: Partial<Lead>): Promise<Lead> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  return data as Lead
}

/** Marca actividad del asesor en el lead (nota, tarea, mensaje, documento...). */
export async function touchLead(id: string): Promise<void> {
  const supabase = createAdminClient()
  const now = new Date().toISOString()
  const { error } = await supabase.from(TABLE).update({ ultima_actividad_at: now, updated_at: now }).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteLead(id: string): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Leads activos de un asesor (o de todos) para calcular sugerencias de Mi Día. */
export async function getLeadsParaSugerencias(asesorId: string | null, etapaIds: string[], limit: number): Promise<LeadListItem[]> {
  if (etapaIds.length === 0) return []
  const supabase = createAdminClient()
  let q = supabase
    .from(VIEW)
    .select('*')
    .in('etapa_id', etapaIds)
    .eq('tareas_pendientes', 0)
    .order('ultima_actividad_at', { ascending: true })
    .limit(limit)
  if (asesorId) q = q.eq('asesor_id', asesorId)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return (data ?? []) as LeadListItem[]
}

/** Leads ya ligados a estos contactos de Whaapy. */
export type LeadDeWhaapy = Pick<Lead, 'id' | 'etapa_id' | 'whaapy_contact_id' | 'campana' | 'motivo' | 'presupuesto' | 'asesor_id'>

export async function getLeadsByWhaapyIds(ids: string[]): Promise<LeadDeWhaapy[]> {
  if (ids.length === 0) return []
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('id, etapa_id, whaapy_contact_id, campana, motivo, presupuesto, asesor_id')
    .in('whaapy_contact_id', ids)
  if (error) throw new Error(error.message)
  return (data ?? []) as LeadDeWhaapy[]
}

/** Leads sin contacto de Whaapy, para ligarlos por teléfono al sincronizar. */
export async function getLeadsSinWhaapy(limit = 5000): Promise<Pick<Lead, 'id' | 'telefono'>[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('id, telefono')
    .is('whaapy_contact_id', null)
    .not('telefono', 'is', null)
    .limit(limit)
  if (error) throw new Error(error.message)
  return (data ?? []) as Pick<Lead, 'id' | 'telefono'>[]
}

export async function insertLeads(rows: LeadInsert[]): Promise<number> {
  if (rows.length === 0) return 0
  const supabase = createAdminClient()
  const { error } = await supabase.from(TABLE).insert(rows)
  if (error) throw new Error(error.message)
  return rows.length
}

/** Leads cuyos teléfonos terminan en estos 10 dígitos (para ligar conversaciones de Whaapy). */
export async function getLeadsByUltimos10(digitos: string[]): Promise<Pick<Lead, 'id' | 'nombre' | 'telefono' | 'asesor_id' | 'etapa_id'>[]> {
  const limpios = Array.from(new Set(digitos.filter((d) => /^\d{10}$/.test(d))))
  if (limpios.length === 0) return []
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('id, nombre, telefono, asesor_id, etapa_id')
    .or(limpios.map((d) => `telefono.ilike.%${d}`).join(','))
  if (error) throw new Error(error.message)
  return (data ?? []) as Pick<Lead, 'id' | 'nombre' | 'telefono' | 'asesor_id' | 'etapa_id'>[]
}
