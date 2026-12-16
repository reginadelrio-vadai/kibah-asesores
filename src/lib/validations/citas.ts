import { z } from 'zod'
import { CITA_ESTATUS_VALORES, CITA_MODALIDADES } from '@/lib/utils/constants'

// Zod v4: transform antes de .optional() para que una llave ausente siga ausente (ERROR-JOURNAL #12).
const textoOpcional = (max: number) => z.string().trim().max(max).transform((v) => v || null).nullable().optional()
const fecha = z.string().datetime({ offset: true, message: 'Fecha y hora inválidas' })

export const citaCreateSchema = z.object({
  fecha_at: fecha,
  duracion_min: z.number().int().min(10).max(600).optional(),
  modalidad: z.enum(CITA_MODALIDADES, { message: 'Modalidad inválida' }),
  lugar: textoOpcional(200),
  desarrollo_id: z.number().int().positive().nullable().optional(),
  notas: textoOpcional(2000),
  /** Al registrar una cita que ya pasó, se puede capturar directo como realizada, etc. */
  estatus: z.enum(CITA_ESTATUS_VALORES, { message: 'Estatus inválido' }).optional(),
  /** Crear el evento en el Google Calendar del asesor (solo al agendar). */
  recordatorio_google: z.boolean().optional(),
})

export const citaUpdateSchema = citaCreateSchema.partial()

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const citasQuerySchema = z.object({
  desde: ymd.optional(),
  hasta: ymd.optional(),
  asesor: z.string().uuid().optional(),
  estatus: z.enum(CITA_ESTATUS_VALORES).optional(),
  /** "<fecha_at ISO>~<folio>" de la última cita de la página anterior. */
  cursor: z.string().regex(/^[^~]+~\d+$/).optional(),
})
