// Constantes de Valor en pipeline, Reparto, Finanzas, Captación y Marketing (sql/013).
// Se re-exportan desde constants.ts: importar siempre de '@/lib/utils/constants'.

export const CRM_TABLES_013 = {
  REPARTO: 'kibah_crm_reparto',
  OPERACIONES: 'kibah_crm_operaciones',
  MOVIMIENTOS: 'kibah_crm_movimientos',
  CAPTACIONES: 'kibah_crm_captaciones',
  CAPTACION_DOCUMENTOS: 'kibah_crm_captacion_documentos',
  /** sql/014 */
  CAPTACION_ACTIVIDAD: 'kibah_crm_captacion_actividad',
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
/** Asignación de asesores desde Whaapy: conversaciones por página (máx. de Whaapy) y páginas por corrida. */
export const WHAAPY_ASIGNACION_PAGINA = 100
export const WHAAPY_ASIGNACION_MAX_PAGES = 30
/** Campos personalizados del contacto en Whaapy que se pasan al lead. */
export const WHAAPY_CAMPO_MOTIVO = 'motivo_de_compra'
export const WHAAPY_CAMPO_RANGO = 'rango_presupuesto'
/** Largo máximo del motivo del lead (mismo que valida el PATCH de leads). */
export const LEAD_MOTIVO_MAX = 40
/** Prefijos de las notas que el CRM crea con datos de Whaapy (también evitan duplicarlas). */
export const WHAAPY_NOTA_PREFIJOS = {
  MOTIVO: 'Motivo de compra (Whaapy): ',
  RANGO: 'Rango de presupuesto (Whaapy): ',
  NOTAS: 'Nota de Whaapy: ',
} as const
/** Las notas que el CRM agrega en Whaapy empiezan así ("[CRM · Nombre] texto"); no se vuelven a importar. */
export const WHAAPY_NOTA_CRM_PREFIJO = '[CRM'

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
/** Etapa del embudo de Whaapy para propietarios (nombre normalizado, sin acentos). No es etapa de Leads. */
export const CAPTACION_ETAPA_WHAAPY = 'captacion'
/** Captaciones sin contacto de Whaapy que se mandan por cada corrida de "Sincronizar desde Whaapy". */
export const CAPTACION_ENVIO_MAX = 20
/** Nombre mientras no se captura el del propietario (nada en Captación es obligatorio). */
export const CAPTACION_SIN_NOMBRE = 'Sin nombre'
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
/** Manual de Corretaje, paso 7. */
export const CAPTACION_CHECKLIST_SESION = [
  'Propiedad en condiciones adecuadas para la sesión',
  'Fotografías profesionales',
  'Video de la propiedad (cuando corresponda)',
  'Material adicional para redes sociales y comercialización',
] as const
/** Manual de Corretaje, paso 9: validación del asesor antes del alta. */
export const CAPTACION_CHECKLIST_ALTA = [
  'La información es correcta',
  'El precio está actualizado',
  'Las características coinciden con la documentación',
  'Las fotografías son las autorizadas',
  'La descripción está completa',
  'Los datos de contacto son correctos',
] as const
/** Manual de Corretaje, paso 6. */
export const CAPTACION_CHECKLIST_CONTRATO = [
  'Recopilar la documentación',
  'Verificar que esté completa',
  'Elaboración del contrato',
  'Enviar el contrato al propietario y a dirección',
  'Resolver dudas generales',
  'Dar seguimiento a la firma',
  'Confirmar la formalización correcta',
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
/** Pipeline de captación (sql/014). El orden del arreglo es el orden de las columnas. */
export const CAPTACION_ETAPA = {
  PROSPECTO: 'prospecto',
  PRIMER_CONTACTO: 'primer_contacto',
  PRESENTACION_SERVICIOS: 'presentacion_servicios',
  MODALIDAD_COMISION: 'modalidad_comision',
  DOCUMENTACION: 'documentacion',
  CONTRATO_CORRETAJE: 'contrato_corretaje',
  GRABACION_CONTENIDO: 'grabacion_contenido',
  INTEGRACION_INFORMACION: 'integracion_informacion',
  ALTA_CRM_WEB: 'alta_crm_web',
  LISTA_COMERCIALIZAR: 'lista_comercializar',
} as const
export type CaptacionEtapaId = (typeof CAPTACION_ETAPA)[keyof typeof CAPTACION_ETAPA]
export const CAPTACION_ETAPAS: { id: CaptacionEtapaId; label: string; color: string }[] = [
  { id: CAPTACION_ETAPA.PROSPECTO, label: 'Prospecto (tag Whaapy)', color: '#94A3B8' },
  { id: CAPTACION_ETAPA.PRIMER_CONTACTO, label: 'Primer contacto', color: '#60A5FA' },
  { id: CAPTACION_ETAPA.PRESENTACION_SERVICIOS, label: 'Presentación de servicios', color: '#818CF8' },
  { id: CAPTACION_ETAPA.MODALIDAD_COMISION, label: 'Modalidad y comisión', color: '#A78BFA' },
  { id: CAPTACION_ETAPA.DOCUMENTACION, label: 'Documentación', color: '#F59E0B' },
  { id: CAPTACION_ETAPA.CONTRATO_CORRETAJE, label: 'Contrato de corretaje', color: '#E8892B' },
  { id: CAPTACION_ETAPA.GRABACION_CONTENIDO, label: 'Grabación / contenido', color: '#F472B6' },
  { id: CAPTACION_ETAPA.INTEGRACION_INFORMACION, label: 'Integración de información', color: '#2DD4BF' },
  { id: CAPTACION_ETAPA.ALTA_CRM_WEB, label: 'Alta CRM y Web', color: '#38BDF8' },
  { id: CAPTACION_ETAPA.LISTA_COMERCIALIZAR, label: 'Lista para comercializar', color: '#10B981' },
]
/** Valores con que se precarga el alta en Propiedades desde una captación (reventa/renta de un particular). */
export const CAPTACION_PROPIEDAD_DEFAULTS = { disponibilidad: 'Disponible', tipo_preventa: 'Entrega Inmediata', tipo_entrega: 'Terminado' } as const
/** Historial de "quién etiquetó a quién" que se muestra en el panel de Actividad Whaapy. */
export const CAPTACION_ACTIVIDAD_LIMIT = 30
export const CAPTACION_ACTIVIDAD_DIAS = 7
export const CAPTACION_LLENAR_MODEL = 'claude-opus-5-5'
export const CAPTACION_LLENAR_MAX_MENSAJES = 80

// ── Marketing ROI ───────────────────────────────────────────────
export const META_GRAPH_URL = 'https://graph.facebook.com/v21.0'
export const MARKETING_PERIODOS = { '7d': 'last_7d', '30d': 'last_30d', '90d': 'last_90d', mes: 'this_month' } as const
export const MARKETING_ANALISIS_MODEL = 'claude-opus-5-5'
/** Etapas que cuentan como "cita" para el embudo de marketing. */
export const MARKETING_ETAPAS_CITA = ['cita_agendada', 'cita_concretada', 'seg_cierre', 'apartado', 'firma'] as const

// ── Leads abandonados ───────────────────────────────────────────
/** Tag de Whaapy que se agrega al abandonar un lead (los tags se guardan en `campana`). */
export const LEAD_TAG_ABANDONADO = 'abandoned'
/** Cubre las variantes del tag que hay en Whaapy: abandoned, abandonado, abandon, abandonar, abandone. */
export const LEAD_ABANDONO_PATRON = 'abandon'
/** Filtro de estado del pipeline. Por defecto se ocultan los abandonados. */
export const LEAD_ESTADOS = { ACTIVOS: 'activos', TODOS: 'todos', ABANDONADOS: 'abandonados' } as const
export const LEAD_ESTADO_LABELS: Record<string, string> = {
  activos: 'Activos',
  todos: 'Activos + abandonados',
  abandonados: 'Solo abandonados',
}
