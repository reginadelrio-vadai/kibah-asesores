import * as dal from '@/lib/dal/captaciones'
import { WhaapyError, whaapyConfigurado } from '@/lib/whaapy/client'
import { crearContactoCaptacion, etapaCaptacionId, getContacto, tieneTagCaptacion } from '@/lib/whaapy/captacion'
import { agenteDeUsuario } from '@/lib/services/whaapy-asignacion-service'
import { CAPTACION_ENVIO_MAX, CAPTACION_SIN_NOMBRE } from '@/lib/utils/constants'
import type { Captacion } from '@/types/captacion'

type CaptacionEnvio = Pick<Captacion, 'id' | 'propietario' | 'telefono' | 'email' | 'asesor_id' | 'whaapy_contact_id'>

export interface EnvioResultado {
  enviada: boolean
  /** Por qué no se mandó o qué falló (para el log o un aviso en pantalla). */
  aviso?: string
}

/**
 * Captación con teléfono (de la web o del CRM) → contacto en Whaapy con el tag de captación,
 * en la etapa "Captación" y asignado al agente del asesor, si tiene. Guarda el id del contacto.
 * `stageId` se pasa cuando se mandan varias, para no pedir las etapas cada vez.
 */
export async function enviarCaptacionAWhaapy(c: CaptacionEnvio, stageId?: string | null): Promise<EnvioResultado> {
  if (c.whaapy_contact_id) return { enviada: false, aviso: 'ya está en Whaapy' }
  if ((c.telefono ?? '').replace(/\D/g, '').length < 10) return { enviada: false, aviso: 'sin teléfono completo (10 dígitos)' }
  if (!whaapyConfigurado()) return { enviada: false, aviso: 'Whaapy no configurado' }
  try {
    const etapa = stageId !== undefined ? stageId : await etapaCaptacionId()
    const contactId = await crearContactoCaptacion({
      telefono: c.telefono as string,
      nombre: c.propietario && c.propietario !== CAPTACION_SIN_NOMBRE ? c.propietario : null,
      email: c.email,
      stageId: etapa,
      agenteId: c.asesor_id ? await agenteDeUsuario(c.asesor_id) : null,
    })
    // Otra captación ya ligada a ese contacto (mismo teléfono): no se repite el id (columna única).
    const otra = await dal.findCaptacionByWhaapyContact(contactId)
    if (otra && otra.id !== c.id) return { enviada: false, aviso: 'el contacto de Whaapy ya está ligado a otra captación' }
    await dal.updateCaptacion(c.id, { whaapy_contact_id: contactId })
    return etapa ? { enviada: true } : { enviada: true, aviso: 'Creado en Whaapy sin etapa: no existe la etapa "Captación" en el embudo.' }
  } catch (err) {
    const msg = err instanceof WhaapyError ? err.message : 'error'
    console.error('[captacion→whaapy]', c.id, msg)
    return { enviada: false, aviso: `No se pudo crear en Whaapy: ${msg}` }
  }
}

/** Respaldo del webhook de la BD: manda las captaciones con teléfono que aún no están en Whaapy. */
export async function enviarPendientes(): Promise<number> {
  if (!whaapyConfigurado()) return 0
  const pendientes = await dal.getCaptacionesParaWhaapy(CAPTACION_ENVIO_MAX)
  if (pendientes.length === 0) return 0
  const stageId = await etapaCaptacionId()
  let enviadas = 0
  for (const c of pendientes) if ((await enviarCaptacionAWhaapy(c, stageId)).enviada) enviadas++
  return enviadas
}

/**
 * ¿El contacto de Whaapy es un propietario de Captación? Así no se vuelve lead.
 * Revisa los tags que traiga el evento, luego si ya hay captación con ese contacto o teléfono
 * (cubre el contacto que este CRM acaba de crear) y, con `consultar`, los tags en Whaapy.
 */
export async function esContactoDeCaptacion(
  contactId: string | null,
  telefono: string | null,
  tags?: unknown,
  consultar = false
): Promise<boolean> {
  if (tieneTagCaptacion({ tags })) return true
  if (contactId && (await dal.findCaptacionByWhaapyContact(contactId))) return true
  if (telefono && (await dal.findCaptacionByTelefono(telefono))) return true
  if (consultar && contactId) {
    const contacto = await getContacto(contactId).catch(() => null)
    return !!contacto && tieneTagCaptacion(contacto)
  }
  return false
}
