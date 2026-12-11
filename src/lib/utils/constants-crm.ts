// Constantes de Valor en pipeline, Reparto, Finanzas, Captación y Marketing (sql/013).
// Se re-exportan desde constants.ts: importar siempre de '@/lib/utils/constants'.

export const CRM_TABLES_013 = {
  REPARTO: 'kibah_crm_reparto',
  OPERACIONES: 'kibah_crm_operaciones',
  MOVIMIENTOS: 'kibah_crm_movimientos',
  CAPTACIONES: 'kibah_crm_captaciones',
  CAPTACION_DOCUMENTOS: 'kibah_crm_captacion_documentos',
} as const
export const RPC_PIPELINE_RESUMEN = 'kibah_crm_pipeline_resumen'

// ── Valor en pipeline ───────────────────────────────────────────
/** Campo personalizado del contacto en Whaapy donde se guarda el valor (Whaapy no tiene valor por etapa). */
export const WHAAPY_CAMPO_VALOR = 'valor_cliente'
/** Etapas que ya no cuentan como pipeline abierto (cerradas o fuera del embudo de venta). */
export const LEAD_ETAPAS_CERRADAS = ['firma', 'brokers', 'asesores', 'remarketing'] as const
/** Etapa en la que se crea la operación de Finanzas. */
export const LEAD_ETAPA_APARTADO = 'apartado'
/** Conversaciones que se muestran en "Ver conversaciones". */
export const WHAAPY_CONVERSACIONES_LIMIT = 50

// ── Reparto y Finanzas ──────────────────────────────────────────
/** Reparto por default cuando un desarrollo no tiene configuración propia (% sobre la comisión). */
export const REPARTO_DEFAULT = {
  pct_asesor: 40,
  pct_director: 10,
  pct_captacion: 0,
} as const
/** Lo que queda para Kibah se reparte entre socios (% sobre ese restante). */
export const SOCIOS_DEFAULT = [
  { nombre: 'Kibah', pct: 50 },
  { nombre: 'Iñaki', pct: 25 },
  { nombre: 'Robe', pct: 25 },
] as const
export const ESQUEMAS_COBRO = [
  '100% a la escrituración',
  '50% al enganche / 50% a la escrituración',
  '100% al enganche',
  'Mensual conforme a pagos del cliente',
  'A la entrega',
] as const
export const OPERACION_ESTATUS = {
  PENDIENTE: 'pendiente',
  COBRADA: 'cobrada',
  CANCELADA: 'cancelada',
} as const
export const OPERACION_ESTATUS_LABELS: Record<string, string> = {
  pendiente: 'Por cobrar',
  cobrada: 'Cobrada',
  cancelada: 'Cancelada',
}
export const MOVIMIENTO_TIPOS = { INGRESO: 'ingreso', GASTO: 'gasto' } as const
export const MOVIMIENTO_ESTATUS = { REALIZADO: 'realizado', PROGRAMADO: 'programado' } as const
export const MOVIMIENTO_CATEGORIAS_INGRESO = ['Comisión', 'Renta', 'Asesoría', 'Otro ingreso'] as const
export const MOVIMIENTO_CATEGORIAS_GASTO = ['Nómina', 'Comisiones pagadas', 'Publicidad', 'Renta oficina', 'Software', 'Impuestos', 'Fotografía / video', 'Otro gasto'] as const
export const FINANZAS_PER_PAGE = 30
export const REPARTO_PER_PAGE = 30

// ── Captación ───────────────────────────────────────────────────
/** Tag de Whaapy que marca a un contacto como propietario a captar. */
export const CAPTACION_TAG = 'captacion'
export const CAPTACION_PER_PAGE = 30
export const CAPTACION_ORIGENES = ['Facebook', 'Flyer', 'Conocidos', 'Redes sociales', 'Whaapy', 'Otro'] as const
export const CAPTACION_TIPOS_PROPIEDAD = ['Departamento', 'Casa', 'Terreno', 'Local comercial', 'Oficina', 'Bodega', 'Otro'] as const
export const CAPTACION_OPERACIONES = ['venta', 'renta'] as const
export const CAPTACION_SITUACIONES = ['desocupada', 'habilitada', 'rentada'] as const
export const CAPTACION_MODALIDADES = { EXCLUSIVA: 'exclusiva', CARTERA: 'cartera' } as const
export const CAPTACION_ESTATUS = { ACTIVA: 'activa', PUBLICADA: 'publicada', DESCARTADA: 'descartada' } as const
export const CAPTACION_SERVICIOS = [
  'Fotografía profesional',
  'Video / recorrido virtual',
  'Opinión de valor',
  'Asesoría legal y fiscal',
  'Publicación en portales',
  'Campaña en redes sociales',
] as const
export const CAPTACION_CHECKLIST_SESION = [
  'Propiedad limpia y ordenada',
  'Luces encendidas y cortinas abiertas',
  'Fotografías de todos los espacios',
  'Video recorrido',
  'Tomas de dron / fachada',
  'Medidas y planos',
] as const
export const CAPTACION_CHECKLIST_ALTA = [
  'Propiedad dada de alta en el sistema',
  'Fotos y video cargados',
  'Ficha comercial revisada',
  'Precio y comisión confirmados',
] as const
export const CAPTACION_PORTALES = ['Web Kibah', 'Inmuebles24', 'Lamudi', 'Vivanuncios', 'Facebook Marketplace', 'Instagram'] as const
export const CAPTACION_DOC_CATEGORIAS: Record<string, string> = {
  escrituras: 'Escrituras',
  csf: 'Constancia de situación fiscal',
  ine: 'INE del propietario',
  predial: 'Boleta predial',
  agua: 'Boleta de agua',
  contrato_corretaje: 'Contrato de corretaje',
  otro: 'Otro',
}
export const CAPTACION_LLENAR_MODEL = 'claude-opus-5-5'
export const CAPTACION_LLENAR_MAX_MENSAJES = 80

// ── Marketing ROI ───────────────────────────────────────────────
export const META_GRAPH_URL = 'https://graph.facebook.com/v21.0'
export const MARKETING_PERIODOS = { '7d': 'last_7d', '30d': 'last_30d', '90d': 'last_90d', mes: 'this_month' } as const
export const MARKETING_ANALISIS_MODEL = 'claude-opus-5-5'
/** Etapas que cuentan como "cita" para el embudo de marketing. */
export const MARKETING_ETAPAS_CITA = ['cita_agendada', 'cita_concretada', 'seg_cierre', 'apartado', 'firma'] as const
