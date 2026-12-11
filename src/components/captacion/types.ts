import type { CaptacionDetalle } from '@/types/captacion'

export type ToastFn = (msg: string, type?: 'success' | 'error' | 'warning') => void

export interface CaptacionTabProps {
  detalle: CaptacionDetalle
  /** PATCH + recarga + aviso. Regresa false si falló (el error ya se mostró). */
  guardar: (patch: Record<string, unknown>, ok?: string) => Promise<boolean>
  /** Recarga la ficha y el tablero; muestra el mensaje si viene. */
  onChanged: (msg?: string) => Promise<void>
  toast: ToastFn
}

/** '' → null; número válido → number. */
export function numOrNull(v: string): number | null {
  const s = v.replace(/[$,\s]/g, '')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}
