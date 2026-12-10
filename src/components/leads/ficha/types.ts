import type { LeadDetalle } from '@/types/leads'

export type ToastFn = (msg: string, type?: 'success' | 'error' | 'warning') => void

export interface FichaTabProps {
  detalle: LeadDetalle
  /** Recarga la ficha y la lista; muestra el mensaje si viene. */
  onChanged: (msg?: string, type?: 'success' | 'error' | 'warning') => Promise<void>
  toast: ToastFn
}
