import { CAPTACION_SIN_NOMBRE } from '@/lib/utils/constants'
import type { Captacion } from '@/types/captacion'
import { numOrNull } from '../types'

/** Campos de texto libre de la pestaña 1-2. */
const TEXTO = [
  'origen', 'propietario', 'telefono', 'email', 'calle', 'colonia', 'alcaldia', 'estado', 'codigo_postal', 'zona',
  'horario_contacto', 'tipo_propiedad', 'operacion', 'situacion', 'orientacion', 'caracteristicas',
] as const
/** Campos numéricos (en el formulario viajan como texto). */
export const INFO_NUMEROS = [
  'precio_esperado', 'precio_renta', 'superficie_construida', 'm2_habitables', 'm2_balcon', 'm2_terraza',
  'recamaras', 'banos', 'estacionamientos', 'bodegas', 'niveles', 'antiguedad_anos',
] as const

type Campo = (typeof TEXTO)[number] | (typeof INFO_NUMEROS)[number]

/** Estado del formulario: todo texto, más los adicionales y el cuarto de servicio ('' | 'si' | 'no'). */
export type InfoForm = Record<Campo, string> & { adicionales: string[]; cuarto_servicio: string }

export function formDe(c: Captacion): InfoForm {
  const f = {} as Record<Campo, string>
  for (const k of TEXTO) f[k] = (c[k] as string | null) ?? ''
  for (const k of INFO_NUMEROS) f[k] = c[k] != null ? String(c[k]) : ''
  // El placeholder "Sin nombre" no se muestra como si fuera un dato capturado.
  f.propietario = c.propietario === CAPTACION_SIN_NOMBRE ? '' : c.propietario
  return { ...f, adicionales: c.adicionales ?? [], cuarto_servicio: c.cuarto_servicio == null ? '' : c.cuarto_servicio ? 'si' : 'no' }
}

/** Formulario → body del PATCH (números y booleano convertidos). */
export function infoPayload(f: InfoForm): Record<string, unknown> {
  const body: Record<string, unknown> = { ...f, cuarto_servicio: f.cuarto_servicio === '' ? null : f.cuarto_servicio === 'si' }
  for (const k of INFO_NUMEROS) body[k] = numOrNull(f[k])
  return body
}
