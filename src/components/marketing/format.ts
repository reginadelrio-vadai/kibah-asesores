import { formatMXN } from '@/lib/utils/fechas'

const ENTERO = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 })
const PCT = new Intl.NumberFormat('es-MX', { style: 'percent', maximumFractionDigits: 1 })

export const fmtEntero = (n: number) => ENTERO.format(n)
export const fmtMoneda = (n: number | null) => (n === null ? '—' : formatMXN(n))
/** ROI como porcentaje (0.5 → 50%). */
export const fmtPct = (n: number | null) => (n === null ? '—' : PCT.format(n))
export const costoPor = (inversion: number, cantidad: number) => (cantidad > 0 && inversion > 0 ? inversion / cantidad : null)
