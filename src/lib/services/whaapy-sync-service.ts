import * as leadsDal from '@/lib/dal/leads'
import { getEtapaByWhaapyId, getEtapas, syncEtapasDesdeWhaapy } from '@/lib/dal/lead-etapas'
import { listContacts, listStages, type WhaapyContact } from '@/lib/whaapy/client'
import { procesarContactoCaptacion } from '@/lib/services/captacion-sync'
import { crearOperacionDesdeLead } from '@/lib/services/operacion-service'
import { LEAD_ETAPA_APARTADO, LEAD_ETAPA_NUEVO, LEAD_ORIGENES, WHAAPY_EVENTOS, WHAAPY_SYNC_MAX_PAGES } from '@/lib/utils/constants'

const ORIGEN_WHAAPY = LEAD_ORIGENES[1]
const ultimos10 = (tel: string | null | undefined) => (tel ?? '').replace(/\D/g, '').slice(-10)

export async function sincronizarEtapas() {
  const stages = await listStages()
  return syncEtapasDesdeWhaapy(stages.map((s) => ({ id: s.id, name: s.name, position: s.position, color: s.color })))
}

export interface SyncResultado {
  etapas: { creadas: number; actualizadas: number }
  creados: number
  actualizados: number
  ligados: number
  nextCursor: string | null
}

/**
 * Trae del embudo de Whaapy los contactos que están en alguna etapa y los deja como leads:
 * crea los nuevos, liga por teléfono los que se dieron de alta a mano y actualiza la etapa.
 * Procesa hasta WHAAPY_SYNC_MAX_PAGES páginas; si quedan más, regresa nextCursor para continuar.
 */
export async function sincronizarContactos(cursor: string | null): Promise<SyncResultado> {
  const etapasRes = await sincronizarEtapas()
  const etapas = await getEtapas()
  const etapaPorWhaapy = new Map(etapas.filter((e) => e.whaapy_stage_id).map((e) => [e.whaapy_stage_id as string, e.id]))

  const sinWhaapy = await leadsDal.getLeadsSinWhaapy()
  const porTelefono = new Map(sinWhaapy.map((l) => [ultimos10(l.telefono), l.id]))

  let creados = 0
  let actualizados = 0
  let ligados = 0
  let next = cursor

  for (let page = 0; page < WHAAPY_SYNC_MAX_PAGES; page++) {
    const res = await listContacts(next)
    const enEmbudo = res.contacts.filter((c) => c.funnel_stage?.id)
    const existentes = await leadsDal.getLeadsByWhaapyIds(enEmbudo.map((c) => c.id))
    const porContacto = new Map(existentes.map((l) => [l.whaapy_contact_id as string, l]))

    const nuevos: leadsDal.LeadInsert[] = []
    for (const c of enEmbudo) {
      const etapaId = etapaPorWhaapy.get(c.funnel_stage!.id) ?? LEAD_ETAPA_NUEVO
      const existente = porContacto.get(c.id)
      if (existente) {
        if (existente.etapa_id !== etapaId) {
          const lead = await leadsDal.updateLead(existente.id, { etapa_id: etapaId, etapa_cambiada_at: new Date().toISOString() })
          if (etapaId === LEAD_ETAPA_APARTADO) await crearOperacionDesdeLead(lead, null)
          actualizados++
        }
        continue
      }
      const ligarId = porTelefono.get(ultimos10(c.phone_number))
      if (ligarId) {
        await leadsDal.updateLead(ligarId, { whaapy_contact_id: c.id, etapa_id: etapaId })
        porTelefono.delete(ultimos10(c.phone_number))
        ligados++
        continue
      }
      nuevos.push(leadDesdeContacto(c, etapaId))
    }
    creados += await leadsDal.insertLeads(nuevos)

    next = res.pagination.has_more ? res.pagination.next_cursor : null
    if (!next) break
  }

  return { etapas: etapasRes, creados, actualizados, ligados, nextCursor: next }
}

function leadDesdeContacto(c: Pick<WhaapyContact, 'id' | 'name' | 'phone_number' | 'email' | 'created_at'>, etapaId: string): leadsDal.LeadInsert {
  return {
    nombre: c.name?.trim() || c.phone_number || 'Sin nombre',
    telefono: c.phone_number,
    email: c.email,
    etapa_id: etapaId,
    origen: ORIGEN_WHAAPY,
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

async function etapaLocal(whaapyStageId: string | null): Promise<string | null> {
  if (!whaapyStageId) return null
  let etapa = await getEtapaByWhaapyId(whaapyStageId)
  if (!etapa) {
    await sincronizarEtapas()
    etapa = await getEtapaByWhaapyId(whaapyStageId)
  }
  return etapa?.id ?? null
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
      await leadsDal.createLead(leadDesdeContacto({ id: contactId, name: null, phone_number: telefono, email: null, created_at: now }, etapaId))
      return 'lead creado'
    }
    case WHAAPY_EVENTOS.CONTACT_CREATED: {
      if (!contactId) return 'sin contacto'
      const lead = await buscarLead(contactId, telefono)
      if (lead) return 'ya existe'
      await leadsDal.createLead(
        leadDesdeContacto({ id: contactId, name: str(d.name), phone_number: telefono, email: str(d.email), created_at: new Date().toISOString() }, LEAD_ETAPA_NUEVO)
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
      // Captación: el contacto recibió el tag de propietario a captar.
      return procesarContactoCaptacion({ contactId, updatedFields: d.updated_fields, updatedBy: str(d.updated_by), timestamp: str(d.timestamp) })
    }
    default:
      return 'ignorado'
  }
}
