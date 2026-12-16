import { WHAAPY_NOTA_CRM_PREFIJO } from '@/lib/utils/constants'
import type { NotaWhaapy } from '@/types/whaapy-contacto'
import { whaapyFetch } from './client'

/**
 * Notas del contacto en Whaapy. El contacto trae `notes` como lista [{ id, body, source, createdAt }]
 * (las que se agregan por API llegan sin id). PATCH /contacts/v1/{id} con `notes: "texto"` AGREGA
 * una nota nueva; el API no permite editar ni borrar notas.
 */
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)

/** Normaliza `notes` (lista o, en contactos viejos, un solo texto). Las más recientes primero. */
export function notasDeContacto(notes: unknown): NotaWhaapy[] {
  if (typeof notes === 'string') return notes.trim() ? [{ id: null, texto: notes.trim(), origen: null, fecha: null }] : []
  if (!Array.isArray(notes)) return []
  const out: NotaWhaapy[] = []
  for (const raw of notes) {
    const n = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
    const texto = str(n.body) ?? str(n.content) ?? str(n.text)
    if (!texto) continue
    out.push({ id: str(n.id), texto, origen: str(n.source), fecha: str(n.createdAt) ?? str(n.created_at) })
  }
  return out.sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''))
}

/** Nota que el propio CRM escribió en Whaapy (no se vuelve a importar). */
export function esNotaDelCrm(texto: string): boolean {
  return texto.startsWith(WHAAPY_NOTA_CRM_PREFIJO)
}

export function textoNotaCrm(autor: string | null, texto: string): string {
  return `${WHAAPY_NOTA_CRM_PREFIJO} · ${autor?.trim() || 'Kibah'}] ${texto.trim()}`
}

/** Agrega una nota al contacto en Whaapy. */
export async function agregarNotaContacto(contactId: string, texto: string): Promise<void> {
  await whaapyFetch(`/contacts/v1/${encodeURIComponent(contactId)}`, { method: 'PATCH', body: JSON.stringify({ notes: texto }) })
}
