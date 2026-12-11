// Pasos y pestañas del modal de Captación (manual de corretaje).

export const CAPTACION_PASOS = [
  { n: 1, label: 'Origen' },
  { n: 2, label: 'Primer contacto' },
  { n: 3, label: 'Servicios' },
  { n: 4, label: 'Modalidad' },
  { n: 5, label: 'Documentación' },
  { n: 6, label: 'Contrato' },
  { n: 7, label: 'Grabación' },
  { n: 8, label: 'Ficha comercial' },
  { n: 9, label: 'Alta' },
  { n: 10, label: 'Publicación' },
  { n: 11, label: 'Seguimiento WhatsApp' },
] as const
export const CAPTACION_PASO_MAX = 11

export type CaptacionTabId = 'info' | 'servicios' | 'documentos' | 'contrato' | 'grabacion' | 'ficha' | 'publicacion' | 'whatsapp'

/** Pestañas del modal con los pasos que cubre cada una (también son las columnas del kanban). */
export const CAPTACION_TABS: { id: CaptacionTabId; label: string; min: number; max: number }[] = [
  { id: 'info', label: '1-2 Info inicial', min: 1, max: 2 },
  { id: 'servicios', label: '3-4 Servicios y modalidad', min: 3, max: 4 },
  { id: 'documentos', label: '5 Documentación', min: 5, max: 5 },
  { id: 'contrato', label: '6 Contrato', min: 6, max: 6 },
  { id: 'grabacion', label: '7 Grabación', min: 7, max: 7 },
  { id: 'ficha', label: '8 Ficha comercial', min: 8, max: 8 },
  { id: 'publicacion', label: '9-10 Alta y publicación', min: 9, max: 10 },
  { id: 'whatsapp', label: '11 WhatsApp', min: 11, max: 11 },
]

export function tabDePaso(paso: number): CaptacionTabId {
  return CAPTACION_TABS.find((t) => paso >= t.min && paso <= t.max)?.id ?? 'info'
}

export const CAPTACION_ESTATUS_LABELS: Record<string, string> = {
  activa: 'En proceso',
  publicada: 'Publicada',
  descartada: 'Descartada',
}

/** Campos que la IA puede llenar desde el chat (llave → etiqueta). */
export const CAPTACION_CAMPOS_IA: Record<string, string> = {
  propietario: 'Nombre del propietario',
  email: 'Email',
  origen: 'Origen',
  colonia: 'Colonia',
  calle: 'Calle',
  alcaldia: 'Alcaldía / municipio',
  precio_esperado: 'Precio esperado',
  tipo_propiedad: 'Tipo de propiedad',
  operacion: 'Venta o renta',
  situacion: 'Situación actual',
  caracteristicas: 'Características principales',
}

/** Resultados del buscador de propiedades para la ficha comercial. */
export const CAPTACION_BUSCAR_PROPIEDADES_LIMIT = 20
/** Contactos por página al sincronizar el tag de Whaapy (máx. 100). */
export const CAPTACION_SYNC_PAGE = 100
export const CAPTACION_SYNC_MAX_PAGES = 10
