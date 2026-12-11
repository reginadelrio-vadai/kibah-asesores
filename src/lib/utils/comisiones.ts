import { REPARTO_DEFAULT, SOCIOS_DEFAULT } from './constants'
import type { RepartoMontos, Socio } from '@/types/finanzas'

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}
const redondear = (n: number) => Math.round(n * 100) / 100

/** Normaliza el jsonb de socios; si viene vacío usa el default (Kibah 50 / Iñaki 25 / Robe 25). */
export function normalizarSocios(v: unknown): Socio[] {
  const arr = Array.isArray(v) ? v : []
  const socios = arr
    .map((s) => (s && typeof s === 'object' ? (s as Record<string, unknown>) : null))
    .filter((s): s is Record<string, unknown> => !!s && typeof s.nombre === 'string' && s.nombre.trim() !== '')
    .map((s) => ({ nombre: String(s.nombre).trim(), pct: num(s.pct) }))
  return socios.length > 0 ? socios : SOCIOS_DEFAULT.map((s) => ({ ...s }))
}

/** % que le queda a Kibah después de asesor, director y captación. */
export function pctKibah(p: { pct_asesor: number; pct_director: number; pct_captacion: number }): number {
  return redondear(100 - num(p.pct_asesor) - num(p.pct_director) - num(p.pct_captacion))
}

export interface RepartoInput {
  valor_operacion: number
  pct_comision: number
  pct_asesor: number
  pct_director: number
  pct_captacion: number
  socios: Socio[]
}

/** Montos de la operación: comisión total y cuánto le toca a cada quien. */
export function calcularReparto(op: RepartoInput): RepartoMontos {
  const comision = redondear((num(op.valor_operacion) * num(op.pct_comision)) / 100)
  const asesor = redondear((comision * num(op.pct_asesor)) / 100)
  const director = redondear((comision * num(op.pct_director)) / 100)
  const captacion = redondear((comision * num(op.pct_captacion)) / 100)
  const kibah = redondear(comision - asesor - director - captacion)
  const socios = normalizarSocios(op.socios).map((s) => ({ ...s, monto: redondear((kibah * s.pct) / 100) }))
  return { comision, asesor, director, captacion, kibah, socios }
}

/** Valores por default de un reparto nuevo. */
export function repartoDefault() {
  return { ...REPARTO_DEFAULT, socios: SOCIOS_DEFAULT.map((s) => ({ ...s })) }
}

/** Valida que los porcentajes cuadren: asesor+director+captación ≤ 100 y socios = 100. */
export function erroresReparto(p: { pct_asesor: number; pct_director: number; pct_captacion: number; socios: Socio[] }): string | null {
  if (pctKibah(p) < 0) return 'Asesor + director + captación suman más de 100%'
  const sumaSocios = redondear(p.socios.reduce((a, s) => a + num(s.pct), 0))
  if (p.socios.length > 0 && sumaSocios !== 100) return `Los socios deben sumar 100% (suman ${sumaSocios}%)`
  return null
}
