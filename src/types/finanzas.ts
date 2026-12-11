/** Socio que recibe parte de lo que le queda a Kibah (pct sobre ese restante). */
export interface Socio {
  nombre: string
  pct: number
}

/** Reparto configurado para un desarrollo (padre). Porcentajes sobre la comisión total. */
export interface Reparto {
  desarrollo_id: number
  pct_comision: number | null
  pct_asesor: number
  pct_director: number
  pct_captacion: number
  socios: Socio[]
  esquema_cobro: string | null
  notas: string | null
  updated_at: string | null
}

/** Fila de la tabla de Reparto: desarrollo + su reparto (o el default). */
export interface RepartoFila extends Reparto {
  nombre_kibah: string | null
  nombre_desarrollador: string | null
  contacto_desarrollador: string | null
  /** % Comisión que trae el desarrollo en pagina_web_kibah. */
  pct_comision_desarrollo: number | null
  /** true si ya tiene fila propia en kibah_crm_reparto. */
  configurado: boolean
}

export interface Operacion {
  id: string
  folio: number
  lead_id: string | null
  cliente: string
  desarrollo_id: number | null
  propiedad: string | null
  id_propiedad: string | null
  unidad: string | null
  desarrollador: string | null
  asesor_id: string | null
  captador_id: string | null
  director_nombre: string | null
  valor_operacion: number
  pct_comision: number
  pct_asesor: number
  pct_director: number
  pct_captacion: number
  socios: Socio[]
  esquema_cobro: string | null
  fecha_apartado: string | null
  fecha_entrega: string | null
  fecha_cobro_estimada: string | null
  estatus: string
  cobrada_at: string | null
  reparto_pagado: boolean
  reparto_pagado_at: string | null
  notas: string | null
  created_at: string
  updated_at: string
}

/** Operación con nombres de asesor/captador para mostrar. */
export interface OperacionConNombres extends Operacion {
  asesor_nombre: string | null
  captador_nombre: string | null
}

/** Montos calculados de una operación (MXN). */
export interface RepartoMontos {
  comision: number
  asesor: number
  director: number
  captacion: number
  kibah: number
  socios: { nombre: string; pct: number; monto: number }[]
}

export interface Movimiento {
  id: string
  folio: number
  tipo: string
  concepto: string
  categoria: string | null
  monto: number
  fecha: string
  estatus: string
  operacion_id: string | null
  notas: string | null
  created_at: string
}

/** Comisiones y pipeline del asesor para Mi Día. */
export interface MiDiaFinanzas {
  porCobrar: number
  operacionesPendientes: number
  cobradasMes: number
  pipelineValor: number
  pipelineLeads: number
}

/** KPIs de Finanzas (pestaña Comisión por operación). */
export interface FinanzasResumen {
  porCobrar: number
  porCobrarKibah: number
  cobradoMes: number
  operacionesPendientes: number
  operaciones: number
  repartoPorPagar: number
}

export interface MovimientosTotales {
  ingresos: number
  gastos: number
  neto: number
  /** Neto de lo programado (ingresos − gastos) que aún no se realiza. */
  programados: number
}

export interface CalendarioEvento {
  id: string
  fecha: string
  tipo: 'cobro' | 'pago'
  concepto: string
  detalle: string | null
  monto: number
  operacion_id: string | null
}

export interface CalendarioMes {
  mes: string
  eventos: CalendarioEvento[]
  porCobrar: number
  porPagar: number
  neto: number
  sinFecha: { id: string; cliente: string; comision: number }[]
}

/** Catálogos para los formularios de Finanzas. */
export interface FinanzasCatalogos {
  personas: { id: string; nombre: string }[]
  directores: string[]
}
