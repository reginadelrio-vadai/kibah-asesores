import { whaapyFetch } from './client'
import { getContacto } from './captacion'

const ruta = (id: string) => `/contacts/v1/${encodeURIComponent(id)}`

/** Agrega un tag al contacto sin tocar los demás. */
export async function agregarTag(contactId: string, tag: string): Promise<void> {
  await whaapyFetch(ruta(contactId), { method: 'PATCH', body: JSON.stringify({ add_tags: [tag] }) })
}

/** Quita los tags que cumplan `quitar` (PATCH con `tags` reemplaza la lista completa). */
export async function quitarTags(contactId: string, quitar: (tag: string) => boolean): Promise<void> {
  const contacto = await getContacto(contactId)
  if (!contacto) return
  const tags = contacto.tags.filter((t): t is string => typeof t === 'string')
  const quedan = tags.filter((t) => !quitar(t))
  if (quedan.length === tags.length) return
  await whaapyFetch(ruta(contactId), { method: 'PATCH', body: JSON.stringify({ tags: quedan }) })
}
