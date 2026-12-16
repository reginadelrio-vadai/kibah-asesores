import { getNombrePerfil } from '@/lib/dal/perfiles'
import { WhaapyError, whaapyConfigurado } from '@/lib/whaapy/client'
import { agregarNotaContacto, textoNotaCrm } from '@/lib/whaapy/notas'
import { resolverContactoWhaapy } from '@/lib/services/lead-service'
import type { Lead } from '@/types/leads'

/** Manda una nota del CRM al contacto de Whaapy, firmada "[CRM · Nombre]". Regresa un aviso si no se pudo. */
export async function enviarNotaAContacto(contactId: string, autorId: string, texto: string): Promise<string | undefined> {
  try {
    await agregarNotaContacto(contactId, textoNotaCrm(await getNombrePerfil(autorId), texto))
    return undefined
  } catch (err) {
    const msg = err instanceof WhaapyError ? err.message : 'error'
    console.error('[nota→whaapy]', contactId, msg)
    return `Nota guardada en el CRM, pero no en Whaapy: ${msg}`
  }
}

/** Nota nueva de un lead → su contacto en Whaapy (lo liga por teléfono si hace falta). */
export async function enviarNotaLeadAWhaapy(lead: Lead, autorId: string, texto: string): Promise<string | undefined> {
  if (!whaapyConfigurado()) return undefined
  try {
    const contactId = await resolverContactoWhaapy(lead)
    if (!contactId) return 'Nota guardada. El lead no está en Whaapy, así que no se agregó allá.'
    return enviarNotaAContacto(contactId, autorId, texto)
  } catch (err) {
    return `Nota guardada en el CRM, pero no en Whaapy: ${err instanceof WhaapyError ? err.message : 'error'}`
  }
}
