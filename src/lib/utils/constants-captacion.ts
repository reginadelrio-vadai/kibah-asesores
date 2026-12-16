// Pestañas del modal de Captación (manual de corretaje).
import { CAPTACION_ETAPAS } from './constants-crm'

export type CaptacionTabId = 'info' | 'servicios' | 'documentos' | 'contrato' | 'grabacion' | 'ficha' | 'publicacion' | 'whatsapp' | 'whaapy'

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
  { id: 'whaapy', label: 'Datos Whaapy' },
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
  estado: 'Estado',
  codigo_postal: 'C.P.',
  horario_contacto: 'Horario de contacto',
  precio_renta: 'Precio de renta',
  superficie_construida: 'Superficie construida (m²)',
  m2_habitables: 'm² habitables',
  recamaras: 'Recámaras',
  banos: 'Baños',
  estacionamientos: 'Estacionamientos',
  orientacion: 'Orientación',
  caracteristicas: 'Notas sobre la propiedad',
}
/** Campos de la IA que son números (se convierten al aplicar). */
export const CAPTACION_CAMPOS_IA_NUMERICOS = ['precio_esperado', 'precio_renta', 'superficie_construida', 'm2_habitables', 'recamaras', 'banos', 'estacionamientos'] as const

/** Resultados del buscador de propiedades para la ficha comercial. */
export const CAPTACION_BUSCAR_PROPIEDADES_LIMIT = 20
/** Contactos por página al sincronizar el tag de Whaapy (máx. 100). */
export const CAPTACION_SYNC_PAGE = 100
export const CAPTACION_SYNC_MAX_PAGES = 10

/** Etiqueta y color de una etapa del pipeline (si no existe, la primera). */
export function etapaCaptacion(id: string | null | undefined) {
  return CAPTACION_ETAPAS.find((e) => e.id === id) ?? CAPTACION_ETAPAS[0]
}

// ── Manual de corretaje (sql/015 y carpeta corretaje/) ──────────
/** "Adicionales" de la Solicitud de información. */
export const CAPTACION_ADICIONALES = [
  'Aire acondicionado', 'Calefacción', 'Chimenea', 'Gimnasio', 'Jacuzzi', 'Asador', 'Alberca', 'Portón eléctrico',
  'Seguridad 24 hrs', 'Balcón', 'Terraza', 'Estudio', 'Cuarto de juegos', 'Patio / jardín', 'Otros',
] as const
export const CAPTACION_TIPOS_PERSONA = ['física', 'moral'] as const
export const CAPTACION_PERIODICIDADES = ['semanal', 'quincenal', 'mensual'] as const
/** El contrato exclusivo pide un plazo mínimo de 3 meses; el no exclusivo es de 6 meses fijo. */
export const CAPTACION_VIGENCIA_MIN_EXCLUSIVA = 3
export const CAPTACION_VIGENCIA_DEFAULT = 6
/** El contrato no exclusivo fija la comisión en 4.5%. */
export const CAPTACION_PCT_NO_EXCLUSIVA = 4.5

/** Plantillas de contrato de corretaje (venta). */
export const CAPTACION_CONTRATO_TIPOS = { EXCLUSIVA: 'exclusiva', NO_EXCLUSIVA: 'no_exclusiva' } as const
export type CaptacionContratoTipo = (typeof CAPTACION_CONTRATO_TIPOS)[keyof typeof CAPTACION_CONTRATO_TIPOS]

/** PDFs para compartir con el propietario (public/corretaje). */
export const CAPTACION_PDFS = {
  SOLICITUD: '/corretaje/solicitud-informacion-kibah.pdf',
  MODALIDAD: '/corretaje/modalidad-comercializacion-kibah.pdf',
  REQUISITOS: '/corretaje/requisitos-kibah.pdf',
} as const

/** Contenido de "Modalidad de comercialización" (corretaje/4). */
export const CAPTACION_MODALIDAD_TEXTOS = {
  exclusiva: [
    'Estrategia de comercialización personalizada',
    'Producción profesional de foto y video',
    'Campañas de promoción específicas',
    'Seguimiento activo de prospectos y visitas',
    'Reporte y retroalimentación periódica',
    'Mayor inversión de tiempo y recursos',
  ],
  cartera: [
    'Publicación en nuestros canales',
    'Fotografía y contenido disponibles',
    'Se presenta a prospectos que buscan propiedades similares',
    'Disponible para la red de asesores',
    'Sin estrategia de marketing exclusiva',
  ],
} as const
