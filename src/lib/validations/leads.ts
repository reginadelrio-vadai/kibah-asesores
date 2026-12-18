import { z } from 'zod'
import { EXPEDIENTE_CATEGORIAS, EXPEDIENTE_MAX_BYTES, TAREA_TIPOS, TAREA_ORIGEN, LEAD_ESTADOS, LEAD_FILTROS } from '@/lib/utils/constants'

const textoOpcional = (max: number) =>
  z.string().trim().max(max).transform((v) => v || null).nullable().optional()

const uuid = z.string().uuid()

/** Formulario de presupuesto + datos de contacto. */
export const leadDatosSchema = z.object({
  nombre: z.string().trim().min(1, { message: 'El nombre es obligatorio' }).max(150),
  telefono: textoOpcional(30),
  email: z.string().trim().email({ message: 'Email inválido' }).max(150).nullable().optional().or(z.literal('').transform(() => null)),
  presupuesto: z.number({ error: 'Presupuesto inválido' }).nonnegative().nullable().optional(),
  valor: z.number({ error: 'Valor inválido' }).nonnegative().nullable().optional(),
  tiempo_compra: textoOpcional(40),
  motivo: textoOpcional(40),
  zona: textoOpcional(120),
  recamaras: z.number({ error: 'Recámaras inválidas' }).int().min(0).max(10).nullable().optional(),
  forma_pago: textoOpcional(60),
  comentarios: textoOpcional(2000),
  origen: textoOpcional(40),
  campana: textoOpcional(120),
})

export const leadCreateSchema = leadDatosSchema.extend({
  etapa_id: z.string().trim().min(1).max(60).optional(),
  asesor_id: uuid.nullable().optional(),
})

export const leadUpdateSchema = leadDatosSchema.partial().extend({
  etapa_id: z.string().trim().min(1).max(60).optional(),
  asesor_id: uuid.nullable().optional(),
  no_leido: z.boolean().optional(),
})

const fechaFiltro = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('').transform(() => undefined))

const chipValues = Object.values(LEAD_FILTROS) as [string, ...string[]]

export const leadsQuerySchema = z.object({
  vista: z.enum(['kanban', 'lista']).default('kanban'),
  cursor: z.string().regex(/^\d+$/).optional(),
  etapa: z.string().trim().max(60).optional().transform((v) => v || undefined),
  asesor: uuid.optional().or(z.literal('').transform(() => undefined)),
  q: z.string().trim().max(100).optional().transform((v) => v || undefined),
  // Rangos de fecha (YYYY-MM-DD, día local): creación, última actividad del asesor y último mensaje del cliente.
  creado_desde: fechaFiltro,
  creado_hasta: fechaFiltro,
  actividad_desde: fechaFiltro,
  actividad_hasta: fechaFiltro,
  mensaje_desde: fechaFiltro,
  mensaje_hasta: fechaFiltro,
  chips: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(',').filter(Boolean) : []))
    .pipe(z.array(z.enum(chipValues))),
  estado: z.enum([LEAD_ESTADOS.ACTIVOS, LEAD_ESTADOS.TODOS, LEAD_ESTADOS.ABANDONADOS]).default(LEAD_ESTADOS.ACTIVOS),
})

/** Abandonar (true) o reactivar (false) un lead. */
export const leadAbandonoSchema = z.object({ abandonado: z.boolean() })

export const tareaCreateSchema = z.object({
  lead_id: uuid.nullable().optional(),
  titulo: z.string().trim().min(1, { message: 'El título es obligatorio' }).max(200),
  tipo: z.enum(TAREA_TIPOS, { message: 'Tipo inválido' }),
  vence_at: z.string().datetime({ offset: true, message: 'Fecha y hora inválidas' }),
  duracion_min: z.number().int().min(5).max(600).optional(),
  recordatorio_google: z.boolean().default(false),
  descripcion: textoOpcional(2000),
  origen: z.enum([TAREA_ORIGEN.MANUAL, TAREA_ORIGEN.SUGERIDA]).default(TAREA_ORIGEN.MANUAL),
  /** Solo Director/Gerencia: asignar la tarea a otro asesor. */
  asesor_id: uuid.optional(),
})

export const tareaUpdateSchema = z.object({
  completada: z.boolean().optional(),
  vence_at: z.string().datetime({ offset: true, message: 'Fecha y hora inválidas' }).optional(),
  titulo: z.string().trim().min(1).max(200).optional(),
  tipo: z.enum(TAREA_TIPOS).optional(),
  descripcion: textoOpcional(2000),
})

export const notaSchema = z.object({
  texto: z.string().trim().min(1, { message: 'La nota está vacía' }).max(5000),
})

const categorias = Object.keys(EXPEDIENTE_CATEGORIAS) as [string, ...string[]]

export const uploadUrlSchema = z.object({
  nombre: z.string().trim().min(1).max(200),
  size_bytes: z.number().int().positive().max(EXPEDIENTE_MAX_BYTES, { message: 'El archivo supera 50 MB' }),
  mime_type: z.string().trim().max(150).nullable().optional(),
  categoria: z.enum(categorias).default('otro'),
})

export const documentoCreateSchema = uploadUrlSchema.extend({
  storage_path: z.string().trim().min(1).max(500),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const desarrolloLigaSchema = z.object({
  desarrollo_id: z.number().int().positive(),
  origen: z.enum(['manual', 'ia']).default('manual'),
  razon: textoOpcional(500),
})

export const whatsappSendSchema = z.object({
  content: z.string().trim().min(1, { message: 'Escribe un mensaje' }).max(4000),
})

/** Panel "Equipo de leads": meter o sacar a un usuario de las listas de asesores. */
export const equipoLeadsSchema = z.object({
  id: uuid,
  en_leads: z.boolean(),
})
