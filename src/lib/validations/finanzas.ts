import { z } from 'zod'
import { MOVIMIENTO_ESTATUS, MOVIMIENTO_TIPOS, OPERACION_ESTATUS } from '@/lib/utils/constants'

const textoOpcional = (max: number) =>
  z.string().trim().max(max).transform((v) => v || null).nullable().optional()
const pct = z.number({ error: 'Porcentaje inválido' }).min(0, { message: 'El porcentaje no puede ser negativo' }).max(100, { message: 'Máximo 100%' })
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Fecha inválida' })
const fechaOpcional = fecha.or(z.literal('').transform(() => null)).nullable().optional()
const uuid = z.string().uuid()

export const socioSchema = z.object({
  nombre: z.string().trim().min(1, { message: 'Falta el nombre del socio' }).max(80),
  pct,
})

export const repartoSchema = z.object({
  pct_comision: pct.nullable(),
  pct_asesor: pct,
  pct_director: pct,
  pct_captacion: pct,
  socios: z.array(socioSchema).min(1, { message: 'Agrega al menos un socio' }).max(10),
  esquema_cobro: textoOpcional(200).transform((v) => v ?? null),
  notas: textoOpcional(1000).transform((v) => v ?? null),
})

export const repartoQuerySchema = z.object({
  q: z.string().trim().max(100).optional().transform((v) => v || undefined),
  cursor: z.string().regex(/^\d+$/).optional(),
})

const estatusOperacion = z.enum([OPERACION_ESTATUS.PENDIENTE, OPERACION_ESTATUS.COBRADA, OPERACION_ESTATUS.CANCELADA])

/** Campos editables de una operación. En el PATCH todo es opcional (`.optional()` al final, ver ERROR-JOURNAL #12). */
const operacionCampos = {
  cliente: z.string().trim().min(1, { message: 'Falta el cliente' }).max(150),
  lead_id: uuid.nullable().optional(),
  desarrollo_id: z.number().int().positive().nullable().optional(),
  propiedad: textoOpcional(200),
  id_propiedad: textoOpcional(100),
  unidad: textoOpcional(100),
  desarrollador: textoOpcional(200),
  asesor_id: uuid.nullable().optional(),
  captador_id: uuid.nullable().optional(),
  director_nombre: textoOpcional(150),
  valor_operacion: z.number({ error: 'Valor inválido' }).nonnegative().optional(),
  pct_comision: pct.optional(),
  pct_asesor: pct.optional(),
  pct_director: pct.optional(),
  pct_captacion: pct.optional(),
  socios: z.array(socioSchema).max(10).optional(),
  esquema_cobro: textoOpcional(200),
  fecha_apartado: fechaOpcional,
  fecha_entrega: fechaOpcional,
  fecha_cobro_estimada: fechaOpcional,
  notas: textoOpcional(2000),
}

export const operacionCreateSchema = z.object(operacionCampos)

export const operacionUpdateSchema = z.object({
  ...operacionCampos,
  cliente: operacionCampos.cliente.optional(),
  estatus: estatusOperacion.optional(),
})

export const operacionAccionSchema = z.object({
  accion: z.enum(['cobrada', 'reparto_pagado']),
  valor: z.boolean(),
})

export const operacionesQuerySchema = z.object({
  estatus: estatusOperacion.optional().or(z.literal('').transform(() => undefined)),
  q: z.string().trim().max(100).optional().transform((v) => v || undefined),
  cursor: z.string().regex(/^\d+$/).optional(),
})

const tipoMovimiento = z.enum([MOVIMIENTO_TIPOS.INGRESO, MOVIMIENTO_TIPOS.GASTO])

export const movimientoSchema = z.object({
  tipo: tipoMovimiento,
  concepto: z.string().trim().min(1, { message: 'Escribe el concepto' }).max(200),
  categoria: textoOpcional(80).transform((v) => v ?? null),
  monto: z.number({ error: 'Monto inválido' }).positive({ message: 'El monto debe ser mayor a 0' }),
  fecha,
  estatus: z.enum([MOVIMIENTO_ESTATUS.REALIZADO, MOVIMIENTO_ESTATUS.PROGRAMADO]),
  notas: textoOpcional(1000).transform((v) => v ?? null),
})

export const mesSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'Mes inválido' })

export const movimientosQuerySchema = z.object({
  mes: mesSchema,
  tipo: tipoMovimiento.optional().or(z.literal('').transform(() => undefined)),
  cursor: z.string().regex(/^\d+$/).optional(),
})
