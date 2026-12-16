import { findContactByPhone, whaapyConfigurado } from '@/lib/whaapy/client'
import { actualizarFicha, getContactoCrudo, normalizarFicha } from '@/lib/whaapy/ficha'
import { listAgentes } from '@/lib/whaapy/leads-extra'
import type { WhaapyFicha, WhaapyFichaPatch, WhaapyFichaRespuesta } from '@/types/whaapy-contacto'

/** Lead o captación: lo que hace falta para encontrar su contacto en Whaapy. */
export interface RegistroWhaapy {
  whaapy_contact_id: string | null
  telefono: string | null
  /** Guarda el id del contacto en el registro cuando se liga por teléfono. */
  ligar: (contactId: string) => Promise<void>
}

async function contactoDe(r: RegistroWhaapy): Promise<Record<string, unknown> | null> {
  if (r.whaapy_contact_id) {
    const c = await getContactoCrudo(r.whaapy_contact_id)
    if (c) return c
  }
  if (!r.telefono) return null
  const porTel = await findContactByPhone(r.telefono)
  if (!porTel) return null
  if (porTel.id !== r.whaapy_contact_id) await r.ligar(porTel.id)
  return getContactoCrudo(porTel.id)
}

/** Nombre del agente asignado (GET /team/v1). Sin permiso team:read o Whaapy caído: null. */
async function nombreAgente(agenteId: unknown): Promise<string | null> {
  if (typeof agenteId !== 'string' || !agenteId) return null
  try {
    const a = (await listAgentes()).find((x) => x.id === agenteId)
    return a ? a.nombre || a.email : null
  } catch {
    return null
  }
}

/** Todo lo que Whaapy tiene del contacto del lead o la captación. */
export async function obtenerFicha(r: RegistroWhaapy): Promise<WhaapyFichaRespuesta> {
  if (!whaapyConfigurado()) return { configurado: false, ficha: null }
  if (!r.whaapy_contact_id && !r.telefono) return { configurado: true, ficha: null, motivo: 'Sin teléfono: no se puede buscar en Whaapy.' }
  const c = await contactoDe(r)
  if (!c) return { configurado: true, ficha: null, motivo: 'Este teléfono no está en Whaapy.' }
  return { configurado: true, ficha: normalizarFicha(c, await nombreAgente(c.assigned_agent_id)) }
}

/** Guarda en Whaapy los cambios de la ficha y regresa el contacto actualizado. */
export async function guardarFicha(r: RegistroWhaapy, patch: WhaapyFichaPatch): Promise<WhaapyFicha | null> {
  const c = await contactoDe(r)
  if (!c) return null
  const nuevo = await actualizarFicha(c.id as string, patch, c)
  return normalizarFicha(nuevo, await nombreAgente(nuevo.assigned_agent_id))
}
