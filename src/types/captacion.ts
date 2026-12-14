/** Captación de una propiedad (sql/013, kibah_crm_captaciones). */
export interface Captacion {
  id: string
  folio: number
  paso: number
  estatus: string
  etapa: string
  etapa_cambiada_at: string | null
  asesor_id: string | null
  origen: string | null
  propietario: string
  telefono: string | null
  email: string | null
  colonia: string | null
  calle: string | null
  alcaldia: string | null
  precio_esperado: number | null
  tipo_propiedad: string | null
  operacion: string | null
  situacion: string | null
  caracteristicas: string | null
  servicios: string[]
  modalidad: string | null
  pct_comision: number | null
  contrato_firmado_at: string | null
  sesion_fecha: string | null
  sesion_hora: string | null
  sesion_checklist: Record<string, boolean>
  id_propiedad: string | null
  alta_checklist: Record<string, boolean>
  contrato_checklist: Record<string, boolean>
  publicaciones: Record<string, string>
  publicada_at: string | null
  whaapy_contact_id: string | null
  whaapy_conversation_id: string | null
  notas: string | null
  // Solicitud de información (sql/015)
  estado: string | null
  codigo_postal: string | null
  zona: string | null
  horario_contacto: string | null
  superficie_construida: number | null
  m2_habitables: number | null
  m2_balcon: number | null
  m2_terraza: number | null
  recamaras: number | null
  banos: number | null
  estacionamientos: number | null
  bodegas: number | null
  niveles: number | null
  orientacion: string | null
  antiguedad_anos: number | null
  cuarto_servicio: boolean | null
  adicionales: string[]
  precio_renta: number | null
  // Contrato de corretaje (sql/015)
  tipo_persona: string | null
  rfc_propietario: string | null
  domicilio_propietario: string | null
  representante: string | null
  datos_registrales: string | null
  cuenta_predial: string | null
  vigencia_meses: number | null
  periodicidad_informes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface CaptacionListItem extends Captacion {
  asesor_nombre: string | null
}

/** Una columna del pipeline de captación. */
export interface CaptacionColumna {
  etapa: string
  captaciones: CaptacionListItem[]
  total: number
  nextCursor: string | null
}

/** Indicadores de la parte de arriba de Captación. */
export interface CaptacionResumen {
  enProceso: number
  exclusivas: number
  esperandoDocumentos: number
  listas: number
  /** Etiquetados con #captacion en los últimos CAPTACION_ACTIVIDAD_DIAS días. */
  etiquetadosRecientes: number
}

/** Alguien puso el tag de captación a un contacto en Whaapy (sql/014). */
export interface CaptacionActividad {
  id: string
  captacion_id: string | null
  whaapy_contact_id: string
  contacto_nombre: string | null
  telefono: string | null
  tag: string
  whaapy_usuario_id: string | null
  usuario_nombre: string | null
  ocurrido_at: string
  created_at: string
}

export interface CaptacionDocumento {
  id: string
  captacion_id: string
  categoria: string
  nombre: string
  storage_path: string
  mime_type: string | null
  size_bytes: number | null
  subido_por: string | null
  created_at: string
}

export interface CaptacionDetalle {
  captacion: CaptacionListItem
  documentos: CaptacionDocumento[]
}

/** Propiedad de base_kibah (vía propiedades_view) para la ficha comercial. */
export interface FichaPropiedad {
  id: number
  id_propiedad: string
  nombre_kibah: string | null
  unidad: string | null
  precio_unidad: string | null
  m2_totales: string | null
  m2_habitables: string | null
  num_recamaras: string | null
  num_banos: string | null
  estacionamiento: string | null
  bodega: string | null
  amenidades: string | null
  direccion: string | null
  colonia: string | null
  alcaldia: string | null
  disponibilidad: string | null
  tipo_entrega: string | null
  link_drive: string | null
  imagen_principal: string | null
}

/** Sugerencia de la IA para un campo de la captación. */
export interface SugerenciaCampo {
  campo: string
  valor: string | number
}
