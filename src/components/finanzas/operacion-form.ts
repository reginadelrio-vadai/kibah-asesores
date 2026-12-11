import type { Operacion, Socio } from '@/types/finanzas'

/** Estado del formulario de operación (todo como lo edita el usuario). */
export interface OperacionForm {
  cliente: string
  lead_id: string | null
  lead_label: string | null
  desarrollo_id: number | null
  propiedad: string
  unidad: string
  desarrollador: string
  asesor_id: string
  captador_id: string
  director_nombre: string
  valor_operacion: number
  pct_comision: number
  pct_asesor: number
  pct_director: number
  pct_captacion: number
  socios: Socio[]
  esquema_cobro: string
  fecha_apartado: string
  fecha_entrega: string
  fecha_cobro_estimada: string
  notas: string
  estatus: string
}

export function formDesdeOperacion(op: Operacion, defaults: Partial<OperacionForm> = {}): OperacionForm {
  return {
    cliente: op.cliente,
    lead_id: op.lead_id,
    lead_label: op.lead_id ? op.cliente : null,
    desarrollo_id: op.desarrollo_id,
    propiedad: op.propiedad ?? '',
    unidad: op.unidad ?? '',
    desarrollador: op.desarrollador ?? '',
    asesor_id: op.asesor_id ?? '',
    captador_id: op.captador_id ?? '',
    director_nombre: op.director_nombre ?? '',
    valor_operacion: op.valor_operacion,
    pct_comision: op.pct_comision,
    pct_asesor: op.pct_asesor,
    pct_director: op.pct_director,
    pct_captacion: op.pct_captacion,
    socios: op.socios,
    esquema_cobro: op.esquema_cobro ?? '',
    fecha_apartado: op.fecha_apartado ?? '',
    fecha_entrega: op.fecha_entrega ?? '',
    fecha_cobro_estimada: op.fecha_cobro_estimada ?? '',
    notas: op.notas ?? '',
    estatus: op.estatus,
    ...defaults,
  }
}

/** Cuerpo para la API (vacíos → null). */
export function bodyDesdeForm(f: OperacionForm, incluirEstatus: boolean) {
  const t = (s: string) => s.trim() || null
  return {
    cliente: f.cliente.trim(),
    lead_id: f.lead_id,
    desarrollo_id: f.desarrollo_id,
    propiedad: t(f.propiedad),
    unidad: t(f.unidad),
    desarrollador: t(f.desarrollador),
    asesor_id: f.asesor_id || null,
    captador_id: f.captador_id || null,
    director_nombre: t(f.director_nombre),
    valor_operacion: Number(f.valor_operacion) || 0,
    pct_comision: Number(f.pct_comision) || 0,
    pct_asesor: Number(f.pct_asesor) || 0,
    pct_director: Number(f.pct_director) || 0,
    pct_captacion: Number(f.pct_captacion) || 0,
    socios: f.socios.map((s) => ({ nombre: s.nombre.trim(), pct: Number(s.pct) || 0 })),
    esquema_cobro: t(f.esquema_cobro),
    fecha_apartado: f.fecha_apartado || null,
    fecha_entrega: f.fecha_entrega || null,
    fecha_cobro_estimada: f.fecha_cobro_estimada || null,
    notas: t(f.notas),
    ...(incluirEstatus ? { estatus: f.estatus } : {}),
  }
}

/** Formulario vacío para una operación manual. */
export function formVacio(hoy: string, socios: Socio[], pcts: { pct_asesor: number; pct_director: number; pct_captacion: number }): OperacionForm {
  return {
    cliente: '', lead_id: null, lead_label: null, desarrollo_id: null, propiedad: '', unidad: '', desarrollador: '',
    asesor_id: '', captador_id: '', director_nombre: '', valor_operacion: 0, pct_comision: 0,
    ...pcts, socios, esquema_cobro: '', fecha_apartado: hoy, fecha_entrega: '', fecha_cobro_estimada: '', notas: '', estatus: 'pendiente',
  }
}
