import * as leadsDal from '@/lib/dal/leads'
import { findContactByPhone, whaapyConfigurado } from '@/lib/whaapy/client'
import { getContactoDetalle, getConversacion } from '@/lib/whaapy/leads-extra'
import { aplicarDatosWhaapy } from '@/lib/services/whaapy-datos-lead'
import { etapaLocal, origenDesdeTags } from '@/lib/services/whaapy-sync-service'
import { mapearAgentes } from '@/lib/services/whaapy-asignacion-service'
import { crearOperacionDesdeLead } from '@/lib/services/operacion-service'
import { LEAD_ETAPA_APARTADO } from '@/lib/utils/constants'
import type { Lead } from '@/types/leads'

export interface RefreshResultado {
  /** Cuántas cosas cambiaron (0 = el lead ya estaba al día). */
  cambios: number
}

/**
 * Al abrir un lead: vuelve a leer su contacto en Whaapy y trae lo nuevo (etapa, origen por tags,
 * motivo de compra, rango de presupuesto, notas y asesor de su conversación).
 * Si el lead no está ligado a Whaapy, lo intenta ligar por teléfono.
 */
export async function refrescarLeadDesdeWhaapy(lead: Lead): Promise<RefreshResultado> {
  if (!whaapyConfigurado()) return { cambios: 0 }

  let contactId = lead.whaapy_contact_id
  let cambios = 0
  if (!contactId && lead.telefono) {
    const c = await findContactByPhone(lead.telefono)
    if (c) {
      contactId = c.id
      await leadsDal.updateLead(lead.id, { whaapy_contact_id: c.id })
      cambios++
    }
  }
  if (!contactId) return { cambios }

  const detalle = await getContactoDetalle(contactId)
  if (!detalle) return { cambios }
  const { contacto, conversacionId } = detalle

  const patch: Partial<Lead> = {}
  const etapaId = await etapaLocal(contacto.funnel_stage?.id ?? null)
  if (etapaId && etapaId !== lead.etapa_id) {
    patch.etapa_id = etapaId
    patch.etapa_cambiada_at = new Date().toISOString()
  }
  const campana = origenDesdeTags(contacto.tags)
  if (campana && campana !== lead.campana) patch.campana = campana
  if (conversacionId && conversacionId !== lead.whaapy_conversation_id) patch.whaapy_conversation_id = conversacionId

  // Asesor: el agente asignado al contacto; si no tiene, el de su conversación.
  const asesorId = contacto.assigned_agent_id
    ? await usuarioDeAgente(contacto.assigned_agent_id)
    : conversacionId
      ? await asesorDeConversacion(conversacionId)
      : null
  if (asesorId && asesorId !== lead.asesor_id) patch.asesor_id = asesorId

  if (Object.keys(patch).length > 0) {
    const actualizado = await leadsDal.updateLead(lead.id, patch)
    if (patch.etapa_id === LEAD_ETAPA_APARTADO) await crearOperacionDesdeLead(actualizado, null)
    cambios += Object.keys(patch).length
  }

  const datos = await aplicarDatosWhaapy(
    [contacto],
    [{ id: lead.id, etapa_id: lead.etapa_id, whaapy_contact_id: contactId, campana: lead.campana, motivo: lead.motivo, presupuesto: lead.presupuesto, asesor_id: lead.asesor_id }]
  )
  return { cambios: cambios + datos.notas + datos.campos }
}

/** Usuario del CRM del agente asignado a la conversación (null si no hay o no tiene usuario). */
async function asesorDeConversacion(conversacionId: string): Promise<string | null> {
  const conv = await getConversacion(conversacionId).catch(() => null)
  return conv?.agenteId ? usuarioDeAgente(conv.agenteId) : null
}

async function usuarioDeAgente(agenteId: string): Promise<string | null> {
  const { usuarios } = await mapearAgentes()
  return usuarios.get(agenteId) ?? null
}
