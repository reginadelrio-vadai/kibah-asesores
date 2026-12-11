import { MOVIMIENTO_CATEGORIAS_GASTO, MOVIMIENTO_CATEGORIAS_INGRESO } from './constants'

/** Categoría del ingreso que se registra solo al marcar una operación como cobrada. */
export const CATEGORIA_INGRESO_COMISION = MOVIMIENTO_CATEGORIAS_INGRESO[0]
/** Categoría del gasto que se registra solo al marcar el reparto de una operación como pagado. */
export const CATEGORIA_GASTO_COMISIONES = MOVIMIENTO_CATEGORIAS_GASTO[1]

/** Tope de filas para calcular KPIs y el calendario. */
export const FINANZAS_RESUMEN_MAX_ROWS = 2000
/** Operaciones sin fecha estimada que se listan en el calendario. */
export const FINANZAS_SIN_FECHA_MAX = 50
/** Leads que se muestran al buscar para una operación manual. */
export const FINANZAS_LEADS_BUSQUEDA_MAX = 15
/** Columnas de desarrollos_view que se usan en Reparto y Finanzas. */
export const DESARROLLO_FINANZAS_COLS = 'id, nombre_kibah, nombre_desarrollador, contacto_desarrollador, pct_comision, fecha_entrega'

export const FINANZAS_TABS = {
  OPERACIONES: 'operaciones',
  FLUJO: 'flujo',
  CALENDARIO: 'calendario',
} as const

/** Meses en español para el parser de "Fecha de Construcción/Entrega" (texto libre). */
export const MESES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const
