import * as opsDal from '@/lib/dal/operaciones'
import { getCaptadorDePropiedad } from '@/lib/dal/captaciones'
import { createMovimiento, deleteMovimientosDeOperacion } from '@/lib/dal/movimientos'
import {
  getDesarrolloFinanzas,
  getDesarrolloFinanzasPorNombre,
  getRepartoByDesarrollo,
  type DesarrolloFinanzas,
} from '@/lib/dal/reparto'
import { calcularReparto, repartoDefault } from '@/lib/utils/comisiones'
import { hoyLocal } from '@/lib/utils/fechas'
import { MOVIMIENTO_ESTATUS, MOVIMIENTO_TIPOS, OPERACION_ESTATUS } from '@/lib/utils/constants'
import { CATEGORIA_GASTO_COMISIONES, CATEGORIA_INGRESO_COMISION, MESES_ES } from '@/lib/utils/constants-finanzas'
import type { Operacion, Socio } from '@/types/finanzas'
import type { Lead } from '@/types/leads'

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * "Fecha de Construcción/Entrega" es texto libre: acepta 2027-06-30, 30/06/2027, 06/2027,
 * "junio 2027", "Q2 2027" / "2T 2027". Regresa YYYY-MM-DD o null.
 */
export function parseFechaEntrega(texto: string | null | undefined): string | null {
  const t = (texto ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (!t) return null
  let m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`
  m = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (m && +m[2] >= 1 && +m[2] <= 12) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`
  m = t.match(/(\d{1,2})[/-](\d{4})/)
  if (m && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${pad(+m[1])}-01`
  m = t.match(/(?:q|t)\s*([1-4])\D*(\d{4})|([1-4])\s*(?:q|t|er|do|to)\w*\D*(\d{4})/)
  if (m) {
    const q = Number(m[1] ?? m[3])
    return `${m[2] ?? m[4]}-${pad(q * 3)}-01`
  }
  const year = t.match(/(20\d{2})/)
  if (year) {
    const mes = MESES_ES.findIndex((abbr) => t.includes(abbr))
    if (mes >= 0) return `${year[1]}-${pad(mes + 1)}-01`
  }
  return null
}

export interface ValoresReparto {
  desarrollo_id: number | null
  propiedad: string | null
  desarrollador: string | null
  pct_comision: number
  pct_asesor: number
  pct_director: number
  pct_captacion: number
  socios: Socio[]
  esquema_cobro: string | null
  fecha_entrega: string | null
}

/** Porcentajes, socios y esquema que le tocan a una operación de este desarrollo. */
export async function valoresDesdeDesarrollo(d: DesarrolloFinanzas | null): Promise<ValoresReparto> {
  const reparto = d ? await getRepartoByDesarrollo(d.id) : null
  const def = repartoDefault()
  return {
    desarrollo_id: d?.id ?? null,
    propiedad: d?.nombre_kibah ?? null,
    desarrollador: d?.nombre_desarrollador ?? null,
    pct_comision: reparto?.pct_comision ?? (d?.pct_comision !== null && d?.pct_comision !== undefined ? Number(d.pct_comision) : 0),
    pct_asesor: reparto?.pct_asesor ?? def.pct_asesor,
    pct_director: reparto?.pct_director ?? def.pct_director,
    pct_captacion: reparto?.pct_captacion ?? def.pct_captacion,
    socios: reparto?.socios ?? def.socios,
    esquema_cobro: reparto?.esquema_cobro ?? null,
    fecha_entrega: parseFechaEntrega(d?.fecha_entrega),
  }
}

export async function valoresPorDesarrolloId(id: number | null): Promise<ValoresReparto> {
  return valoresDesdeDesarrollo(id ? await getDesarrolloFinanzas(id) : null)
}

/**
 * Crea la operación de Finanzas cuando el lead pasa a Apartado. Idempotente (una por lead).
 * Nunca lanza: mover un lead no debe fallar por Finanzas.
 */
export async function crearOperacionDesdeLead(lead: Lead, userId: string | null): Promise<void> {
  try {
    if (await opsDal.getOperacionByLead(lead.id)) return

    const carta = await opsDal.getUltimaCartaPropuesta(lead.id)
    let desarrollo: DesarrolloFinanzas | null = null
    let unidad: string | null = carta?.unidad ?? null
    if (carta?.id_propiedad) {
      const info = await opsDal.getUnidadInfo(carta.id_propiedad)
      unidad = unidad ?? info?.unidad ?? null
      if (info?.nombre_kibah) desarrollo = await getDesarrolloFinanzasPorNombre(info.nombre_kibah)
    }
    if (!desarrollo) {
      const ligado = await opsDal.getPrimerDesarrolloLigado(lead.id)
      if (ligado) desarrollo = await getDesarrolloFinanzas(ligado)
    }

    const v = await valoresDesdeDesarrollo(desarrollo)
    // Captación: quien captó esa propiedad cobra el % de captación del reparto.
    const captadorId = carta?.id_propiedad ? await getCaptadorDePropiedad(carta.id_propiedad) : null
    await opsDal.createOperacion({
      lead_id: lead.id,
      cliente: lead.nombre,
      asesor_id: lead.asesor_id,
      captador_id: captadorId,
      desarrollo_id: v.desarrollo_id,
      propiedad: v.propiedad,
      id_propiedad: carta?.id_propiedad ?? null,
      unidad,
      desarrollador: v.desarrollador ?? carta?.nombre_desarrollador ?? null,
      director_nombre: carta?.director_ventas ?? null,
      valor_operacion: lead.valor ?? carta?.valor_departamento ?? lead.presupuesto ?? 0,
      pct_comision: v.pct_comision,
      pct_asesor: v.pct_asesor,
      pct_director: v.pct_director,
      pct_captacion: v.pct_captacion,
      socios: v.socios,
      esquema_cobro: v.esquema_cobro,
      fecha_apartado: hoyLocal(),
      fecha_entrega: v.fecha_entrega,
      fecha_cobro_estimada: v.fecha_entrega,
      estatus: OPERACION_ESTATUS.PENDIENTE,
      created_by: userId,
    })
  } catch (err) {
    // 23505 = ya existe una operación para el lead (carrera entre webhook y CRM).
    if ((err as { code?: string }).code === '23505') return
    console.error('Finanzas: no se pudo crear la operación del lead', lead.id, err instanceof Error ? err.message : err)
  }
}

const conceptoOp = (op: Operacion, prefijo: string) =>
  `${prefijo} · ${op.cliente}${op.propiedad ? ` · ${op.propiedad}` : ''}${op.unidad ? ` ${op.unidad}` : ''}`

/** Marca (o revierte) la operación como cobrada y registra/borra el ingreso de la comisión. */
export async function marcarCobrada(op: Operacion, cobrada: boolean, userId: string): Promise<Operacion> {
  if (!cobrada) {
    await deleteMovimientosDeOperacion(op.id, MOVIMIENTO_TIPOS.INGRESO, CATEGORIA_INGRESO_COMISION)
    return opsDal.updateOperacion(op.id, { estatus: OPERACION_ESTATUS.PENDIENTE, cobrada_at: null })
  }
  if (op.estatus === OPERACION_ESTATUS.COBRADA) return op
  const actualizada = await opsDal.updateOperacion(op.id, { estatus: OPERACION_ESTATUS.COBRADA, cobrada_at: new Date().toISOString() })
  const { comision } = calcularReparto(op)
  if (comision > 0) {
    await createMovimiento({
      tipo: MOVIMIENTO_TIPOS.INGRESO,
      concepto: conceptoOp(op, 'Comisión'),
      categoria: CATEGORIA_INGRESO_COMISION,
      monto: comision,
      fecha: hoyLocal(),
      estatus: MOVIMIENTO_ESTATUS.REALIZADO,
      operacion_id: op.id,
      notas: null,
      created_by: userId,
    })
  }
  return actualizada
}

/** Marca (o revierte) el reparto como pagado y registra/borra el gasto de comisiones al equipo. */
export async function marcarRepartoPagado(op: Operacion, pagado: boolean, userId: string): Promise<Operacion> {
  if (!pagado) {
    await deleteMovimientosDeOperacion(op.id, MOVIMIENTO_TIPOS.GASTO, CATEGORIA_GASTO_COMISIONES)
    return opsDal.updateOperacion(op.id, { reparto_pagado: false, reparto_pagado_at: null })
  }
  if (op.reparto_pagado) return op
  const actualizada = await opsDal.updateOperacion(op.id, { reparto_pagado: true, reparto_pagado_at: new Date().toISOString() })
  const r = calcularReparto(op)
  const equipo = r.asesor + r.director + r.captacion
  if (equipo > 0) {
    await createMovimiento({
      tipo: MOVIMIENTO_TIPOS.GASTO,
      concepto: conceptoOp(op, 'Comisiones al equipo'),
      categoria: CATEGORIA_GASTO_COMISIONES,
      monto: equipo,
      fecha: hoyLocal(),
      estatus: MOVIMIENTO_ESTATUS.REALIZADO,
      operacion_id: op.id,
      notas: `Asesor ${r.asesor} · Director ${r.director} · Captación ${r.captacion}`,
      created_by: userId,
    })
  }
  return actualizada
}
