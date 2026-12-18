import * as leadsDal from '@/lib/dal/leads'
import { getPerfilesBasicos } from '@/lib/dal/perfiles'
import { listAgentes, listConversacionesPagina } from '@/lib/whaapy/leads-extra'
import { WHAAPY_ASIGNACION_MAX_PAGES, WHAAPY_ASIGNACION_PAGINA, WHAAPY_CORREOS_ALIAS } from '@/lib/utils/constants'

const ultimos10 = (tel: string | null | undefined) => (tel ?? '').replace(/\D/g, '').slice(-10)
const normal = (s: string | null | undefined) =>
  (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

export interface MapaAgentes {
  /** agente de Whaapy → usuario del CRM */
  usuarios: Map<string, string>
  /** agentes de Whaapy que no tienen usuario en el CRM (ni por correo ni por nombre) */
  sinUsuario: string[]
  /** usuarios del CRM en el equipo de leads: solo a ellos se les pasan leads desde Whaapy */
  equipo: Set<string>
}

/**
 * Usuario del CRM al que Whaapy le pasa el lead: solo si está en el equipo de leads.
 * Si el agente de Whaapy está fuera del equipo, el lead se queda con el asesor que ya tenía.
 */
export function usuarioEntrante(mapa: MapaAgentes, agenteId: string | null | undefined): string | undefined {
  const userId = agenteId ? mapa.usuarios.get(agenteId) : undefined
  return userId && mapa.equipo.has(userId) ? userId : undefined
}

/** Cruza los agentes de Whaapy con los usuarios del CRM: primero por correo, luego por nombre completo. */
export async function mapearAgentes(): Promise<MapaAgentes> {
  const [agentes, perfiles] = await Promise.all([listAgentes(), getPerfilesBasicos()])
  const porEmail = new Map(perfiles.filter((p) => p.email).map((p) => [normal(p.email), p.id]))
  const porNombre = new Map(perfiles.filter((p) => p.full_name).map((p) => [normal(p.full_name), p.id]))
  const usuarios = new Map<string, string>()
  const sinUsuario: string[] = []
  for (const a of agentes) {
    const email = normal(a.email)
    const alias = normal(WHAAPY_CORREOS_ALIAS[email])
    const userId = (email && porEmail.get(email)) || (alias && porEmail.get(alias)) || (a.nombre && porNombre.get(normal(a.nombre))) || null
    if (userId) usuarios.set(a.id, userId)
    else sinUsuario.push(a.nombre || a.email || a.id)
  }
  return { usuarios, sinUsuario, equipo: new Set(perfiles.filter((p) => p.en_leads).map((p) => p.id)) }
}

export interface AsignacionResultado {
  asignados: number
  conversaciones: number
  sinUsuario: string[]
  incompleto: boolean
}

/**
 * Trae de Whaapy a qué agente está asignada cada conversación y lo pasa al asesor del lead
 * (ligado por teléfono). Whaapy manda: si difiere, se sobrescribe; si no hay agente, no se toca.
 */
export async function sincronizarAsignaciones(): Promise<AsignacionResultado> {
  const mapa = await mapearAgentes()
  const asesorPorTel = new Map<string, string>()
  let conversaciones = 0
  let hasMore = true
  let pagina = 0
  for (; hasMore && pagina < WHAAPY_ASIGNACION_MAX_PAGES; pagina++) {
    const res = await listConversacionesPagina(pagina * WHAAPY_ASIGNACION_PAGINA, WHAAPY_ASIGNACION_PAGINA)
    conversaciones += res.lista.length
    for (const c of res.lista) {
      const userId = usuarioEntrante(mapa, c.agenteId)
      const tel = ultimos10(c.telefono)
      if (userId && tel.length === 10 && !asesorPorTel.has(tel)) asesorPorTel.set(tel, userId)
    }
    hasMore = res.hasMore && res.lista.length > 0
  }

  const leads = await leadsDal.getLeadsByUltimos10(Array.from(asesorPorTel.keys()))
  const porAsesor = new Map<string, string[]>()
  for (const l of leads) {
    const userId = asesorPorTel.get(ultimos10(l.telefono))
    if (!userId || l.asesor_id === userId) continue
    porAsesor.set(userId, [...(porAsesor.get(userId) ?? []), l.id])
  }
  let asignados = 0
  for (const [userId, ids] of Array.from(porAsesor.entries())) asignados += await leadsDal.setAsesorLeads(ids, userId)

  return { asignados, conversaciones, sinUsuario: mapa.sinUsuario, incompleto: hasMore }
}

/** Webhook conversation.assigned: pasa el agente asignado al asesor del lead. */
export async function aplicarAsignacion(agenteId: string | null, contactId: string | null, telefono: string | null): Promise<string> {
  if (!agenteId || (!contactId && !telefono)) return 'asignación sin datos'
  const lead =
    (contactId ? await leadsDal.findLeadByWhaapyContact(contactId) : null) ??
    (telefono ? await leadsDal.findLeadByTelefono(telefono) : null)
  if (!lead) return 'sin lead'
  const mapa = await mapearAgentes()
  if (!mapa.usuarios.get(agenteId)) return 'agente sin usuario en el CRM'
  const userId = usuarioEntrante(mapa, agenteId)
  if (!userId) return 'agente fuera del equipo de leads'
  if (lead.asesor_id === userId) return 'sin cambios'
  await leadsDal.updateLead(lead.id, { asesor_id: userId })
  return 'asesor asignado'
}

/** Agente de Whaapy de un usuario del CRM (por correo o nombre). null si no tiene. */
export async function agenteDeUsuario(userId: string, mapa?: MapaAgentes): Promise<string | null> {
  const { usuarios } = mapa ?? (await mapearAgentes())
  for (const [agenteId, uid] of Array.from(usuarios.entries())) if (uid === userId) return agenteId
  return null
}

/**
 * Sync de contactos: el agente asignado al contacto en Whaapy (assigned_agent_id) pasa a ser el
 * asesor del lead. Solo consulta el equipo si algún contacto trae agente.
 */
export async function aplicarAgentesContactos(
  contactos: { id: string; assigned_agent_id?: string | null }[],
  leads: { id: string; whaapy_contact_id: string | null; asesor_id: string | null }[]
): Promise<number> {
  const conAgente = contactos.filter((c) => c.assigned_agent_id)
  if (conAgente.length === 0) return 0
  const mapa = await mapearAgentes()
  const porContacto = new Map(leads.map((l) => [l.whaapy_contact_id, l]))
  const porAsesor = new Map<string, string[]>()
  for (const c of conAgente) {
    const lead = porContacto.get(c.id)
    const userId = usuarioEntrante(mapa, c.assigned_agent_id)
    if (!lead || !userId || lead.asesor_id === userId) continue
    porAsesor.set(userId, [...(porAsesor.get(userId) ?? []), lead.id])
  }
  let n = 0
  for (const [userId, ids] of Array.from(porAsesor.entries())) n += await leadsDal.setAsesorLeads(ids, userId)
  return n
}
