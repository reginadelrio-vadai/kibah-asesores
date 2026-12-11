import * as dal from '@/lib/dal/captaciones'
import { getContacto, searchContactosCaptacion, tieneTagCaptacion } from '@/lib/whaapy/captacion'
import type { WhaapyContact } from '@/lib/whaapy/client'
import { CAPTACION_ESTATUS, CAPTACION_ORIGENES } from '@/lib/utils/constants'
import { CAPTACION_SYNC_MAX_PAGES } from '@/lib/utils/constants-captacion'

const ORIGEN_WHAAPY = 'Whaapy'
const ultimos10 = (tel: string | null | undefined) => (tel ?? '').replace(/\D/g, '').slice(-10)

function desdeContacto(c: Pick<WhaapyContact, 'id' | 'name' | 'phone_number' | 'email'>): dal.CaptacionInsert {
  return {
    propietario: c.name?.trim() || c.phone_number || 'Sin nombre',
    telefono: c.phone_number,
    email: c.email,
    origen: (CAPTACION_ORIGENES as readonly string[]).includes(ORIGEN_WHAAPY) ? ORIGEN_WHAAPY : null,
    whaapy_contact_id: c.id,
    estatus: CAPTACION_ESTATUS.ACTIVA,
    paso: 1,
  }
}

export interface CaptacionSyncResultado {
  creadas: number
  ligadas: number
  nextCursor: string | null
}

/**
 * Trae de Whaapy los contactos con el tag de captación: crea las captaciones nuevas
 * y liga por teléfono las que se dieron de alta a mano.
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
    for (const c of res.contacts) {
      if (existentes.has(c.id)) continue
      const ligarId = porTelefono.get(ultimos10(c.phone_number))
      if (ligarId) {
        await dal.updateCaptacion(ligarId, { whaapy_contact_id: c.id })
        porTelefono.delete(ultimos10(c.phone_number))
        ligadas++
        continue
      }
      nuevas.push(desdeContacto(c))
    }
    creadas += await dal.insertCaptaciones(nuevas)
    next = res.pagination.has_more ? res.pagination.next_cursor : null
    if (!next) break
  }
  return { creadas, ligadas, nextCursor: next }
}

/** Webhook contact.updated: si el contacto ya trae el tag de captación, crea (o liga) su captación. */
export async function procesarContactoCaptacion(contactId: string | null, updatedFields: unknown): Promise<string> {
  if (!contactId) return 'sin contacto'
  if (Array.isArray(updatedFields) && !updatedFields.includes('tags')) return 'sin cambio de tags'
  if (await dal.findCaptacionByWhaapyContact(contactId)) return 'captación ya existe'

  const contacto = await getContacto(contactId)
  if (!contacto || !tieneTagCaptacion(contacto)) return 'sin tag de captación'

  if (contacto.phone_number) {
    const porTel = await dal.findCaptacionByTelefono(contacto.phone_number)
    if (porTel) {
      if (!porTel.whaapy_contact_id) await dal.updateCaptacion(porTel.id, { whaapy_contact_id: contactId })
      return 'captación ligada'
    }
  }
  await dal.createCaptacion(desdeContacto(contacto))
  return 'captación creada'
}
