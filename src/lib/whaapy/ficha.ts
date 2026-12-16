import type { WhaapyFicha, WhaapyFichaPatch } from '@/types/whaapy-contacto'
import { whaapyFetch, WhaapyError } from './client'
import { notasDeContacto } from './notas'

/**
 * Contacto completo de Whaapy para mostrarlo y editarlo (GET y PATCH /contacts/v1/{id}).
 * Toda respuesta se normaliza aquí antes de llegar a un componente.
 */
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

function texto(v: unknown): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (Array.isArray(v)) return v.map(texto).filter(Boolean).join(', ')
  return JSON.stringify(v)
}

export function normalizarFicha(raw: unknown, agente: string | null): WhaapyFicha | null {
  const c = obj(raw)
  const id = str(c.id)
  if (!id) return null
  const campos: Record<string, string> = {}
  for (const [k, v] of Object.entries(obj(c.custom_fields))) campos[k] = texto(v)
  return {
    id,
    nombre: str(c.name),
    telefono: str(c.phone_number),
    email: str(c.email),
    empresa: str(c.company),
    direccion: str(c.address),
    ciudad: str(c.city),
    estado: str(c.state),
    codigoPostal: str(c.postal_code),
    pais: str(c.country),
    notas: notasDeContacto(c.notes),
    tags: (Array.isArray(c.tags) ? c.tags : []).filter((t): t is string => typeof t === 'string' && !!t.trim()),
    campos,
    etapa: str(obj(c.funnel_stage).name),
    agente,
    origen: str(c.source),
    creadoAt: str(c.created_at),
    ultimoContactoAt: str(c.last_contact_at),
  }
}

/** Contacto crudo de Whaapy; null si ya no existe. */
export async function getContactoCrudo(id: string): Promise<Record<string, unknown> | null> {
  try {
    const body = await whaapyFetch<Record<string, unknown>>(`/contacts/v1/${encodeURIComponent(id)}`)
    const c = obj(body.contact ?? body.data ?? body)
    return typeof c.id === 'string' ? c : null
  } catch (err) {
    if (err instanceof WhaapyError && err.status === 404) return null
    throw err
  }
}

const CAMPOS_WHAAPY: Record<Exclude<keyof WhaapyFichaPatch, 'tags' | 'campos' | 'nuevaNota'>, string> = {
  nombre: 'name',
  email: 'email',
  empresa: 'company',
  direccion: 'address',
  ciudad: 'city',
  estado: 'state',
  codigoPostal: 'postal_code',
  pais: 'country',
}

/**
 * Guarda en Whaapy solo lo que viene en el patch (la nota nueva la agrega el servicio, firmada). `tags` reemplaza todos los tags; `campos` se combina
 * con los existentes (los números se mandan como número si el campo ya era numérico).
 */
export async function actualizarFicha(id: string, patch: WhaapyFichaPatch, actual: Record<string, unknown>): Promise<Record<string, unknown>> {
  const body: Record<string, unknown> = {}
  for (const [k, campo] of Object.entries(CAMPOS_WHAAPY)) {
    const v = patch[k as keyof typeof CAMPOS_WHAAPY]
    if (v !== undefined) body[campo] = v
  }
  if (patch.tags) body.tags = patch.tags
  if (patch.campos && Object.keys(patch.campos).length > 0) {
    const previos = obj(actual.custom_fields)
    const custom: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(patch.campos)) {
      const n = Number(v.replace(/[,$\s]/g, ''))
      custom[k] = typeof previos[k] === 'number' && v.trim() !== '' && Number.isFinite(n) ? n : v
    }
    body.custom_fields = custom
  }
  if (Object.keys(body).length === 0) return actual
  const res = await whaapyFetch<Record<string, unknown>>(`/contacts/v1/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) })
  const c = obj(res.contact ?? res.data ?? res)
  return typeof c.id === 'string' ? c : { ...actual, ...body }
}
