import { CAPTACION_PROPIEDAD_DEFAULTS, CAPTACION_SIN_NOMBRE } from '@/lib/utils/constants'
import type { Captacion } from '@/types/captacion'

/** Campos del formulario de Propiedades precargados con lo capturado en la captación. */
export function propiedadDesdeCaptacion(c: Captacion): Record<string, string> {
  const propietario = c.propietario === CAPTACION_SIN_NOMBRE ? '' : c.propietario
  const contacto = [propietario, c.telefono].filter(Boolean).join(' · ')
  const nombre = [c.tipo_propiedad, c.calle || c.colonia].filter(Boolean).join(' ')
  const v: Record<string, string | null | undefined> = {
    ...CAPTACION_PROPIEDAD_DEFAULTS,
    nombre_kibah: nombre,
    nombre_desarrollador: propietario,
    direccion: c.calle,
    colonia: c.colonia,
    alcaldia: c.alcaldia,
    precio_unidad: c.precio_esperado != null ? String(c.precio_esperado) : '',
    contacto_desarrollador: contacto,
    pct_comision: c.pct_comision != null ? String(c.pct_comision) : '',
  }
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x ?? '']))
}
