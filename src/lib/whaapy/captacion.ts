import { CAPTACION_TAG } from '@/lib/utils/constants'
import { CAPTACION_SYNC_PAGE } from '@/lib/utils/constants-captacion'
import { whaapyFetch, type WhaapyContact } from './client'

interface ContactsPage {
  contacts: WhaapyContact[]
  pagination: { has_more: boolean; next_cursor: string | null }
}

/** Contactos de Whaapy con el tag de captación (POST /contacts/v1/search). */
export async function searchContactosCaptacion(cursor?: string | null): Promise<ContactsPage> {
  const body: Record<string, unknown> = {
    filters: { tags: { any: [CAPTACION_TAG, 'captación', 'Captacion', 'Captación'] } },
    limit: CAPTACION_SYNC_PAGE,
  }
  if (cursor) body.cursor = cursor
  const res = await whaapyFetch<Partial<ContactsPage>>('/contacts/v1/search', { method: 'POST', body: JSON.stringify(body) })
  return {
    contacts: Array.isArray(res.contacts) ? res.contacts : [],
    pagination: { has_more: res.pagination?.has_more === true, next_cursor: res.pagination?.next_cursor ?? null },
  }
}

/** Un contacto por id (GET /contacts/v1/{id}). La respuesta puede venir como {contact} o directa. */
export async function getContacto(id: string): Promise<WhaapyContact | null> {
  const res = await whaapyFetch<Record<string, unknown>>(`/contacts/v1/${encodeURIComponent(id)}`)
  const c = (res.contact ?? res.data ?? res) as Partial<WhaapyContact>
  if (!c || typeof c.id !== 'string') return null
  return { ...c, tags: Array.isArray(c.tags) ? c.tags : [] } as WhaapyContact
}

export function tieneTagCaptacion(c: Pick<WhaapyContact, 'tags'>): boolean {
  return (c.tags ?? []).some((t) => typeof t === 'string' && t.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === CAPTACION_TAG)
}

interface WhaapyAgente { id: string; name: string | null; email: string | null }

/** Nombre de un usuario de Whaapy (updated_by del webhook) con GET /team/v1. */
export async function nombreUsuarioWhaapy(userId: string | null): Promise<string | null> {
  if (!userId) return null
  try {
    const res = await whaapyFetch<{ agents?: WhaapyAgente[] }>('/team/v1')
    const a = (Array.isArray(res.agents) ? res.agents : []).find((x) => x.id === userId)
    return a ? a.name?.trim() || a.email || null : null
  } catch {
    // Sin permiso team:read o Whaapy caído: se guarda el id y la UI muestra "Usuario de Whaapy".
    return null
  }
}
