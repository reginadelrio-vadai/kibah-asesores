import { getRecomendaciones, guardarRecomendaciones } from '@/lib/dal/lead-recomendaciones'
import { recomendarDesarrollos } from '@/lib/services/lead-match-service'
import { firmaPerfil } from '@/lib/utils/recomendaciones'
import type { Lead, RecomendacionesGuardadas } from '@/types/leads'

/** Lectura que no tumba la recomendación si la tabla aún no existe (sql/017 sin correr). */
async function leer(leadId: string): Promise<RecomendacionesGuardadas | null> {
  try {
    return await getRecomendaciones(leadId)
  } catch (err) {
    console.error('[recomendaciones] lectura:', err instanceof Error ? err.message : err)
    return null
  }
}

/** Lo guardado del lead, sin llamar a la IA. */
export function recomendacionesGuardadas(lead: Lead): Promise<RecomendacionesGuardadas | null> {
  return leer(lead.id)
}

/**
 * Recomendaciones del lead. Si ya hay unas guardadas con el mismo formulario y no se pide `forzar`,
 * se regresan sin llamar a la IA. Lo que calcula la IA se guarda al momento (no hace falta "Guardar");
 * si la IA no respondió y se usaron reglas, no se guarda para que la próxima vez sí se intente con IA.
 */
export async function obtenerRecomendaciones(lead: Lead, forzar: boolean): Promise<RecomendacionesGuardadas> {
  const perfil = firmaPerfil(lead)
  if (!forzar) {
    const g = await leer(lead.id)
    if (g && g.perfil === perfil) return g
  }
  const res = await recomendarDesarrollos(lead)
  if (res.fuente !== 'ia') return { ...res, perfil, guardadas_at: null }
  try {
    const guardadas_at = await guardarRecomendaciones(lead.id, res.data, res.fuente, perfil)
    return { ...res, perfil, guardadas_at }
  } catch (err) {
    console.error('[recomendaciones] guardar:', err instanceof Error ? err.message : err)
    return { ...res, perfil, guardadas_at: null }
  }
}
