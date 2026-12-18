import * as leadsDal from '@/lib/dal/leads'
import { searchContactsPorAgente } from '@/lib/whaapy/client'
import { agenteDeUsuario } from '@/lib/services/whaapy-asignacion-service'
import { mapaEtapas, procesarPagina, type PaginaResultado } from '@/lib/services/whaapy-sync-service'
import { LeadError } from '@/lib/services/lead-service'
import { WHAAPY_SYNC_ASESOR_MIN_MS, WHAAPY_SYNC_MAX_PAGES } from '@/lib/utils/constants'

const ultimos10 = (tel: string | null | undefined) => (tel ?? '').replace(/\D/g, '').slice(-10)

/** Última corrida por usuario (por instancia del servidor): evita que un asesor la lance una y otra vez. */
const ultimaPorUsuario = new Map<string, number>()

export interface SyncAsesorResultado extends PaginaResultado {
  nextCursor: string | null
}

/**
 * "Sincronizar mis leads" (asesores): trae solo los contactos asignados en Whaapy al agente del usuario
 * y los procesa igual que la sincronización completa. Hasta WHAAPY_SYNC_MAX_PAGES páginas por llamada;
 * si quedan más, regresa nextCursor para continuar.
 */
export async function sincronizarMisContactos(userId: string, cursor: string | null): Promise<SyncAsesorResultado> {
  if (!cursor) {
    const espera = WHAAPY_SYNC_ASESOR_MIN_MS - (Date.now() - (ultimaPorUsuario.get(userId) ?? 0))
    if (espera > 0) throw new LeadError(`Ya sincronizaste hace poco. Intenta de nuevo en ${Math.ceil(espera / 60000)} min.`, 429)
    ultimaPorUsuario.set(userId, Date.now())
  }

  const agenteId = await agenteDeUsuario(userId)
  if (!agenteId) throw new LeadError('No tienes usuario en Whaapy con el mismo correo o nombre. Pide a Dirección que lo revise.', 422)

  const etapaPorWhaapy = await mapaEtapas()
  const ligarPorTelefono = async (tel: string | null) => {
    if (ultimos10(tel).length !== 10) return null
    const l = await leadsDal.findLeadByTelefono(tel as string)
    return l && !l.whaapy_contact_id ? l.id : null
  }

  const tot: PaginaResultado = { creados: 0, actualizados: 0, ligados: 0, notas: 0 }
  let next = cursor
  for (let page = 0; page < WHAAPY_SYNC_MAX_PAGES; page++) {
    const res = await searchContactsPorAgente(agenteId, next)
    const r = await procesarPagina(res.contacts, { etapaPorWhaapy, ligarPorTelefono })
    tot.creados += r.creados
    tot.actualizados += r.actualizados
    tot.ligados += r.ligados
    tot.notas += r.notas
    next = res.pagination.has_more ? res.pagination.next_cursor : null
    if (!next) break
  }
  return { ...tot, nextCursor: next }
}
