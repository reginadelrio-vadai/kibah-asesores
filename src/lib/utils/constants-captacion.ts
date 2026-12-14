// Pestañas del modal de Captación (manual de corretaje).
import { CAPTACION_ETAPAS } from './constants-crm'

export type CaptacionTabId = 'info' | 'servicios' | 'documentos' | 'contrato' | 'grabacion' | 'ficha' | 'publicacion' | 'whatsapp'

/**
 * Pestañas del modal de captación (se abre con "Nueva captación" o al dar click en una).
 * No son etapas de un embudo: el asesor llena la que necesite, en el orden que quiera.
 */
export const CAPTACION_TABS: { id: CaptacionTabId; label: string }[] = [
  { id: 'info', label: '1-2 Info inicial' },
  { id: 'servicios', label: '3-4 Servicios y modalidad' },
  { id: 'documentos', label: '5 Documentación' },
  { id: 'contrato', label: '6 Contrato' },
  { id: 'grabacion', label: '7 Grabación' },
  { id: 'ficha', label: '8 Ficha comercial' },
  { id: 'publicacion', label: '9-10 Alta y publicación' },
  { id: 'whatsapp', label: '11 WhatsApp' },
]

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

/** Etiqueta y color de una etapa del pipeline (si no existe, la primera). */
export function etapaCaptacion(id: string | null | undefined) {
  return CAPTACION_ETAPAS.find((e) => e.id === id) ?? CAPTACION_ETAPAS[0]
}
