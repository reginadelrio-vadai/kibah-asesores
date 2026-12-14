import { CAPTACION_PROPIEDAD_DEFAULTS, CAPTACION_SIN_NOMBRE } from '@/lib/utils/constants'
import type { Captacion } from '@/types/captacion'

/** Valor de una propiedad de base_kibah (snake_case de propiedades_view) armado desde la captación. */
export type PropiedadDesdeCaptacion = Record<string, string | number | null>

const sumar = (...v: (number | null)[]) => (v.some((x) => x != null) ? v.reduce<number>((a, x) => a + (x ?? 0), 0) : null)

/**
 * Lo capturado en la captación (Solicitud de información, servicios, propietario) llevado a los
 * campos de Propiedades. Lo usan el alta desde la Ficha y el template de carga (corretaje/8).
 */
export function propiedadDesdeCaptacion(c: Captacion): PropiedadDesdeCaptacion {
  const propietario = c.propietario === CAPTACION_SIN_NOMBRE ? null : c.propietario
  return {
    ...CAPTACION_PROPIEDAD_DEFAULTS,
    nombre_kibah: [c.tipo_propiedad, c.calle || c.colonia].filter(Boolean).join(' ') || null,
    nombre_desarrollador: propietario,
    direccion: c.calle,
    colonia: c.colonia,
    alcaldia: c.alcaldia,
    precio_unidad: c.precio_esperado,
    m2_totales: c.superficie_construida,
    m2_habitables: c.m2_habitables,
    m2_exteriores: sumar(c.m2_balcon, c.m2_terraza),
    num_recamaras: c.recamaras,
    num_banos: c.banos,
    estacionamiento: c.estacionamientos,
    bodega: c.bodegas == null ? null : c.bodegas > 0 ? 'Si' : 'No',
    amenidades: c.adicionales?.length ? c.adicionales.join(', ') : null,
    orientacion: c.orientacion,
    contacto_desarrollador: [propietario, c.telefono].filter(Boolean).join(' · ') || null,
    pct_comision: c.pct_comision,
  }
}

/** Mismo mapeo como texto para precargar el formulario de Propiedades. */
export function formPropiedadDesdeCaptacion(c: Captacion): Record<string, string> {
  return Object.fromEntries(Object.entries(propiedadDesdeCaptacion(c)).map(([k, v]) => [k, v == null ? '' : String(v)]))
}
