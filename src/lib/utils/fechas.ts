import { APP_TIMEZONE, APP_UTC_OFFSET } from './constants'

const DAY_MS = 24 * 60 * 60 * 1000

/** Fecha (YYYY-MM-DD) de hoy en la zona horaria del negocio. */
export function hoyLocal(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(now)
}

/** Inicio del día local `dias` días después de hoy, como Date (UTC). */
export function inicioDia(dias = 0, now = new Date()): Date {
  const base = new Date(`${hoyLocal(now)}T00:00:00${APP_UTC_OFFSET}`)
  return new Date(base.getTime() + dias * DAY_MS)
}

/** Días completos entre una fecha y ahora. */
export function diasDesde(iso: string, now = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / DAY_MS))
}

/** Inicio del día local de una fecha YYYY-MM-DD; con `dias` se recorre (1 = inicio del día siguiente). */
export function inicioFechaLocal(ymd: string, dias = 0): Date {
  return new Date(new Date(`${ymd}T00:00:00${APP_UTC_OFFSET}`).getTime() + dias * DAY_MS)
}

export function haceDias(dias: number, now = new Date()): Date {
  return new Date(now.getTime() - dias * DAY_MS)
}

/** "hoy 10:30", "mañana 09:00", "lun 12 dic 16:00". */
export function formatFechaHora(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const hora = new Intl.DateTimeFormat('es-MX', { timeZone: APP_TIMEZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(d)
  const hoy = hoyLocal()
  const manana = hoyLocal(new Date(Date.now() + DAY_MS))
  const ayer = hoyLocal(new Date(Date.now() - DAY_MS))
  if (dia === hoy) return `hoy ${hora}`
  if (dia === manana) return `mañana ${hora}`
  if (dia === ayer) return `ayer ${hora}`
  const fecha = new Intl.DateTimeFormat('es-MX', { timeZone: APP_TIMEZONE, weekday: 'short', day: 'numeric', month: 'short' }).format(d)
  return `${fecha} ${hora}`
}

/** "hace 3 días", "hoy". */
export function formatHace(iso: string): string {
  const d = diasDesde(iso)
  if (d === 0) return 'hoy'
  if (d === 1) return 'ayer'
  return `hace ${d} días`
}

/** Valores para inputs date/time a partir de un ISO (en hora local del navegador). */
export function toInputs(iso: string): { fecha: string; hora: string } {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    fecha: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    hora: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}

/** ISO a partir de inputs date + time del navegador. */
export function fromInputs(fecha: string, hora: string): string {
  return new Date(`${fecha}T${hora || '09:00'}`).toISOString()
}

export function formatMXN(n: number | null | undefined): string {
  if (n === null || n === undefined || isNaN(Number(n))) return '—'
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(Number(n))
}

/** $4.6M / $850K para tarjetas. */
export function formatMXNCorto(n: number | null | undefined): string {
  if (!n) return '—'
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`
  return `$${n}`
}
