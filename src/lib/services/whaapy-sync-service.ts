import * as leadsDal from '@/lib/dal/leads'
import { getEtapaByWhaapyId, getEtapas, syncEtapasDesdeWhaapy } from '@/lib/dal/lead-etapas'
import { listContacts, listStages, type WhaapyContact } from '@/lib/whaapy/client'
import { esEtapaCaptacion, getContacto, tieneTagCaptacion } from '@/lib/whaapy/captacion'
import { esContactoDeCaptacion } from '@/lib/services/captacion-whaapy'
import { procesarContactoCaptacion } from '@/lib/services/captacion-sync'
import { esTagAbandono } from '@/lib/utils/abandono'
import { crearOperacionDesdeLead } from '@/lib/services/operacion-service'
import { aplicarAgentesContactos, aplicarAsignacion } from '@/lib/services/whaapy-asignacion-service'
import { aplicarDatosContacto, aplicarDatosWhaapy, camposLeadNuevo, type ContactoConDatos } from '@/lib/services/whaapy-datos-lead'
import { LEAD_ETAPA_APARTADO, LEAD_ETAPA_NUEVO, LEAD_ORIGENES, WHAAPY_AUTO_SYNC_MIN_MS, WHAAPY_EVENTOS, WHAAPY_SYNC_MAX_PAGES } from '@/lib/utils/constants'

const ORIGEN_WHAAPY = LEAD_ORIGENES[1]
const ultimos10 = (tel: string | null | undefined) => (tel ?? '').replace(/\D/g, '').slice(-10)

/**
 * De dónde llegó el lead: los tags del contacto en Whaapy (juarez, suderman…), sin el de captación.
 * Se guarda en `campana` y la ficha lo muestra como origen.
 */
export function origenDesdeTags(tags: unknown): string | null {
  if (!Array.isArray(tags)) return null
  const limpios = tags
    .filter((t): t is string => typeof t === 'string' && !!t.trim())
    .map((t) => t.trim())
    .filter((t) => !tieneTagCaptacion({ tags: [t] }))
  // Todos los tags, sin cortar: el CRM debe quedar igual que Whaapy (antes se cortaba a 120
  // caracteres y 682 leads perdieron el tag "abandoned"). El de abandonado va primero para verlo rápido.
  const unicos = Array.from(new Set(limpios))
  const ordenados = [...unicos.filter(esTagAbandono), ...unicos.filter((t) => !esTagAbandono(t))]
  return ordenados.length ? ordenados.join(', ') : null
}

/** Etapas de Leads = embudo de Whaapy sin la etapa "Captación" (esa es de propietarios). */
export async function sincronizarEtapas() {
  const stages = (await listStages()).filter((s) => !esEtapaCaptacion(s.name))
  return syncEtapasDesdeWhaapy(stages.map((s) => ({ id: s.id, name: s.name, position: s.position, color: s.color })))
}

export interface SyncResultado {
  etapas: { creadas: number; actualizadas: number }
  creados: number
  actualizados: number
  ligados: number
  /** Notas creadas con motivo_de_compra, rango_presupuesto y notas del contacto. */
  notas: number
  nextCursor: string | null
}

export interface PaginaCtx {
  etapaPorWhaapy: Map<string, string>
  /** Lead creado a mano (sin contacto de Whaapy) con ese teléfono, para ligarlo. */
  ligarPorTelefono: (telefono: string | null) => Promise<string | null>
}

export interface PaginaResultado {
  creados: number
  actualizados: number
  ligados: number
  notas: number
}

/** Crea, liga o actualiza los leads de una página de contactos de Whaapy y les pasa sus datos. */
export async function procesarPagina(contacts: WhaapyContact[], ctx: PaginaCtx): Promise<PaginaResultado> {
  const r: PaginaResultado = { creados: 0, actualizados: 0, ligados: 0, notas: 0 }
  // Leads = contactos en el embudo SIN el tag de captación ni en la etapa "Captación" (propietarios).
  const enEmbudo = contacts.filter((c) => c.funnel_stage?.id && !tieneTagCaptacion(c) && !esEtapaCaptacion(c.funnel_stage.name))
  const existentes = await leadsDal.getLeadsByWhaapyIds(enEmbudo.map((c) => c.id))
  const porContacto = new Map(existentes.map((l) => [l.whaapy_contact_id as string, l]))

  const nuevos: leadsDal.LeadInsert[] = []
  for (const c of enEmbudo) {
    const etapaId = ctx.etapaPorWhaapy.get(c.funnel_stage!.id) ?? LEAD_ETAPA_NUEVO
    const campana = origenDesdeTags(c.tags)
    const existente = porContacto.get(c.id)
    if (existente) {
      const cambiaEtapa = existente.etapa_id !== etapaId
      const cambiaOrigen = !!campana && existente.campana !== campana
      if (cambiaEtapa || cambiaOrigen) {
        const lead = await leadsDal.updateLead(existente.id, {
          ...(cambiaEtapa ? { etapa_id: etapaId, etapa_cambiada_at: new Date().toISOString() } : {}),
          ...(cambiaOrigen ? { campana } : {}),
        })
        if (cambiaEtapa && etapaId === LEAD_ETAPA_APARTADO) await crearOperacionDesdeLead(lead, null)
        if (cambiaEtapa) r.actualizados++
      }
      continue
    }
    const ligarId = await ctx.ligarPorTelefono(c.phone_number)
    if (ligarId) {
      await leadsDal.updateLead(ligarId, { whaapy_contact_id: c.id, etapa_id: etapaId, ...(campana ? { campana } : {}) })
      r.ligados++
      continue
    }
    nuevos.push(leadDesdeContacto(c, etapaId))
  }
  r.creados = await leadsDal.insertLeads(nuevos)

  // Motivo de compra, rango de presupuesto y notas: a todos los leads ligados de esta página.
  const ligadosPagina = await leadsDal.getLeadsByWhaapyIds(contacts.map((c) => c.id))
  r.notas = (await aplicarDatosWhaapy(contacts, ligadosPagina)).notas
  // Asesor: el agente asignado al contacto en Whaapy.
  await aplicarAgentesContactos(contacts, ligadosPagina)
  return r
}

export async function mapaEtapas(): Promise<Map<string, string>> {
  const etapas = await getEtapas()
  return new Map(etapas.filter((e) => e.whaapy_stage_id).map((e) => [e.whaapy_stage_id as string, e.id]))
}

/**
 * Trae del embudo de Whaapy los contactos que están en alguna etapa y los deja como leads:
 * crea los nuevos, liga por teléfono los que se dieron de alta a mano y actualiza la etapa.
 * Procesa hasta WHAAPY_SYNC_MAX_PAGES páginas; si quedan más, regresa nextCursor para continuar.
 */
export async function sincronizarContactos(cursor: string | null): Promise<SyncResultado> {
  const etapasRes = await sincronizarEtapas()
  const etapaPorWhaapy = await mapaEtapas()

  const sinWhaapy = await leadsDal.getLeadsSinWhaapy()
  const porTelefono = new Map(sinWhaapy.map((l) => [ultimos10(l.telefono), l.id]))
  const ligarPorTelefono = async (tel: string | null) => {
    const id = porTelefono.get(ultimos10(tel)) ?? null
    if (id) porTelefono.delete(ultimos10(tel))
    return id
  }

  const tot: PaginaResultado = { creados: 0, actualizados: 0, ligados: 0, notas: 0 }
  let next = cursor
  for (let page = 0; page < WHAAPY_SYNC_MAX_PAGES; page++) {
    const res = await listContacts(next)
    const r = await procesarPagina(res.contacts, { etapaPorWhaapy, ligarPorTelefono })
    tot.creados += r.creados
    tot.actualizados += r.actualizados
    tot.ligados += r.ligados
    tot.notas += r.notas
    next = res.pagination.has_more ? res.pagination.next_cursor : null
    if (!next) break
  }

  return { etapas: etapasRes, ...tot, nextCursor: next }
}

let ultimaRecientes = 0

/**
 * Sincronización ligera y automática: solo la página de contactos modificados más recientemente.
 * La pide la pantalla de Leads al abrir y cada pocos minutos; si otra corrida fue hace muy poco, no hace nada.
 */
export async function sincronizarRecientes(): Promise<PaginaResultado & { omitido: boolean }> {
  const vacio = { creados: 0, actualizados: 0, ligados: 0, notas: 0 }
  if (Date.now() - ultimaRecientes < WHAAPY_AUTO_SYNC_MIN_MS) return { ...vacio, omitido: true }
  ultimaRecientes = Date.now()
  await sincronizarEtapas()
  const etapaPorWhaapy = await mapaEtapas()
  const res = await listContacts(null, 'recientes')
  const ligarPorTelefono = async (tel: string | null) => {
    if (ultimos10(tel).length !== 10) return null
    const l = await leadsDal.findLeadByTelefono(tel as string)
    return l && !l.whaapy_contact_id ? l.id : null
  }
  return { ...(await procesarPagina(res.contacts, { etapaPorWhaapy, ligarPorTelefono })), omitido: false }
}

type ContactoNuevo = Pick<WhaapyContact, 'id' | 'name' | 'phone_number' | 'email' | 'created_at'> & ContactoConDatos & { tags?: unknown }

function leadDesdeContacto(c: ContactoNuevo, etapaId: string): leadsDal.LeadInsert {
  return {
    ...camposLeadNuevo(c),
    nombre: c.name?.trim() || c.phone_number || 'Sin nombre',
    telefono: c.phone_number,
    email: c.email,
    etapa_id: etapaId,
    origen: ORIGEN_WHAAPY,
    campana: origenDesdeTags(c.tags),
    whaapy_contact_id: c.id,
    created_at: c.created_at,
  } as leadsDal.LeadInsert
}

// ── Webhook ──────────────────────────────────────────────────────
interface WebhookEnvelope {
  event: string
  data: Record<string, unknown>
}

const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

export async function etapaLocal(whaapyStageId: string | null): Promise<string | null> {
  if (!whaapyStageId) return null
  let etapa = await getEtapaByWhaapyId(whaapyStageId)
  if (!etapa) {
    await sincronizarEtapas()
    etapa = await getEtapaByWhaapyId(whaapyStageId)
  }
  // La etapa "Captación" de Whaapy no es de Leads (aunque haya quedado guardada de un sync anterior).
  if (!etapa || esEtapaCaptacion(etapa.nombre)) return null
  return etapa.id
}

async function buscarLead(contactId: string | null, telefono: string | null) {
  if (contactId) {
    const l = await leadsDal.findLeadByWhaapyContact(contactId)
    if (l) return l
  }
  if (telefono) {
    const l = await leadsDal.findLeadByTelefono(telefono)
    if (l && contactId && !l.whaapy_contact_id) await leadsDal.updateLead(l.id, { whaapy_contact_id: contactId })
    return l
  }
  return null
}

/** Aplica un evento de Whaapy. Regresa qué se hizo (para el log del webhook). */
export async function procesarEvento(body: WebhookEnvelope): Promise<string> {
  const d = body.data ?? {}
  const contactId = str(d.contact_id) ?? str(d.id)
  const message = (d.message ?? {}) as Record<string, unknown>
  const telefono = str(d.phone_number) ?? str(message.from)

  switch (body.event) {
    case WHAAPY_EVENTOS.STAGE_CHANGED: {
      const etapaId = await etapaLocal(str(d.new_stage_id))
      if (!etapaId) return 'etapa sin mapear'
      const lead = await buscarLead(contactId, telefono)
      const now = new Date().toISOString()
      if (lead) {
        if (lead.etapa_id === etapaId) return 'sin cambios'
        const actualizado = await leadsDal.updateLead(lead.id, { etapa_id: etapaId, etapa_cambiada_at: now })
        if (etapaId === LEAD_ETAPA_APARTADO) await crearOperacionDesdeLead(actualizado, null)
        return 'etapa actualizada'
      }
      if (!contactId) return 'sin contacto'
      if (await esContactoDeCaptacion(contactId, telefono, undefined, true)) return 'contacto de captación (no es lead)'
      await leadsDal.createLead(leadDesdeContacto({ id: contactId, name: null, phone_number: telefono, email: null, created_at: now }, etapaId))
      return 'lead creado'
    }
    case WHAAPY_EVENTOS.CONTACT_CREATED: {
      if (!contactId) return 'sin contacto'
      const lead = await buscarLead(contactId, telefono)
      if (lead) return 'ya existe'
      if (await esContactoDeCaptacion(contactId, telefono, d.tags)) return 'contacto de captación (no es lead)'
      await leadsDal.createLead(
        leadDesdeContacto({ id: contactId, name: str(d.name), phone_number: telefono, email: str(d.email), tags: d.tags, created_at: new Date().toISOString() }, LEAD_ETAPA_NUEVO)
      )
      return 'lead creado'
    }
    case WHAAPY_EVENTOS.MESSAGE_RECEIVED: {
      const lead = await buscarLead(contactId, telefono)
      if (!lead) return 'sin lead'
      await leadsDal.updateLead(lead.id, {
        no_leido: true,
        ultimo_mensaje_at: new Date().toISOString(),
        whaapy_conversation_id: str(d.conversation_id) ?? lead.whaapy_conversation_id,
      })
      return 'mensaje registrado'
    }
    case WHAAPY_EVENTOS.CONTACT_UPDATED: {
      // Actualiza origen (tags), motivo, presupuesto y notas del lead; si trae el tag de captación, crea la captación.
      const origen = await actualizarLeadDesdeContacto(contactId, d.updated_fields)
      const captacion = await procesarContactoCaptacion({ contactId, updatedFields: d.updated_fields, updatedBy: str(d.updated_by), timestamp: str(d.timestamp) })
      return origen ? `${origen}; ${captacion}` : captacion
    }
    case WHAAPY_EVENTOS.CONVERSATION_ASSIGNED:
      return aplicarAsignacion(str(d.assigned_to) ?? str(obj(d.assigned_to).id) ?? str(obj(d.assignedTo).agentId), str(d.contact_id), telefono)
    default:
      return 'ignorado'
  }
}

/**
 * contact.updated: el origen del lead (campana) sigue a los tags de Whaapy y los campos
 * motivo_de_compra / rango_presupuesto / notas se pasan como notas del lead.
 */
async function actualizarLeadDesdeContacto(contactId: string | null, updatedFields: unknown): Promise<string | null> {
  if (!contactId) return null
  const lead = await leadsDal.findLeadByWhaapyContact(contactId)
  if (!lead) return null
  const contacto = await getContacto(contactId)
  if (!contacto) return null
  const hecho: string[] = []
  if (!Array.isArray(updatedFields) || updatedFields.includes('tags')) {
    const campana = origenDesdeTags(contacto.tags)
    if (campana && campana !== lead.campana) {
      await leadsDal.updateLead(lead.id, { campana })
      hecho.push('origen actualizado')
    }
  }
  const datos = await aplicarDatosContacto(contacto)
  if (datos) hecho.push(datos)
  return hecho.length ? hecho.join('; ') : null
}
