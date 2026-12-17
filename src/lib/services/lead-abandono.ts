import * as leadsDal from '@/lib/dal/leads'
import { WhaapyError, whaapyConfigurado } from '@/lib/whaapy/client'
import { agregarTag, quitarTags } from '@/lib/whaapy/tags'
import { resolverContactoWhaapy, LeadError } from '@/lib/services/lead-service'
import { campanaConAbandono, esTagAbandono } from '@/lib/utils/abandono'
import { LEAD_TAG_ABANDONADO } from '@/lib/utils/constants'
import type { Lead } from '@/types/leads'

/**
 * Abandona (pone el tag "abandoned") o reactiva (quita cualquier variante de "abandon") un lead,
 * primero en Whaapy y luego en el CRM. Si Whaapy falla no se cambia nada: si solo se marcara aquí,
 * la siguiente sincronización regresaría los tags de Whaapy y se perdería el cambio.
 */
export async function marcarAbandono(lead: Lead, abandonar: boolean): Promise<Lead> {
  if (whaapyConfigurado()) {
    try {
      const contactId = await resolverContactoWhaapy(lead)
      if (contactId) {
        if (abandonar) await agregarTag(contactId, LEAD_TAG_ABANDONADO)
        else await quitarTags(contactId, esTagAbandono)
      }
    } catch (err) {
      const msg = err instanceof WhaapyError ? err.message : 'error'
      throw new LeadError(`No se pudo ${abandonar ? 'abandonar' : 'reactivar'} en Whaapy: ${msg}`, err instanceof WhaapyError ? err.status : 500)
    }
  }
  return leadsDal.updateLead(lead.id, {
    campana: campanaConAbandono(lead.campana, abandonar),
    ultima_actividad_at: new Date().toISOString(),
  })
}
