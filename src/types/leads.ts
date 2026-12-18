import type { LEAD_ESTADOS } from '@/lib/utils/constants'

/** Filtro de estado: activos, todos (activos + abandonados) o solo abandonados. */
export type LeadEstado = (typeof LEAD_ESTADOS)[keyof typeof LEAD_ESTADOS]

/** Etapa del pipeline de leads (misma lista que el embudo de Whaapy). */
export interface LeadEtapa {
  id: string
  nombre: string
  color: string
  orden: number
  whaapy_stage_id: string | null
  alerta_dias: number | null
  sugerencia: string | null
  sugerencia_tipo: string | null
  activa: boolean
}

export interface Lead {
  id: string
  folio: number
  nombre: string
  telefono: string | null
  email: string | null
  etapa_id: string
  asesor_id: string | null
  presupuesto: number | null
  /** Valor del cliente en el pipeline (MXN). */
  valor: number | null
  tiempo_compra: string | null
  motivo: string | null
  zona: string | null
  recamaras: number | null
  forma_pago: string | null
  comentarios: string | null
  origen: string | null
  campana: string | null
  whaapy_contact_id: string | null
  whaapy_conversation_id: string | null
  no_leido: boolean
  ultimo_mensaje_at: string | null
  etapa_cambiada_at: string
  ultima_actividad_at: string
  created_by: string | null
  created_at: string
  updated_at: string
}

/** Fila de leads_view: lead + asesor + contadores de tareas. */
export interface LeadListItem extends Lead {
  asesor_nombre: string | null
  tareas_pendientes: number
  tareas_vencidas: number
  proxima_tarea_at: string | null
}

export interface LeadTarea {
  id: string
  lead_id: string | null
  asesor_id: string
  titulo: string
  tipo: string
  vence_at: string
  duracion_min: number
  recordatorio_google: boolean
  google_event_id: string | null
  completada: boolean
  completada_at: string | null
  origen: string
  descripcion: string | null
  created_at: string
}

/** Tarea con el nombre del lead (para Mi Día). */
export interface LeadTareaConLead extends LeadTarea {
  lead_nombre: string | null
  lead_etapa_id: string | null
  asesor_nombre?: string | null
}

export interface LeadNota {
  id: string
  lead_id: string
  autor_id: string | null
  autor_nombre: string | null
  texto: string
  created_at: string
}

export interface LeadDocumento {
  id: string
  lead_id: string
  categoria: string
  nombre: string
  storage_path: string
  mime_type: string | null
  size_bytes: number | null
  metadata: Record<string, unknown>
  subido_por: string | null
  created_at: string
}

/** Desarrollo (padre) ligado a un lead, con datos para mostrar la tarjeta. */
export interface LeadDesarrollo {
  desarrollo_id: number
  origen: string
  razon: string | null
  created_at: string
  nombre_kibah: string | null
  colonia: string | null
  alcaldia: string | null
  precio_min: number | null
  precio_max: number | null
  imagen_principal: string | null
  tipo_preventa: string | null
}

export interface LeadDetalle {
  lead: LeadListItem
  notas: LeadNota[]
  tareas: LeadTarea[]
  desarrollos: LeadDesarrollo[]
  documentos: LeadDocumento[]
}

/** Recomendación de la IA: un desarrollo (padre) con razones. */
export interface Recomendacion {
  desarrollo_id: number
  nombre_kibah: string | null
  colonia: string | null
  alcaldia: string | null
  precio_min: number | null
  precio_max: number | null
  imagen_principal: string | null
  score: number
  razones: string[]
}

/** Recomendaciones de IA guardadas del lead (se muestran sin volver a llamar a la IA). */
export interface RecomendacionesGuardadas {
  data: Recomendacion[]
  fuente: 'ia' | 'reglas'
  /** null: no se guardó (la IA no respondió y se usaron reglas). */
  guardadas_at: string | null
  /** Firma del formulario con el que se calcularon (ver lib/utils/recomendaciones.ts). */
  perfil: string
}

/** Sugerencia de Mi Día (lead sin tocar, lead nuevo o sin próxima actividad). */
export interface Sugerencia {
  lead_id: string
  lead_nombre: string
  etapa_id: string
  etapa_nombre: string
  motivo: 'sin_tocar' | 'nuevo' | 'sin_tareas'
  dias_sin_actividad: number
  mensaje: string
  titulo_sugerido: string
  tipo_sugerido: string
}

export interface KanbanColumna {
  etapa: LeadEtapa
  leads: LeadListItem[]
  total: number
  /** Suma del valor (o presupuesto) de todos los leads de la etapa. */
  valor: number
  nextCursor: string | null
}

/** Mensaje de WhatsApp leído de Whaapy. */
export interface ChatMensaje {
  id: string
  content: string | null
  messageType: string
  direction: 'inbound' | 'outbound'
  status: string | null
  sentByAi: boolean
  mediaUrl: string | null
  timestamp: string
}

/** Usuario en el panel "Equipo de leads": en_leads = sale en las listas de asesores. */
export interface MiembroEquipo {
  id: string
  full_name: string | null
  email: string | null
  role: string | null
  en_leads: boolean
}
