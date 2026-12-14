import { z } from 'zod'
import { CAPTACION_TIPOS_PERSONA } from '@/lib/utils/constants-captacion'
import {
  CAPTACION_DOC_CATEGORIAS,
  CAPTACION_ESTATUS,
  CAPTACION_ETAPA,
  CAPTACION_MODALIDADES,
  CAPTACION_OPERACIONES,
  CAPTACION_SIN_NOMBRE,
  CAPTACION_SITUACIONES,
  EXPEDIENTE_MAX_BYTES,
} from '@/lib/utils/constants'

// transform antes de .optional(): así una llave ausente sigue ausente (ERROR-JOURNAL #12).
const texto = (max: number) => z.string().trim().max(max).transform((v) => v || null).nullable().optional()
const uuid = z.string().uuid()
const enumOpcional = <T extends readonly [string, ...string[]]>(vals: T) =>
  z.enum(vals).nullable().optional().or(z.literal('').transform(() => null))

const numero = z.number({ error: 'Número inválido' }).nonnegative().nullable().optional()
const checklist = z.record(z.string().max(200), z.boolean())

export const captacionDatosSchema = z.object({
  // Opcional: vacío se guarda como CAPTACION_SIN_NOMBRE (la columna es NOT NULL).
  propietario: z.string().trim().max(150).transform((v) => v || CAPTACION_SIN_NOMBRE).optional(),
  telefono: texto(30),
  email: z.string().trim().email({ message: 'Email inválido' }).max(150).nullable().optional().or(z.literal('').transform(() => null)),
  origen: texto(40),
  colonia: texto(120),
  calle: texto(200),
  alcaldia: texto(120),
  precio_esperado: numero,
  tipo_propiedad: texto(60),
  operacion: enumOpcional(CAPTACION_OPERACIONES),
  situacion: enumOpcional(CAPTACION_SITUACIONES),
  caracteristicas: texto(4000),
  notas: texto(4000),
  // Solicitud de información
  estado: texto(80),
  codigo_postal: texto(10),
  zona: texto(120),
  horario_contacto: texto(120),
  superficie_construida: numero,
  m2_habitables: numero,
  m2_balcon: numero,
  m2_terraza: numero,
  recamaras: numero,
  banos: numero,
  estacionamientos: numero,
  bodegas: numero,
  niveles: numero,
  orientacion: texto(60),
  antiguedad_anos: numero,
  cuarto_servicio: z.boolean().nullable().optional(),
  adicionales: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  precio_renta: numero,
})

export const captacionCreateSchema = captacionDatosSchema.extend({
  asesor_id: uuid.nullable().optional(),
})

const estatus = Object.values(CAPTACION_ESTATUS) as [string, ...string[]]
const modalidades = Object.values(CAPTACION_MODALIDADES) as [string, ...string[]]
const etapas = Object.values(CAPTACION_ETAPA) as [string, ...string[]]

export const captacionUpdateSchema = captacionDatosSchema.partial().extend({
  asesor_id: uuid.nullable().optional(),
  estatus: z.enum(estatus).optional(),
  etapa: z.enum(etapas).optional(),
  servicios: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  modalidad: enumOpcional(modalidades),
  pct_comision: z.number({ error: 'Comisión inválida' }).min(0).max(100).nullable().optional(),
  contrato_firmado_at: z.string().date().nullable().optional().or(z.literal('').transform(() => null)),
  sesion_fecha: z.string().date().nullable().optional().or(z.literal('').transform(() => null)),
  sesion_hora: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, { message: 'Hora inválida' }).nullable().optional().or(z.literal('').transform(() => null)),
  sesion_checklist: checklist.optional(),
  id_propiedad: texto(60),
  alta_checklist: checklist.optional(),
  contrato_checklist: checklist.optional(),
  publicaciones: z.record(z.string().max(60), z.string().trim().max(500)).optional(),
  // Contrato de corretaje
  tipo_persona: enumOpcional(CAPTACION_TIPOS_PERSONA),
  rfc_propietario: texto(20),
  domicilio_propietario: texto(300),
  representante: texto(150),
  datos_registrales: texto(300),
  cuenta_predial: texto(60),
  vigencia_meses: z.number().int().min(1).max(60).nullable().optional(),
  periodicidad_informes: texto(40),
})

export const captacionesQuerySchema = z.object({
  vista: z.enum(['pipeline', 'lista']).default('lista'),
  cursor: z.string().regex(/^\d+$/).optional(),
  etapa: z.enum(etapas).optional().or(z.literal('').transform(() => undefined)),
  estatus: z.enum(estatus).optional().or(z.literal('').transform(() => undefined)),
  asesor: uuid.optional().or(z.literal('').transform(() => undefined)),
  q: z.string().trim().max(100).optional().transform((v) => v || undefined),
})

const categorias = Object.keys(CAPTACION_DOC_CATEGORIAS) as [string, ...string[]]

export const captacionUploadSchema = z.object({
  nombre: z.string().trim().min(1).max(200),
  size_bytes: z.number().int().positive().max(EXPEDIENTE_MAX_BYTES, { message: 'El archivo supera 50 MB' }),
  mime_type: z.string().trim().max(150).nullable().optional(),
  categoria: z.enum(categorias).default('otro'),
})

export const captacionDocumentoSchema = captacionUploadSchema.extend({
  storage_path: z.string().trim().min(1).max(500),
})

export const buscarPropiedadesSchema = z.object({
  q: z.string().trim().min(2, { message: 'Escribe al menos 2 letras' }).max(100),
})

export const captacionResumenQuerySchema = z.object({
  asesor: uuid.optional().or(z.literal('').transform(() => undefined)),
  cursor: z.string().datetime({ offset: true }).optional(),
})
