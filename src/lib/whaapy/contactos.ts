import { WhaapyError, findContactByPhone, normalizarTelefono, whaapyFetch, type WhaapyContact } from './client'

/**
 * Alta y asignación de contactos en Whaapy (docs.whaapy.com/api-reference/contacts/create y update).
 * Asignar un contacto a un agente reasigna sus conversaciones activas y las futuras.
 */
export interface NuevoContacto {
  telefono: string
  nombre: string
  email: string | null
  funnelStageId: string | null
  agenteId: string | null
}

/** Crea el contacto; si el teléfono ya existe en Whaapy (409) regresa el existente. */
export async function crearContacto(c: NuevoContacto): Promise<string> {
  const body: Record<string, unknown> = { phone_number: normalizarTelefono(c.telefono), name: c.nombre, source: 'api' }
  if (c.email) body.email = c.email
  if (c.funnelStageId) body.funnel_stage_id = c.funnelStageId
  if (c.agenteId) body.assigned_agent_id = c.agenteId
  try {
    const res = await whaapyFetch<{ contact?: Partial<WhaapyContact> }>('/contacts/v1', { method: 'POST', body: JSON.stringify(body) })
    if (typeof res.contact?.id === 'string') return res.contact.id
  } catch (err) {
    if (!(err instanceof WhaapyError) || !/409|duplica|existe/i.test(err.message)) throw err
  }
  const existente = await findContactByPhone(c.telefono)
  if (!existente) throw new WhaapyError('Whaapy no regresó el contacto creado.')
  return existente.id
}

/** Asigna el contacto a un agente (null = sin asignar). */
export async function asignarAgenteContacto(contactId: string, agenteId: string | null): Promise<void> {
  await whaapyFetch(`/contacts/v1/${encodeURIComponent(contactId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ assigned_agent_id: agenteId }),
  })
}
