import { getOperacionesActivas, getOperacionesEnRango, getOperacionesSinFecha } from '@/lib/dal/operaciones'
import { getMovimientosRango } from '@/lib/dal/movimientos'
import { calcularReparto } from '@/lib/utils/comisiones'
import { hoyLocal } from '@/lib/utils/fechas'
import { MOVIMIENTO_ESTATUS, MOVIMIENTO_TIPOS, OPERACION_ESTATUS } from '@/lib/utils/constants'
import type {
  CalendarioEvento,
  CalendarioMes,
  FinanzasResumen,
  MovimientosTotales,
  OperacionConNombres,
} from '@/types/finanzas'

/** Primer y último día (YYYY-MM-DD) de un mes YYYY-MM. */
export function rangoMes(mes: string): { desde: string; hasta: string } {
  const [y, m] = mes.split('-').map(Number)
  const ultimo = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return { desde: `${mes}-01`, hasta: `${mes}-${String(ultimo).padStart(2, '0')}` }
}

export async function getResumen(): Promise<FinanzasResumen> {
  const ops = await getOperacionesActivas()
  const mes = hoyLocal().slice(0, 7)
  const r: FinanzasResumen = { porCobrar: 0, porCobrarKibah: 0, cobradoMes: 0, operacionesPendientes: 0, operaciones: ops.length, repartoPorPagar: 0 }
  for (const op of ops) {
    const m = calcularReparto(op)
    if (op.estatus === OPERACION_ESTATUS.PENDIENTE) {
      r.porCobrar += m.comision
      r.porCobrarKibah += m.kibah
      r.operacionesPendientes++
    }
    if (op.estatus === OPERACION_ESTATUS.COBRADA && op.cobrada_at && hoyLocal(new Date(op.cobrada_at)).startsWith(mes)) {
      r.cobradoMes += m.comision
    }
    if (!op.reparto_pagado) r.repartoPorPagar += m.asesor + m.director + m.captacion
  }
  return r
}

export async function getTotalesMovimientos(mes: string): Promise<MovimientosTotales> {
  const { desde, hasta } = rangoMes(mes)
  const movs = await getMovimientosRango(desde, hasta)
  const t: MovimientosTotales = { ingresos: 0, gastos: 0, neto: 0, programados: 0 }
  for (const m of movs) {
    if (m.estatus === MOVIMIENTO_ESTATUS.PROGRAMADO) {
      t.programados += m.tipo === MOVIMIENTO_TIPOS.INGRESO ? m.monto : -m.monto
      continue
    }
    if (m.tipo === MOVIMIENTO_TIPOS.INGRESO) t.ingresos += m.monto
    else t.gastos += m.monto
  }
  t.neto = t.ingresos - t.gastos
  return t
}

const fechaOp = (op: OperacionConNombres) => op.fecha_cobro_estimada ?? op.fecha_entrega ?? ''
const desc = (op: OperacionConNombres) => `${op.cliente}${op.propiedad ? ` · ${op.propiedad}` : ''}${op.unidad ? ` ${op.unidad}` : ''}`

/** Cobros esperados, pagos de comisión al equipo y movimientos programados del mes. */
export async function getCalendario(mes: string): Promise<CalendarioMes> {
  const { desde, hasta } = rangoMes(mes)
  const [ops, programados, sinFecha] = await Promise.all([
    getOperacionesEnRango(desde, hasta),
    getMovimientosRango(desde, hasta, true),
    getOperacionesSinFecha(),
  ])

  const eventos: CalendarioEvento[] = []
  for (const op of ops) {
    const m = calcularReparto(op)
    const fecha = fechaOp(op)
    if (op.estatus === OPERACION_ESTATUS.PENDIENTE && m.comision > 0) {
      eventos.push({ id: `cobro-${op.id}`, fecha, tipo: 'cobro', concepto: `Cobro de comisión · ${desc(op)}`, detalle: op.esquema_cobro, monto: m.comision, operacion_id: op.id })
    }
    if (!op.reparto_pagado) {
      const pagos: [string, string | null, number][] = [
        ['Asesor', op.asesor_nombre, m.asesor],
        ['Director comercial', op.director_nombre, m.director],
        ['Captación', op.captador_nombre, m.captacion],
      ]
      for (const [rol, quien, monto] of pagos) {
        if (monto <= 0) continue
        eventos.push({ id: `pago-${rol}-${op.id}`, fecha, tipo: 'pago', concepto: `Comisión ${rol.toLowerCase()}${quien ? ` (${quien})` : ''} · ${desc(op)}`, detalle: null, monto, operacion_id: op.id })
      }
    }
  }
  for (const mv of programados) {
    eventos.push({
      id: `mov-${mv.id}`,
      fecha: mv.fecha,
      tipo: mv.tipo === MOVIMIENTO_TIPOS.INGRESO ? 'cobro' : 'pago',
      concepto: mv.concepto,
      detalle: mv.categoria,
      monto: mv.monto,
      operacion_id: mv.operacion_id,
    })
  }
  eventos.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.tipo.localeCompare(b.tipo))

  const porCobrar = eventos.filter((e) => e.tipo === 'cobro').reduce((a, e) => a + e.monto, 0)
  const porPagar = eventos.filter((e) => e.tipo === 'pago').reduce((a, e) => a + e.monto, 0)
  return {
    mes,
    eventos,
    porCobrar,
    porPagar,
    neto: porCobrar - porPagar,
    sinFecha: sinFecha.map((op) => ({ id: op.id, cliente: desc(op), comision: calcularReparto(op).comision })),
  }
}
