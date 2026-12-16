import type { PillColor } from '@/components/ui/Pill'
import { CITA_ESTATUS } from '@/lib/utils/constants'

export type CitaAvisoTipo = 'success' | 'warning'

/** Mensaje tras guardar: aviso (Google / Whaapy) o éxito con la etapa a la que se movió el lead. */
export function mensajeCita(ok: string, r: { aviso?: string; etapa?: string }): [string, CitaAvisoTipo] {
  if (r.aviso) return [r.aviso, 'warning']
  return [r.etapa ? `${ok} · lead movido a "${r.etapa}"` : ok, 'success']
}

export const CITA_COLOR: Record<string, PillColor> = {
  [CITA_ESTATUS.AGENDADA]: 'blue',
  [CITA_ESTATUS.REALIZADA]: 'green',
  [CITA_ESTATUS.NO_ASISTIO]: 'amber',
  [CITA_ESTATUS.CANCELADA]: 'slate',
}
