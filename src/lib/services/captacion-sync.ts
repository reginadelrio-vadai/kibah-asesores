import * as dal from '@/lib/dal/captaciones'
import { insertActividad, type CaptacionActividadInsert } from '@/lib/dal/captacion-actividad'
import { getContacto, nombreUsuarioWhaapy, searchContactosCaptacion, tieneTagCaptacion } from '@/lib/whaapy/captacion'
import type { WhaapyContact } from '@/lib/whaapy/client'
import { CAPTACION_ESTATUS, CAPTACION_ETAPA, CAPTACION_SIN_NOMBRE, CAPTACION_ORIGENES, CAPTACION_TAG } from '@/lib/utils/constants'
import { CAPTACION_SYNC_MAX_PAGES } from '@/lib/utils/constants-captacion'
import { enviarPendientes } from '@/lib/services/captacion-whaapy'

const ORIGEN_WHAAPY = 'Whaapy'
const ultimos10 = (tel: string | null | undefined) => (tel ?? '').replace(/\D/g, '').slice(-10)

function desdeContacto(c: Pick<WhaapyContact, 'id' | 'name' | 'phone_number' | 'email'>): dal.CaptacionInsert {
  return {
    propietario: c.name?.trim() || c.phone_number || CAPTACION_SIN_NOMBRE,
    telefono: c.phone_number,
    email: c.email,
    origen: (CAPTACION_ORIGENES as readonly string[]).includes(ORIGEN_WHAAPY) ? ORIGEN_WHAAPY : null,
    whaapy_contact_id: c.id,
    estatus: CAPTACION_ESTATUS.ACTIVA,
    etapa: CAPTACION_ETAPA.PROSPECTO,
  }
}

/** Renglón del historial "X etiquetó a Y con #captacion". usuario null = importado al sincronizar. */
function actividad(
  c: Pick<WhaapyContact, 'id' | 'name' | 'phone_number'>,
  captacionId: string | null,
  usuario: { id: string | null; nombre: string | null } = { id: null, nombre: null },
  ocurrido?: string | null
): CaptacionActividadInsert {
  return {
    captacion_id: captacionId,
    whaapy_contact_id: c.id,
    contacto_nombre: c.name?.trim() || null,
    telefono: c.phone_number,
    tag: CAPTACION_TAG,
    whaapy_usuario_id: usuario.id,
    usuario_nombre: usuario.nombre,
    ...(ocurrido ? { ocurrido_at: ocurrido } : {}),
  }
}

export interface CaptacionSyncResultado {
  creadas: number
  ligadas: number
  /** Captaciones del CRM (web) que se crearon en Whaapy en esta corrida. */
  enviadas: number
  nextCursor: string | null
}

/**
 * Trae de Whaapy los contactos con el tag de captación: crea las captaciones nuevas
 * y liga por teléfono las que se dieron de alta a mano. En la última tanda, manda a Whaapy
 * las captaciones con teléfono que aún no están allá (respaldo del webhook de la BD).
 */
export async function sincronizarCaptaciones(cursor: string | null): Promise<CaptacionSyncResultado> {
  const sinWhaapy = await dal.getCaptacionesSinWhaapy()
  const porTelefono = new Map(sinWhaapy.map((c) => [ultimos10(c.telefono), c.id]))
  let creadas = 0
  let ligadas = 0
  let next = cursor

  for (let page = 0; page < CAPTACION_SYNC_MAX_PAGES; page++) {
    const res = await searchContactosCaptacion(next)
    const existentes = await dal.getWhaapyIdsExistentes(res.contacts.map((c) => c.id))
    const nuevas: dal.CaptacionInsert[] = []
    const log: CaptacionActividadInsert[] = []
    for (const c of res.contacts) {
      if (existentes.has(c.id)) continue
      const ligarId = porTelefono.get(ultimos10(c.phone_number))
      if (ligarId) {
        await dal.updateCaptacion(ligarId, { whaapy_contact_id: c.id })
        porTelefono.delete(ultimos10(c.phone_number))
        log.push(actividad(c, ligarId))
        ligadas++
        continue
      }
      nuevas.push(desdeContacto(c))
    }
    const insertadas = await dal.insertCaptaciones(nuevas)
    const porContacto = new Map(insertadas.map((r) => [r.whaapy_contact_id, r.id]))
    for (const c of res.contacts) {
      const id = porContacto.get(c.id)
      if (id) log.push(actividad(c, id))
    }
    await insertActividad(log)
    creadas += insertadas.length
    next = res.pagination.has_more ? res.pagination.next_cursor : null
    if (!next) break
  }
  const enviadas = next ? 0 : await enviarPendientes()
  return { creadas, ligadas, enviadas, nextCursor: next }
}

export interface CambioContacto {
  contactId: string | null
  updatedFields: unknown
  /** updated_by del webhook: usuario de Whaapy que hizo el cambio. */
  updatedBy: string | null
  timestamp: string | null
}

/**
 * Webhook contact.updated: si el contacto ya trae el tag de captación, crea (o liga) su captación
 * y deja en el historial quién lo etiquetó y cuándo.
 */
export async function procesarContactoCaptacion({ contactId, updatedFields, updatedBy, timestamp }: CambioContacto): Promise<string> {
  if (!contactId) return 'sin contacto'
  if (Array.isArray(updatedFields) && !updatedFields.includes('tags')) return 'sin cambio de tags'
  if (await dal.findCaptacionByWhaapyContact(contactId)) return 'captación ya existe'

  const contacto = await getContacto(contactId)
  if (!contacto || !tieneTagCaptacion(contacto)) return 'sin tag de captación'

  const usuario = { id: updatedBy, nombre: await nombreUsuarioWhaapy(updatedBy) }
  const cuando = timestamp && !Number.isNaN(Date.parse(timestamp)) ? new Date(timestamp).toISOString() : null

  if (contacto.phone_number) {
    const porTel = await dal.findCaptacionByTelefono(contacto.phone_number)
    if (porTel) {
      if (!porTel.whaapy_contact_id) await dal.updateCaptacion(porTel.id, { whaapy_contact_id: contactId })
      await insertActividad([actividad(contacto, porTel.id, usuario, cuando)])
      return 'captación ligada'
    }
  }
  const creada = await dal.createCaptacion(desdeContacto(contacto))
  await insertActividad([actividad(contacto, creada.id, usuario, cuando)])
  return 'captación creada'
}
