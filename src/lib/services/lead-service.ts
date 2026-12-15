import * as leadsDal from '@/lib/dal/leads'
import { getEtapas } from '@/lib/dal/lead-etapas'
import {
  WhaapyError,
  findContactByPhone,
  moveContactToStage,
  whaapyConfigurado,
} from '@/lib/whaapy/client'
import { setValorContacto } from '@/lib/whaapy/leads-extra'
import { asignarAgenteContacto, crearContacto } from '@/lib/whaapy/contactos'
import { agenteDeUsuario, mapearAgentes } from '@/lib/services/whaapy-asignacion-service'
import { getPerfilesBasicos } from '@/lib/dal/perfiles'
import { crearOperacionDesdeLead } from '@/lib/services/operacion-service'
import { LEAD_ETAPA_APARTADO } from '@/lib/utils/constants'
import type { Lead } from '@/types/leads'

export class LeadError extends Error {
  constructor(message: string, public status = 400) {
    super(message)
  }
}

/** Busca (y guarda) el contacto de Whaapy del lead por su teléfono. */
export async function resolverContactoWhaapy(lead: Lead): Promise<string | null> {
  if (lead.whaapy_contact_id) return lead.whaapy_contact_id
  if (!lead.telefono || !whaapyConfigurado()) return null
  const contacto = await findContactByPhone(lead.telefono)
  if (!contacto) return null
  await leadsDal.updateLead(lead.id, { whaapy_contact_id: contacto.id })
  return contacto.id
}

/**
 * Cambia la etapa en el CRM y la refleja en el embudo de Whaapy.
 * Si Whaapy falla, el cambio en el CRM se queda y se regresa un aviso.
 */
export async function cambiarEtapa(lead: Lead, etapaId: string, userId: string | null = null): Promise<{ lead: Lead; aviso?: string }> {
  const etapas = await getEtapas()
  const etapa = etapas.find((e) => e.id === etapaId)
  if (!etapa) throw new LeadError('La etapa no existe', 400)
  if (lead.etapa_id === etapaId) return { lead }

  const now = new Date().toISOString()
  const actualizado = await leadsDal.updateLead(lead.id, {
    etapa_id: etapaId,
    etapa_cambiada_at: now,
    ultima_actividad_at: now,
  })
  // Al llegar a Apartado nace la operación en Finanzas (no falla si ya existe).
  if (etapaId === LEAD_ETAPA_APARTADO) await crearOperacionDesdeLead(actualizado, userId)

  if (!etapa.whaapy_stage_id || !whaapyConfigurado()) return { lead: actualizado }
  try {
    const contactId = await resolverContactoWhaapy(actualizado)
    if (!contactId) return { lead: actualizado, aviso: 'Etapa guardada. El lead no está en Whaapy (sin contacto con ese teléfono), así que no se movió allá.' }
    await moveContactToStage(contactId, etapa.whaapy_stage_id)
    return { lead: actualizado }
  } catch (err) {
    const msg = err instanceof WhaapyError ? err.message : 'error'
    return { lead: actualizado, aviso: `Etapa guardada en el CRM, pero Whaapy no la actualizó: ${msg}` }
  }
}

/** Manda el valor del lead a su contacto de Whaapy. Regresa un aviso si no se pudo. */
export async function sincronizarValor(lead: Lead): Promise<string | undefined> {
  if (!whaapyConfigurado()) return undefined
  try {
    const contactId = await resolverContactoWhaapy(lead)
    if (!contactId) return 'Valor guardado. El lead no está en Whaapy, así que no se actualizó allá.'
    await setValorContacto(contactId, lead.valor)
    return undefined
  } catch (err) {
    const msg = err instanceof WhaapyError ? err.message : 'error'
    return `Valor guardado en el CRM, pero Whaapy no lo actualizó: ${msg}`
  }
}

/** Nombre del asesor para los avisos. */
async function nombreAsesor(userId: string): Promise<string> {
  const p = (await getPerfilesBasicos()).find((x) => x.id === userId)
  return p?.full_name || p?.email || 'El asesor'
}

/**
 * Lead dado de alta en la web: crea su contacto en Whaapy (con etapa y asesor) para que las
 * conversaciones que lleguen ya caigan asignadas. Regresa un aviso si algo no se pudo.
 */
export async function crearLeadEnWhaapy(lead: Lead): Promise<string | undefined> {
  if (!whaapyConfigurado()) return undefined
  if (!lead.telefono) return 'Lead creado. Sin teléfono no se puede crear en Whaapy.'
  try {
    const existente = await resolverContactoWhaapy(lead)
    if (existente) return sincronizarAsesor({ ...lead, whaapy_contact_id: existente })

    const mapa = await mapearAgentes()
    const agenteId = lead.asesor_id ? await agenteDeUsuario(lead.asesor_id, mapa) : null
    const etapa = (await getEtapas()).find((e) => e.id === lead.etapa_id)
    const contactId = await crearContacto({
      telefono: lead.telefono,
      nombre: lead.nombre,
      email: lead.email,
      funnelStageId: etapa?.whaapy_stage_id ?? null,
      agenteId,
    })
    await leadsDal.updateLead(lead.id, { whaapy_contact_id: contactId })
    if (lead.asesor_id && !agenteId) {
      return `Lead creado en Whaapy sin asignar: ${await nombreAsesor(lead.asesor_id)} no tiene usuario en Whaapy con el mismo correo o nombre.`
    }
    return undefined
  } catch (err) {
    const msg = err instanceof WhaapyError ? err.message : 'error'
    return `Lead creado en el CRM, pero no en Whaapy: ${msg}`
  }
}

/**
 * Asesor elegido en el CRM → agente asignado al contacto en Whaapy (reasigna sus conversaciones).
 * Si el lead aún no existe en Whaapy, lo crea. Regresa un aviso si no se pudo.
 */
export async function sincronizarAsesor(lead: Lead): Promise<string | undefined> {
  if (!whaapyConfigurado()) return undefined
  try {
    const contactId = await resolverContactoWhaapy(lead)
    if (!contactId) return crearLeadEnWhaapy(lead)
    const agenteId = lead.asesor_id ? await agenteDeUsuario(lead.asesor_id) : null
    if (lead.asesor_id && !agenteId) {
      return `Asesor guardado en el CRM. ${await nombreAsesor(lead.asesor_id)} no tiene usuario en Whaapy (mismo correo o nombre), así que allá no se asignó.`
    }
    await asignarAgenteContacto(contactId, agenteId)
    return undefined
  } catch (err) {
    const msg = err instanceof WhaapyError ? err.message : 'error'
    return `Asesor guardado en el CRM, pero Whaapy no lo asignó: ${msg}`
  }
}
