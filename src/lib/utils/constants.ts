export const DISPONIBILIDAD_COLORS: Record<string, { bg: string; text: string }> = {
  Disponible: { bg: 'bg-emerald-500/15 dark:bg-emerald-500/20', text: 'text-emerald-700 dark:text-emerald-400' },
  Apartado: { bg: 'bg-amber-500/15 dark:bg-amber-500/20', text: 'text-amber-700 dark:text-amber-400' },
  Rentado: { bg: 'bg-red-500/15 dark:bg-red-500/20', text: 'text-red-700 dark:text-red-400' },
}

export const TIPO_PREVENTA_COLORS: Record<string, { bg: string; text: string }> = {
  preventa: { bg: 'bg-orange/15 dark:bg-orange/20', text: 'text-orange-700 dark:text-orange-400' },
  'entrega inmediata': { bg: 'bg-blue-500/15 dark:bg-blue-500/20', text: 'text-blue-700 dark:text-blue-400' },
}

export const DISPONIBILIDAD_OPTIONS = ['Disponible', 'Apartado', 'Rentado'] as const
export const TIPO_PREVENTA_OPTIONS = ['preventa', 'entrega inmediata'] as const
export const TIPO_ENTREGA_OPTIONS = ['Terminado', 'Obra blanca', 'Obra Gris', 'Obra Negra'] as const
export const BODEGA_OPTIONS = ['Si', 'No'] as const

/** Unidades (hijas) por página en el detalle de un desarrollo. */
export const UNIDADES_PER_PAGE = 20
/** Tope de filas que el servidor lee para calcular el resumen de un desarrollo (solo columnas ligeras). */
export const UNIDADES_RESUMEN_MAX_ROWS = 1000
/** Etiqueta para unidades cuyo "Nombre Desarrollador" (torre) viene vacío. */
export const TORRE_SIN_NOMBRE = 'Sin torre'
/** Espera (ms) antes de buscar unidades mientras se escribe. */
export const UNIDADES_SEARCH_DEBOUNCE_MS = 300

// ── Subir unidades por PDF ──────────────────────────────────────
/** Modelo de Claude que lee las listas de precios en PDF. */
export const UNIDADES_PDF_MODEL = 'claude-opus-5-5'
/** Tamaño máximo del PDF (Vercel limita el body de una request a ~4.5 MB). */
export const UNIDADES_PDF_MAX_BYTES = 4 * 1024 * 1024
/** Máximo de unidades que se importan de una sola vez. */
export const UNIDADES_PDF_MAX_ROWS = 500
/** Esquemas de enganche que trae el PDF; cada uno tiene su columna "Precio Eng X%". */
export const ENGANCHE_OPTIONS = ['10', '25', '50', '75'] as const
/** Columnas de precio que se leen del PDF: precio de lista + un precio por esquema de enganche. */
export const PRECIO_LISTA = 'lista'
export const PRECIO_COLUMNAS = [PRECIO_LISTA, ...ENGANCHE_OPTIONS] as const
/** Opción "el más alto de la fila" para "Precio por unidad". */
export const PRECIO_MAS_ALTO = 'max'
export const PRECIO_PRINCIPAL_OPTIONS = [PRECIO_MAS_ALTO, ...PRECIO_COLUMNAS] as const
/** Por default "Precio por unidad" es el precio más alto de cada unidad (el precio de lista). */
export const PRECIO_PRINCIPAL_DEFAULT = PRECIO_MAS_ALTO
/** Columnas de base_kibah que se crean en sql/007-unidades-pdf.sql. */
export const BASE_KIBAH_NIVEL = 'Nivel'
export const BASE_KIBAH_ORIENTACION = 'Orientación'
export const BASE_KIBAH_M2_BODEGA = 'M2 Bodega'  // sql/008
export const BASE_KIBAH_PRECIO_ENG_PREFIX = 'Precio Eng '

// ── Links de Drive: Desarrollos es la fuente; las unidades heredan (sql/009) ──
/** Columna de pagina_web_kibah con el Drive del edificio. */
export const DESARROLLO_LINK_DRIVE = 'Link Drive'
/** Columnas de base_kibah: copia del Drive del padre y Drive propio opcional de la unidad. */
export const BASE_KIBAH_LINK_DRIVE_DESARROLLO = 'Link Drive Desarrollo'
export const BASE_KIBAH_LINK_DRIVE_UNIDAD = 'Link Drive Unidad'
/** Respaldo de los links de Drive que tenían las unidades antes de borrarlas (sql/009). */
export const RESPALDO_LINKS_DRIVE_TABLE = 'respaldo_links_drive_unidades_20261117'

// Historial de cambios de propiedades (sql/011)
export const HISTORIAL_TABLE = 'historial_propiedades'
export const HISTORIAL_ACCION = {
  CREAR: 'crear',
  EDITAR: 'editar',
  ELIMINAR: 'eliminar',
  IMPORTAR_PDF: 'importar_pdf',
} as const
export const HISTORIAL_PER_PAGE = 20
/** Columnas que cambian solas en cada guardado: no cuentan como "cambio". */
export const HISTORIAL_COLUMNAS_IGNORADAS = ['Fecha de Actualización'] as const

// Permisos de propiedades (mismas llaves que types/roles.ts)
export const PERMISO_PROPIEDADES_EDIT = 'propiedades.edit'
export const PERMISO_PROPIEDADES_DELETE = 'propiedades.delete'

// ── Identidad visual ────────────────────────────────────────────
/** Colores de marca para código que no puede leer variables CSS (PDF, DOCX, Excel, Google Calendar, estilos inline). */
export const BRAND_COLORS = {
  navy: '#1B2541',
  navyLight: '#28345A',
  orange: '#E8892B',
  orangeHover: '#D4781F',
  orangeDark: '#C46F1C',
} as const
/** Mismos colores sin "#", para docx y exceljs. */
export const BRAND_HEX = {
  navy: '1B2541',
  orange: 'E8892B',
} as const

// ── Navegación ──────────────────────────────────────────────────
export const ROUTES = {
  PROPIEDADES: '/dashboard/propiedades',
  PDF: '/dashboard/pdf',
  CARTA_PROPUESTA: '/dashboard/carta-propuesta',
  CALENDARIO: '/dashboard/calendario',
  WHAAPY: '/dashboard/whaapy',
  ANUNCIOS: '/dashboard/anuncios',
  MI_DIA: '/dashboard/mi-dia',
  LEADS: '/dashboard/leads',
  CAPTACION: '/dashboard/captacion',
  CITAS: '/dashboard/citas',
  ADMIN_CALENDARIO: '/dashboard/admin/calendario',
  ADMIN_ANUNCIOS: '/dashboard/admin/anuncios',
  ADMIN_DESARROLLOS: '/dashboard/admin/desarrollos',
  ADMIN_ASESORES: '/dashboard/admin/asesores',
  ADMIN_ROLES: '/dashboard/admin/roles',
  ADMIN_COLUMNAS: '/dashboard/admin/columnas',
  ADMIN_WEBHOOKS: '/dashboard/admin/webhooks',
  ADMIN_API_KEYS: '/dashboard/admin/api-keys',
  ADMIN_FINANZAS: '/dashboard/admin/finanzas',
  ADMIN_MARKETING: '/dashboard/admin/marketing',
  ADMIN_REPARTO: '/dashboard/admin/reparto',
  ADMIN_EQUIPO_LEADS: '/dashboard/admin/equipo-leads',
} as const

/** Roles de `profiles.role`. Director se guarda como 'admin' por compatibilidad. */
export const USER_ROLES = {
  DIRECTOR: 'admin',
  GERENCIA: 'gerencia',
  ASESOR: 'asesor',
} as const

/** Roles con acceso total (todo lo que ve y hace el Director). */
export const FULL_ACCESS_ROLES: readonly string[] = [USER_ROLES.DIRECTOR, USER_ROLES.GERENCIA]

/** Nombre en pantalla del rol 'admin'. */
export const DIRECTOR_LABEL = 'Director'
/** Autor que se muestra en anuncios publicados por un rol con acceso total. */
export const ANUNCIO_AUTOR_DIRECCION = 'Dirección'

/** Etiqueta del badge para módulos que todavía no están construidos. */
export const NAV_PRONTO_LABEL = 'Pronto'

/** Textos de los módulos en construcción (páginas placeholder). */
export const MODULOS_PRONTO = {
  CAPTACION: {
    title: 'Captación de propiedades',
    text: 'El Manual de Corretaje paso a paso: del primer contacto con el propietario hasta que la propiedad queda lista para comercializar.',
  },
  FINANZAS: {
    title: 'Finanzas',
    text: 'Comisiones por cobrar, reparto por operación, flujo de efectivo y calendario de cobros y pagos.',
  },
  MARKETING: {
    title: 'Marketing ROI',
    text: 'Inversión en Meta Ads contra leads, citas, apartados e ingresos por comisión.',
  },
  REPARTO: {
    title: 'Reparto de comisiones',
    text: 'Configuración por propiedad del porcentaje de comisión, reparto entre asesor, director, captación y socios, y esquema de cobro.',
  },
} as const

// ── Leads y Mi Día (sql/012) ─────────────────────────────────────
export const LEAD_ETAPA_NUEVO = 'nuevo'
export const LEADS_PER_PAGE = 20
/** Leads por columna del kanban en cada carga. */
export const LEADS_PER_COLUMN = 15
/** Un lead es "nuevo" para el filtro si llegó en estos días. */
export const LEADS_NUEVOS_DIAS = 7
/** Días sin actividad por default si la etapa no define alerta_dias. */
export const LEAD_ALERTA_DIAS_DEFAULT = 3
export const LEAD_TIEMPOS_COMPRA = ['Inmediato', '1-3 meses', '3-6 meses', '+6 meses'] as const
export const LEAD_MOTIVOS = ['Vivir', 'Inversión'] as const
export const LEAD_FORMAS_PAGO = ['Contado', 'Crédito hipotecario', 'Infonavit / Fovissste', 'Mixto'] as const
export const LEAD_ORIGENES = ['Manual', 'Whaapy', 'Meta', 'Referido', 'Portal'] as const
/** Filtros rápidos (chips) de la lista de leads. */
export const LEAD_FILTROS = {
  NUEVOS: 'nuevos',
  NO_LEIDOS: 'no_leidos',
  CON_TAREAS: 'con_tareas',
  VENCIDAS: 'vencidas',
  SIN_TAREAS: 'sin_tareas',
  SIN_TOCAR: 'sin_tocar',
  SIN_ASIGNAR: 'sin_asignar',
} as const
export const LEAD_FILTRO_LABELS: Record<string, string> = {
  nuevos: 'Nuevos leads',
  no_leidos: 'Sin leer',
  con_tareas: 'Con actividades',
  vencidas: 'Actividades vencidas',
  sin_tareas: 'Sin actividades',
  sin_tocar: 'Sin tocar',
  sin_asignar: 'Sin asignar',
}

export const TAREA_TIPOS = ['Llamada', 'WhatsApp', 'Cita', 'Visita', 'Correo', 'Seguimiento', 'Otro'] as const
export const TAREA_ORIGEN = { MANUAL: 'manual', SUGERIDA: 'sugerida' } as const
export const TAREA_DURACION_DEFAULT_MIN = 30

// ── Citas (sql/018) ──────────────────────────────────────────────
export const CITA_ESTATUS = { AGENDADA: 'agendada', REALIZADA: 'realizada', NO_ASISTIO: 'no_asistio', CANCELADA: 'cancelada' } as const
export const CITA_ESTATUS_VALORES = [CITA_ESTATUS.AGENDADA, CITA_ESTATUS.REALIZADA, CITA_ESTATUS.NO_ASISTIO, CITA_ESTATUS.CANCELADA] as const
export const CITA_ESTATUS_LABELS: Record<string, string> = { agendada: 'Agendada', realizada: 'Realizada', no_asistio: 'No asistió', cancelada: 'Cancelada' }
export const CITA_MODALIDADES = ['Desarrollo', 'Showroom', 'Oficina', 'Videollamada', 'Otro'] as const
export const CITA_DURACION_DEFAULT_MIN = 60
/** Etapas del lead a las que se mueve solo al agendar / realizar una cita (solo hacia adelante). */
export const LEAD_ETAPA_CITA_AGENDADA = 'cita_agendada'
export const LEAD_ETAPA_CITA_CONCRETADA = 'cita_concretada'
/** Minutos antes de la cita para el aviso de Google Calendar. */
export const CITA_RECORDATORIO_MIN = 60
export const CITAS_PER_PAGE = 30
/** Máximo de citas que se muestran en la ficha de un lead. */
export const CITAS_POR_LEAD_MAX = 100
/** Minutos antes del evento para el aviso de Google Calendar. */
export const TAREA_RECORDATORIO_MIN = 15
export const MI_DIA_DIAS_PROXIMOS = 7
export const MI_DIA_MAX_TAREAS = 50
export const MI_DIA_MAX_SUGERENCIAS = 15
/** Zona horaria del negocio (CDMX ya no tiene horario de verano). */
export const APP_TIMEZONE = 'America/Mexico_City'
export const APP_UTC_OFFSET = '-06:00'

export const LEAD_DESARROLLO_ORIGEN = { MANUAL: 'manual', IA: 'ia' } as const
/** Candidatos que se mandan a la IA y recomendaciones que regresa. */
export const RECOMENDACIONES_CANDIDATOS = 25
export const RECOMENDACIONES_MAX = 5
/** Rango de precio alrededor del presupuesto para buscar candidatos. */
export const RECOMENDACIONES_RANGO_ABAJO = 0.35
export const RECOMENDACIONES_RANGO_ARRIBA = 0.2
export const RECOMENDACIONES_MODEL = 'claude-opus-5-5'

export const EXPEDIENTE_BUCKET = 'kibah_crm_expedientes'
export const EXPEDIENTE_MAX_BYTES = 50 * 1024 * 1024
/** Segundos que vive un link de descarga firmado. */
export const EXPEDIENTE_URL_TTL = 120
export const EXPEDIENTE_CATEGORIAS: Record<string, string> = {
  ine: 'INE / Identificación oficial',
  csf: 'Constancia de situación fiscal',
  domicilio: 'Comprobante de domicilio',
  carta_propuesta: 'Carta propuesta',
  pdf_propiedades: 'PDF de propiedades enviado',
  apartado: 'Comprobante de apartado',
  enganche: 'Comprobante de enganche',
  contrato: 'Contrato de compraventa',
  otro: 'Otro',
}

// ── Whaapy (API de WhatsApp / Meta) ──────────────────────────────
export const WHAAPY_API_URL = 'https://api.whaapy.com'
export const WHAAPY_APP_URL = 'https://app.whaapy.com'
/**
 * Usuarios cuyo correo en Whaapy no es el del CRM: correo en Whaapy → correo en el CRM.
 * Sin esto sus conversaciones no se les asignan (el cruce es por correo y luego por nombre).
 */
export const WHAAPY_CORREOS_ALIAS: Readonly<Record<string, string>> = {
  'inakikibah@gmail.com': 'inaki.gonzalez@kibah.com.mx',
  'roberto.martinezln@gmail.com': 'admin@kibah.com.mx',
}
/** Páginas de 100 contactos por cada llamada a "Sincronizar" (límite de 100 requests/min). */
export const WHAAPY_SYNC_MAX_PAGES = 10
/** Asesores ("Sincronizar mis leads"): mínimo entre dos corridas del mismo usuario, para no agotar el límite de Whaapy. */
export const WHAAPY_SYNC_ASESOR_MIN_MS = 3 * 60 * 1000
/** Leads: sincronización automática de los contactos recientes al abrir y cada 5 min. */
export const WHAAPY_AUTO_SYNC_MS = 5 * 60 * 1000
/** Mínimo entre dos sincronizaciones automáticas en el servidor (varios asesores con Leads abierto). */
export const WHAAPY_AUTO_SYNC_MIN_MS = 60 * 1000
export const WHAAPY_MENSAJES_LIMIT = 50
/** Cada cuánto se refresca el chat abierto (ms). */
export const WHAAPY_CHAT_POLL_MS = 15000
export const WHAAPY_EVENTOS = {
  MESSAGE_RECEIVED: 'message.received',
  MESSAGE_SENT: 'message.sent',
  CONTACT_CREATED: 'contact.created',
  STAGE_CHANGED: 'contact.stage_changed',
  CONTACT_UPDATED: 'contact.updated',
  CONVERSATION_ASSIGNED: 'conversation.assigned',
} as const

/** Directores de ventas que firman la carta propuesta. */
export const CARTA_DIRECTORES = ['Iñaki Gonzalez Gámiz', 'Roberto Martínez Licón'] as const

/** Tablas del CRM (sql/012). Prefijo kibah_crm_ porque la base de Supabase es compartida con otros proyectos. */
export const CRM_TABLES = {
  LEADS: 'kibah_crm_leads',
  LEADS_VIEW: 'kibah_crm_leads_view',
  ETAPAS: 'kibah_crm_lead_etapas',
  TAREAS: 'kibah_crm_lead_tareas',
  NOTAS: 'kibah_crm_lead_notas',
  RECOMENDACIONES: 'kibah_crm_lead_recomendaciones',
  CITAS: 'kibah_crm_lead_citas',
  DESARROLLOS: 'kibah_crm_lead_desarrollos',
  DOCUMENTOS: 'kibah_crm_lead_documentos',
} as const

export * from './constants-crm'
