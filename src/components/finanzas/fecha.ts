import { APP_TIMEZONE } from '@/lib/utils/constants'

/** "12 dic 2026" a partir de YYYY-MM-DD (sin corrimiento de zona horaria). */
export function formatFecha(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('es-MX', { timeZone: APP_TIMEZONE, day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

/** "diciembre 2026" a partir de YYYY-MM. */
export function formatMes(mes: string): string {
  const d = new Date(`${mes}-15T12:00:00Z`)
  return new Intl.DateTimeFormat('es-MX', { timeZone: APP_TIMEZONE, month: 'long', year: 'numeric' }).format(d)
}

/** Suma `delta` meses a YYYY-MM. */
export function moverMes(mes: string, delta: number): string {
  const [y, m] = mes.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}
