/** Contacto de Whaapy completo, normalizado para la pestaña "Datos Whaapy" (lead o captación). */
export interface WhaapyFicha {
  id: string
  nombre: string | null
  telefono: string | null
  email: string | null
  empresa: string | null
  direccion: string | null
  ciudad: string | null
  estado: string | null
  codigoPostal: string | null
  pais: string | null
  /** Notas internas del contacto en Whaapy (un solo texto). */
  notas: string | null
  tags: string[]
  /** Campos personalizados como texto (los números y listas se convierten para mostrarlos). */
  campos: Record<string, string>
  etapa: string | null
  agente: string | null
  origen: string | null
  creadoAt: string | null
  ultimoContactoAt: string | null
}

/** Campos editables de la ficha (los que el PATCH de Whaapy acepta). */
export interface WhaapyFichaPatch {
  nombre?: string | null
  email?: string | null
  empresa?: string | null
  direccion?: string | null
  ciudad?: string | null
  estado?: string | null
  codigoPostal?: string | null
  pais?: string | null
  notas?: string | null
  tags?: string[]
  campos?: Record<string, string>
}

export interface WhaapyFichaRespuesta {
  configurado: boolean
  /** null: sin contacto en Whaapy (sin teléfono o no existe allá). */
  ficha: WhaapyFicha | null
  motivo?: string
}
