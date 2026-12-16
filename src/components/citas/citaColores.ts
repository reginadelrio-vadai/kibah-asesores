import type { PillColor } from '@/components/ui/Pill'
import { CITA_ESTATUS } from '@/lib/utils/constants'

export const CITA_COLOR: Record<string, PillColor> = {
  [CITA_ESTATUS.AGENDADA]: 'blue',
  [CITA_ESTATUS.REALIZADA]: 'green',
  [CITA_ESTATUS.NO_ASISTIO]: 'amber',
  [CITA_ESTATUS.CANCELADA]: 'slate',
}
