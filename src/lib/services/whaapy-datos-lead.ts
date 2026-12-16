import * as leadsDal from '@/lib/dal/leads'
import * as notasDal from '@/lib/dal/lead-notas'
import type { WhaapyContact } from '@/lib/whaapy/client'
import { esNotaDelCrm, notasDeContacto } from '@/lib/whaapy/notas'
import type { NotaWhaapy } from '@/types/whaapy-contacto'
import type { Lead } from '@/types/leads'
import { LEAD_MOTIVO_MAX, LEAD_MOTIVOS, WHAAPY_CAMPO_MOTIVO, WHAAPY_CAMPO_RANGO, WHAAPY_NOTA_PREFIJOS } from '@/lib/utils/constants'

/**
 * Datos del lead que viven en Whaapy: los campos personalizados motivo_de_compra y rango_presupuesto
 * y las notas del contacto (lista; sin las que el propio CRM escribió allá). Se guardan como notas del lead (sin autor) y, si el lead aún no
 * los tiene capturados, llenan motivo y presupuesto del formulario.
 */
export type ContactoConDatos = Pick<WhaapyContact, 'id'> & { custom_fields?: unknown; notes?: unknown }

export interface DatosWhaapy {
  motivo: string | null
  rango: string | null
  notas: NotaWhaapy[]
}

const TEXTO_MAX = 2000
/** Mismo máximo que acepta una nota del lead. */
const NOTA_MAX = 5000
const PRESUPUESTO_MIN = 10_000
const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s-]+/g, '_').trim()

/** Valor de texto de un campo personalizado (acepta "Motivo de compra", "motivo-de-compra"…). */
function campo(fields: unknown, nombre: string): string | null {
  if (!fields || typeof fields !== 'object') return null
  const clave = normal(nombre)
  for (const [k, v] of Object.entries(fields as Record<string, unknown>)) {
    if (normal(k) !== clave) continue
    if (typeof v === 'number' && Number.isFinite(v)) return String(v)
    if (typeof v === 'string' && v.trim()) return v.trim().slice(0, TEXTO_MAX)
    if (Array.isArray(v)) {
      const t = v.filter((x) => typeof x === 'string' && x.trim()).join(', ')
      return t ? t.slice(0, TEXTO_MAX) : null
    }
  }
  return null
}

export function datosDesdeContacto(c: ContactoConDatos): DatosWhaapy {
  return {
    motivo: campo(c.custom_fields, WHAAPY_CAMPO_MOTIVO),
    rango: campo(c.custom_fields, WHAAPY_CAMPO_RANGO),
    notas: notasDeContacto(c.notes).filter((n) => !esNotaDelCrm(n.texto)),
  }
}

/** "inversión", "Para invertir" → 'Inversión'; "vivir", "habitar" → 'Vivir'; lo demás se guarda tal cual. */
export function motivoLead(motivo: string | null): string | null {
  if (!motivo) return null
  const m = normal(motivo)
  if (m.includes('invers') || m.includes('invert')) return LEAD_MOTIVOS[1]
  if (m.includes('vivir') || m.includes('habitar') || m.includes('vivienda')) return LEAD_MOTIVOS[0]
  return motivo.slice(0, LEAD_MOTIVO_MAX)
}

function numero(txt: string): number {
  if (/^\d{1,3}([.,]\d{3})+$/.test(txt)) return Number(txt.replace(/[.,]/g, ''))
  return Number(txt.replace(',', '.'))
}

/**
 * Tope del rango de presupuesto en MXN: "$2,000,000 - $3,000,000" → 3000000, "2 a 3 millones" → 3000000,
 * "1.5 mdp" → 1500000, "800k" → 800000. Si no se entiende, null.
 */
export function presupuestoDesdeRango(rango: string | null): number | null {
  if (!rango) return null
  const t = rango.toLowerCase()
  const enMillones = /mill[oó]n|mdp|\d\s*mm?\b/.test(t)
  const valores: number[] = []
  for (const m of Array.from(t.matchAll(/(\d+(?:[.,]\d+)*)\s*(millones|mill[oó]n|mdp|mm|m\b|k\b|mil\b)?/g))) {
    let v = numero(m[1])
    if (!Number.isFinite(v)) continue
    const suf = m[2] ?? ''
    if (suf === 'k' || suf === 'mil') v *= 1_000
    else if (suf || (enMillones && v < 1_000)) v *= 1_000_000
    if (v >= PRESUPUESTO_MIN) valores.push(v)
  }
  return valores.length ? Math.round(Math.max(...valores)) : null
}

/** Notas del lead que corresponden a los datos de Whaapy (cada nota de Whaapy con su fecha original). */
export function notasDesdeDatos(d: DatosWhaapy): { texto: string; created_at?: string }[] {
  const out: { texto: string; created_at?: string }[] = []
  if (d.motivo) out.push({ texto: WHAAPY_NOTA_PREFIJOS.MOTIVO + d.motivo })
  if (d.rango) out.push({ texto: WHAAPY_NOTA_PREFIJOS.RANGO + d.rango })
  for (const n of d.notas) {
    const fecha = n.fecha && !Number.isNaN(Date.parse(n.fecha)) ? new Date(n.fecha).toISOString() : undefined
    out.push({ texto: (WHAAPY_NOTA_PREFIJOS.NOTAS + n.texto).slice(0, NOTA_MAX), ...(fecha ? { created_at: fecha } : {}) })
  }
  return out
}

/** Motivo y presupuesto para un lead nuevo. */
export function camposLeadNuevo(c: ContactoConDatos): Pick<Lead, 'motivo' | 'presupuesto'> {
  const d = datosDesdeContacto(c)
  return { motivo: motivoLead(d.motivo), presupuesto: presupuestoDesdeRango(d.rango) }
}

export interface AplicarResultado {
  notas: number
  campos: number
}

/**
 * Pasa a los leads ya ligados los datos de sus contactos: crea las notas que falten (no se duplican:
 * si el dato cambia en Whaapy queda una nota nueva y la anterior como historial) y llena motivo y
 * presupuesto solo si están vacíos, para no pisar lo que el asesor capturó.
 */
export async function aplicarDatosWhaapy(contactos: ContactoConDatos[], leads: leadsDal.LeadDeWhaapy[]): Promise<AplicarResultado> {
  const porContacto = new Map(leads.map((l) => [l.whaapy_contact_id as string, l]))
  const pares = contactos
    .map((c) => ({ lead: porContacto.get(c.id), datos: datosDesdeContacto(c) }))
    .filter((p): p is { lead: leadsDal.LeadDeWhaapy; datos: DatosWhaapy } => !!p.lead && !!(p.datos.motivo || p.datos.rango || p.datos.notas.length))
  if (pares.length === 0) return { notas: 0, campos: 0 }

  const existentes = await notasDal.getTextosNotas(pares.map((p) => p.lead.id))
  const ya = new Set(existentes.map((n) => `${n.lead_id}\n${n.texto}`))
  const nuevas: { lead_id: string; texto: string; created_at?: string }[] = []
  let campos = 0
  for (const { lead, datos } of pares) {
    for (const nota of notasDesdeDatos(datos)) {
      const k = `${lead.id}\n${nota.texto}`
      if (!ya.has(k)) {
        ya.add(k)
        nuevas.push({ lead_id: lead.id, ...nota })
      }
    }
    const patch: Partial<Lead> = {}
    const motivo = motivoLead(datos.motivo)
    const presupuesto = presupuestoDesdeRango(datos.rango)
    if (!lead.motivo && motivo) patch.motivo = motivo
    if (!lead.presupuesto && presupuesto) patch.presupuesto = presupuesto
    if (Object.keys(patch).length > 0) {
      await leadsDal.updateLead(lead.id, patch)
      campos++
    }
  }
  return { notas: await notasDal.insertNotasSistema(nuevas), campos }
}

/** Webhook contact.updated: vuelve a leer el contacto y aplica sus datos al lead. */
export async function aplicarDatosContacto(contacto: ContactoConDatos | null): Promise<string | null> {
  if (!contacto) return null
  const leads = await leadsDal.getLeadsByWhaapyIds([contacto.id])
  if (leads.length === 0) return null
  const r = await aplicarDatosWhaapy([contacto], leads)
  return r.notas || r.campos ? `datos de Whaapy: ${r.notas} notas, ${r.campos} campos` : null
}
